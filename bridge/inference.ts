import { EventSourceParserStream } from 'eventsource-parser/stream'
import { tutorRequest, validateReply } from '../src/domain/tutor.ts'
import type { TutorInput } from '../src/domain/tutor.ts'
import type { Completion, Model } from '../src/provider.ts'

function failure(status: number, code?: string): never {
  if (code === 'subscription_sharing_usage_unavailable') throw Error('unavailable')
  if (status === 429 || code === 'subscription_sharing_usage_limit_exceeded') throw Error('limit')
  if (status === 401 || code === 'subscription_sharing_invalid_user') throw Error('auth')
  if (status === 403 || code === 'subscription_sharing_user_not_eligible') throw Error('restricted')
  if (status === 400 || status === 404 || code === 'subscription_sharing_unsupported_capability') throw Error('model')
  throw Error(status >= 500 ? 'unavailable' : 'failed')
}

async function request(token: string, signal: AbortSignal, body?: string) {
  const endpoint = body ? 'responses' : 'models'
  const res = await fetch('https://api.openai.com/v1/' + endpoint, {
    signal, redirect: 'error', method: body ? 'POST' : 'GET', body,
    headers: { Accept: body ? 'text/event-stream' : 'application/json', Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
  })
  if (!res.ok) failure(res.status, (await res.json().catch(() => null))?.error?.code)
  return res
}

export async function catalog(token: string): Promise<Model[]> {
  const data = await (await request(token, AbortSignal.timeout(12000))).json()
  const models: Model[] = []
  if (Array.isArray(data?.models)) {
    for (const m of data.models) {
      if (m?.visibility === 'list' && typeof m.slug === 'string' && /^[\w.-]{1,100}$/.test(m.slug)
        && typeof m.display_name === 'string' && m.display_name.trim() && m.display_name.length <= 120)
        models.push({ slug: m.slug, name: m.display_name })
    }
  }
  if (!models.length) throw Error('model')
  return models
}

// No response text crosses the bridge until terminal success and local validation.
export async function infer(token: string, model: string, input: TutorInput,
  signal: AbortSignal, progress: (chunks: number) => void): Promise<Completion> {
  const body = JSON.stringify(tutorRequest(input, model))
  const bytes = Buffer.byteLength(body)
  if (bytes > 16000) throw Error('invalid')
  const start = Date.now()
  const res = await request(token, signal, body)
  // The direct plan route can return valid SSE without a Content-Type header.
  // Refuse conflicting MIME types. Framing, terminal event and output checks still apply.
  const mime = res.headers.get('content-type')?.split(';')[0].trim().toLowerCase()
  if (!res.body || (mime && mime !== 'text/event-stream')) throw Error('interrupted')
  const events = res.body.pipeThrough(new TextDecoderStream('utf-8', { fatal: true }))
    .pipeThrough(new EventSourceParserStream({ maxBufferSize: 256000, onError: 'terminate' }))
  let output = '', chunks = 0, firstMs = 0, size = 0
  for await (const { data } of events) {
    if (data === '[DONE]') break
    size += data.length
    if (size > 500000) throw Error('invalid')
    const event = JSON.parse(data)
    if (event.type === 'response.failed' || event.type === 'error')
      failure(0, event.response?.error?.code ?? event.error?.code ?? event.code)
    if (event.type === 'response.incomplete') throw Error('incomplete')
    if (event.type === 'response.output_text.delta') {
      if (typeof event.delta !== 'string' || output.length + event.delta.length > 8000) throw Error('invalid')
      output += event.delta
      if (!chunks) firstMs = Date.now() - start
      progress(++chunks)
    }
    if (event.type !== 'response.completed') continue
    const r = event.response
    if (r?.status !== 'completed' || r.error || !chunks || !Array.isArray(r.output)) throw Error('invalid')
    const items = r.output.filter((item: { type: string }) => item.type !== 'reasoning')
    const content = items[0]?.content
    if (items.length !== 1 || items[0].type !== 'message' || items[0].role !== 'assistant' ||
        content?.length !== 1 || content[0]?.type !== 'output_text' || content[0].text !== output) throw Error('invalid')
    let value: unknown
    try { value = JSON.parse(output) } catch { throw Error('invalid') }
    const tokens = r.usage?.total_tokens
    return { reply: validateReply(input, value), stats: { model, bytes, firstMs, chunks, ms: Date.now() - start,
      tokens: Number.isSafeInteger(tokens) && tokens >= 0 ? tokens : undefined } }
  }
  throw Error('interrupted')
}
