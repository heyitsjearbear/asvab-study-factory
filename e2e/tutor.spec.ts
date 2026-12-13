import { test, expect } from '@playwright/test'
import { once } from 'node:events'
import { bridge } from '../bridge/server.ts'
import type { Auth } from '../bridge/auth.ts'

// An isolated process-local simulation. No OpenAI request, browser profile or real keychain.
test.use({ trace: 'off' })
test('loopback bridge, simulated consent and streamed tutor, cancellation, limits and offline study', async ({ page, context }) => {
  test.setTimeout(50000)
  const origin = 'http://127.0.0.1:4184'
  let signedIn = false, pending = false, requests = 0, cancelled = false
  let mode = 'hold'
  const auth = {
    status: async () => ({ accounts: signedIn ? [{ id: 'demo', label: 'Simulated account', plan: true, signedIn }] : [],
      active: signedIn ? 'demo' : undefined, pending }),
    begin: async () => { pending = true; return 'https://auth.openai.com/simulated' },
    finish: async () => { signedIn = true; pending = false },
    cancel: async () => { pending = false },
    disconnect: async () => { signedIn = false },
    token: async () => 'simulated',
  }
  const server = bridge(auth as unknown as Auth, origin, 'synthetic')
  server.listen(4184, '127.0.0.1')
  await once(server, 'listening')
  const realFetch = globalThis.fetch
  globalThis.fetch = async (url, options) => {
    if (String(url) === 'https://api.openai.com/v1/models')
      return Response.json({ models: [{ slug: 'simulated', display_name: 'Simulation', visibility: 'list' }] })
    if (String(url) !== 'https://api.openai.com/v1/responses') throw Error('unexpected')
    requests++
    const body = JSON.parse(String(options!.body))
    const input = JSON.parse(body.input[0].content)
    const text = JSON.stringify({ conceptId: 'EI-MOCK-001', diagnosis: 'correct', next: 'Continue independently',
      explanation: input.previous ? 'Simulated follow-up · Doubling resistance halves current.' : 'Simulated reply · 12 V ÷ 4 Ω = 3 A.',
      followUp: 'How does resistance affect current at fixed voltage?' })
    const stream = new ReadableStream({
      start(c) {
        const send = (event: unknown) => c.enqueue(new TextEncoder().encode('data: ' + JSON.stringify(event) + '\n\n'))
        send({ type: 'response.output_text.delta', delta: text })
        if (mode === 'hold') {
          options!.signal!.addEventListener('abort', () => { cancelled = true; c.close() })
          return
        }
        if (mode === 'limit') send({ type: 'response.failed', response: { error: { code: 'subscription_sharing_usage_limit_exceeded' } } })
        else send({ type: 'response.completed', response: { status: 'completed',
          output: [{ type: 'message', role: 'assistant', content: [{ type: 'output_text', text: mode === 'invalid' ? '{}' : text }] }] } })
        c.close()
      },
    })
    return new Response(stream, { headers: { 'Content-Type': 'text/event-stream' } })
  }
  const click = (name: string) => page.getByRole('button', { name, exact: true }).click({ timeout: 10000 })
  const screenshot = async (name: string) => {
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
    await page.screenshot({ path: 'output/playwright/' + name + '.jpg', quality: 85, fullPage: true })
  }
  try {
    await page.setContent('<form method="post" action="' + origin + '/pair"><button name="pair" value="synthetic">Launch</button></form>')
    await click('Launch')
    await click('Synthetic · Connect ChatGPT')
    await expect(page.getByText('Disconnected')).toBeVisible()
    await screenshot('connect-wide')
    // Complete the synthetic callback locally without navigating to any external sign-in page.
    await page.request.get(origin + '/auth/callback')
    await page.reload()
    await click('Got it')
    await click('Check available models')
    await expect(page.getByLabel('Tutor model')).toHaveValue('simulated')
    await expect(page.getByText('Enable for this run')).toBeDisabled()
    await page.getByRole('checkbox').check()
    await click('Enable for this run')
    await expect(page.getByText(/Tutoring enabled/)).toBeVisible()
    await click('Close')
    await click('Lock In')
    await expect(page.getByText('Ask ChatGPT')).toHaveCount(0)
    await page.locator('.answers button').nth(1).click()
    await click('Check answer')
    await expect(page.getByText('Independent evidence saved')).toBeVisible()
    expect(requests).toBe(0)
    await click('Ask ChatGPT')
    await expect(page.getByText(/Checking streamed reply/)).toBeVisible()
    await expect(page.getByText(/Simulated reply/)).toHaveCount(0)
    await click('Soundscape')
    await click('Close')
    await click('Cancel')
    await expect.poll(() => cancelled).toBe(true)
    mode = 'invalid'
    await click('Try again')
    await expect(page.getByRole('alert')).toContainText('Unexpected format')
    mode = 'valid'
    await click('Try again')
    await expect(page.getByText(/Simulated reply/)).toBeVisible()
    await screenshot('simulated-wide')
    await page.getByRole('textbox').fill('What if resistance doubles?')
    await click('Ask follow-up')
    await expect(page.getByText(/Simulated follow-up/)).toBeVisible()
    await page.setViewportSize({ width: 390, height: 844 })
    await screenshot('simulated-narrow')
    mode = 'limit'
    await page.getByRole('textbox').fill('Another example?')
    await click('Ask follow-up')
    await expect(page.getByRole('alert')).toContainText('Usage limit reached')
    await click('Disconnect')
    await expect(page.getByText('Disconnected')).toBeVisible()
    await screenshot('connect-narrow')
    await click('Close')
    await page.reload()
    await expect(page.getByText('Independent evidence saved')).toBeVisible()
    await context.setOffline(true)
    await click('Continue')
    await expect(page.getByText('No hints')).toBeVisible()
    await expect(page.getByRole('textbox')).toHaveCount(0)
    await click('End session')
    await expect(page.locator('.stats')).toContainText('1 / 1')
    expect(requests).toBe(5)
  } finally {
    globalThis.fetch = realFetch
    server.close()
    server.closeAllConnections()
  }
})
