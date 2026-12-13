import { afterEach, expect, test, vi } from 'vitest'
import { catalog, infer } from '../bridge/inference.ts'

afterEach(() => vi.unstubAllGlobals())
const sample = { questionId: 'EI-MOCK-001-practice-1', choice: 1, mode: 'feedback', reasoning: '' } as const
const reply = { conceptId: 'EI-MOCK-001', diagnosis: 'correct', explanation: '12 ÷ 4 = 3 A.',
  followUp: 'What if resistance doubled?', next: 'Continue independently' }
const content = JSON.stringify(reply)
const delta = { type: 'response.output_text.delta', delta: content }
function completed(text: string) {
  return { type: 'response.completed', response: { status: 'completed', usage: { total_tokens: 99 },
    output: [{ type: 'message', role: 'assistant', content: [{ type: 'output_text', text }] }] } }
}
function simulate(...events: unknown[]) {
  const stream = events.map(e => 'data: ' + JSON.stringify(e) + '\r\n\r\n').join('')
  const bytes = new TextEncoder().encode(stream)
  const fetch = vi.fn(async () => new Response(new ReadableStream({
    start(c) {
      for (let i = 0; i < bytes.length; i += 3) c.enqueue(bytes.slice(i, i + 3))
      c.close()
    },
  })))
  vi.stubGlobal('fetch', fetch)
  return fetch
}
const run = (progress = vi.fn()) => infer('synthetic', 'fixture', sample, AbortSignal.timeout(2000), progress)
test('simulated split SSE requires matching terminal text and uses one request', async () => {
  const fetch = simulate({ ...delta, delta: content.slice(0, 10) }, { ...delta, delta: content.slice(10) }, completed(content))
  const progress = vi.fn()
  expect(await run(progress)).toMatchObject({ reply, stats: { model: 'fixture', chunks: 2, tokens: 99 } })
  expect(progress.mock.calls).toEqual([[1], [2]])
  expect(fetch).toHaveBeenCalledExactlyOnceWith('https://api.openai.com/v1/responses',
    expect.objectContaining({ method: 'POST', redirect: 'error', body: expect.stringContaining('"store":false') }))
})
test.each([
  ['interrupted', [delta]],
  ['incomplete', [delta, { type: 'response.incomplete' }]],
  ['failed', [delta, { type: 'error', message: 'do not return raw diagnostics' }]],
  ['limit', [delta, { type: 'response.failed', response: { error: { code: 'subscription_sharing_usage_limit_exceeded' } } }]],
  ['unavailable', [{ type: 'error', code: 'subscription_sharing_usage_unavailable' }]],
  ['invalid', [delta, completed('different')]],
  ['invalid', [{ ...delta, delta: '{}' }, completed('{}')]],
  ['invalid', [completed(content)]],
] as const)('simulated stream stops safely · %s', async (code, events) => {
  const fetch = simulate(...events)
  await expect(run()).rejects.toThrow(code)
  expect(fetch).toHaveBeenCalledTimes(1)
})
test.each([[401,'auth'], [403,'restricted'], [429,'limit'], [400,'model'], [503,'unavailable']] as const)(
  'admission status %i without standard error shape', async (status, code) => {
    vi.stubGlobal('fetch', async () => Response.json({ detail: 'private' }, { status }))
    await expect(run()).rejects.toThrow(code)
  })
test('only displayable catalog models survive in server order', async () => {
  vi.stubGlobal('fetch', async () => Response.json({ models: [
    { slug: 'hidden', visibility: 'hide', display_name: 'Internal' },
    { slug: 'z', visibility: 'list', display_name: 'Z' },
    { slug: 'a', visibility: 'list', display_name: 'A' },
  ] }))
  expect(await catalog('synthetic')).toEqual([{ slug: 'z', name: 'Z' }, { slug: 'a', name: 'A' }])
})
