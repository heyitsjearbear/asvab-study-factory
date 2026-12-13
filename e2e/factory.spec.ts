import { test, expect, type Page } from '@playwright/test'
import { questions } from '../src/content/bank'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const click = async (page: Page, name: string) => button(page, name).click()
async function answer(page: Page, id: string, pass = true) {
  const q = questions.find((item) => item.id === id)!
  await expect(page.getByRole('heading', { name: q.prompt, exact: true })).toBeVisible()
  await page
    .locator('.answers button')
    .nth(pass ? q.answer : (q.answer + 1) % 4)
    .click()
  await click(page, 'Check answer')
  await expect(
    page.getByRole('heading', { name: pass ? 'Correct!' : 'Not quite', exact: true }),
  ).toBeVisible()
  await click(page, pass ? 'Continue' : 'Investigate mistake')
}
async function verification(page: Page) {
  await click(page, 'Lock In')
  await answer(page, 'EI-MOCK-001-practice-1')
  await answer(page, 'EI-MOCK-001-retest-1')
  await answer(page, 'EI-MOCK-001-retest-2')
  await expect(button(page, 'Approve')).toBeVisible()
}
test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await expect(button(page, 'Lock In')).toBeVisible()
})
test('A · start quickly, verify two fresh items, reload checkpoint and approve', async ({ page }) => {
  await verification(page)
  await page.reload()
  await expect(page.locator('.change span')).toHaveText('targeted remediation')
  await expect(page.locator('.change strong')).toHaveText('provisional mastery')
  await click(page, 'Approve')
  await expect(page.getByText('Mastery change approved')).toBeVisible()
  await expect(page.getByText('Review · In 3 days')).toBeVisible()
  await expect(page.locator('.stats')).toContainText('3 / 3')
  await click(page, 'Back home')
  await expect(button(page, 'Lock In')).toBeVisible()
  await page.reload()
  await click(page, 'Progress')
  await expect(page.locator('summary').first()).toContainText('provisional mastery')
})
test('B · pause and reload at diagnosis then repair a conceptual error', async ({ page }) => {
  await click(page, 'Lock In')
  await answer(page, 'EI-MOCK-001-practice-1', false)
  await expect(page.getByRole('heading', { name: 'What happened?' })).toBeVisible()
  await click(page, 'Pause')
  await expect(button(page, 'Resume session')).toBeVisible()
  await page.reload()
  await click(page, 'Resume session')
  await page.getByText('I used the wrong rule').click()
  await expect(page.getByRole('heading', { name: 'Guided repair' })).toBeVisible()
  await click(page, 'Try focused practice')
  await answer(page, 'EI-MOCK-001-repair-1')
  await click(page, 'End session')
  await expect(page.locator('.stats')).toContainText('1 / 2')
  await expect(page.getByText('Mastery unchanged')).toBeVisible()
})
for (const [cause, activity] of [
  ['I made a calculation slip', 'repair'],
  ['I’m not sure', 'investigate'],
]) {
  test('B · ' + cause, async ({ page }) => {
    await click(page, 'Lock In')
    await answer(page, 'EI-MOCK-001-practice-1', false)
    await page.getByText(cause).click()
    await answer(page, 'EI-MOCK-001-' + activity + '-1')
    await expect(page.getByText('Independent retest')).toBeVisible()
  })
}
test('C · investigate delayed retention and require second miss and approval', async ({ page }) => {
  await click(page, '10 minutes')
  await expect(page.getByText('Measurement conversions')).toBeVisible()
  await click(page, 'Lock In')
  for (const purpose of ['retention', 'investigate']) {
    await answer(page, 'AR-MOCK-002-' + purpose + '-1', false)
    await page.getByText('I used the wrong rule').click()
  }
  await expect(page.locator('.change span')).toHaveText('delayed retention supported')
  await expect(page.locator('.change strong')).toHaveText('targeted remediation')
  await click(page, 'Approve')
  await expect(page.locator('.study')).toContainText('Measurement conversions · targeted remediation')
  await click(page, 'Back home')
  await click(page, 'Change')
  await page.locator('.pick').filter({ hasText: 'Measurement conversions' }).click()
  await click(page, 'Lock In')
  await expect(page.getByRole('heading', { name: 'Guided repair' })).toBeVisible()
})
test('correcting a grade invalidates the unsupported promotion', async ({ page }) => {
  await verification(page)
  await click(page, 'Correct a grade')
  await button(page, 'Mark as incorrect and recheck').first().click()
  await expect(page.getByText('Mastery unchanged')).toBeVisible()
  await expect(page.locator('.stats')).toContainText('2 / 3')
})
test('new retest request, duration, override and confirmed reset', async ({ page }) => {
  await verification(page)
  await click(page, 'Request another retest')
  await click(page, 'Back home')
  await expect(page.getByText(/Independent retest/)).toBeVisible()
  await click(page, '45 minutes')
  await expect(button(page, '45 minutes')).toHaveAttribute('aria-pressed', 'true')
  await click(page, 'Energized')
  await expect(button(page, 'Energized')).toHaveAttribute('aria-pressed', 'true')
  await page.reload()
  await expect(button(page, '45 minutes')).toHaveAttribute('aria-pressed', 'true')
  await click(page, 'Study')
  await page.getByText('Fractions', { exact: true }).click()
  await click(page, 'Lock In')
  await expect(page.getByRole('heading', { name: 'Fractions' })).toBeVisible()
  await click(page, 'Settings')
  await click(page, 'Reset demo')
  await click(page, 'Cancel')
  await click(page, 'Reset demo')
  await click(page, 'Yes, reset demo')
  await expect(button(page, '20 minutes')).toHaveAttribute('aria-pressed', 'true')
})
test('phone layout, keyboard launch, local-only assets and live canvas', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await expect(page.locator('canvas')).toBeVisible()
  await expect(button(page, 'Lock In')).toBeInViewport()
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
  await button(page, 'Lock In').focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('.answers')).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
  expect(
    await page.evaluate(() =>
      performance
        .getEntriesByType('resource')
        .every((e) => e.name.startsWith(location.origin) || e.name.startsWith('data:')),
    ),
  ).toBeTruthy()
})

test('rapid custom duration survives reload and a confirmed reset clears the draft', async ({ page }) => {
  await click(page, 'Custom')
  const input = page.getByRole('spinbutton')
  await input.fill('')
  await input.pressSequentially('180')
  await expect(button(page, 'Lock In')).toBeEnabled()
  await page.reload()
  await expect(input).toHaveValue('180')
  await click(page, 'Settings')
  await click(page, 'Reset demo')
  await click(page, 'Yes, reset demo')
  await expect(input).toHaveCount(0)
  await expect(button(page, '20 minutes')).toHaveAttribute('aria-pressed', 'true')
})

test('stale tab and duplicate answer clicks preserve the first answer once', async ({ page, context }) => {
  await click(page, 'Lock In')
  await expect(page.locator('.answers')).toBeVisible()
  const other = await context.newPage()
  await other.goto('/')
  await other.locator('.answers button').first().click()
  await page.locator('.answers button').nth(1).click()
  await button(page, 'Check answer').dblclick()
  await expect(page.getByText('Correct!', { exact: true })).toBeVisible()
  await click(other, 'Check answer')
  await expect(other.getByRole('alert')).toContainText('Another tab saved first')
  await expect(other.getByText('Your answer · 3 A')).toBeVisible()
  await click(other, 'End session')
  await expect(other.locator('.stats')).toContainText('1 / 1')
})

test('cosmetic storage denial does not block study or IndexedDB resumption', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { get() { throw new Error('Unavailable') } })
  })
  await page.reload()
  await click(page, 'Lock In')
  await expect(page.locator('.answers')).toBeVisible()
  await page.reload()
  await expect(page.locator('.answers')).toBeVisible()
})

test('soundscape changes preserve the live question and reload the saved mix', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await click(page, 'Lock In')
  await page.locator('.answers button').nth(1).click()
  await click(page, 'Soundscape')
  const dialog = page.getByRole('dialog', { name: 'Soundscape' })
  expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
  await dialog.getByRole('combobox', { name: 'Preset', exact: true }).selectOption({ label: 'Living Bedroom' })
  const style = dialog.getByRole('combobox', { name: 'Music style', exact: true })
  await expect(style).toHaveValue('No music')
  await style.selectOption({ label: 'Relaxing piano' })
  await click(page, 'Next track')
  await click(page, 'Shuffle')
  await click(page, 'Pause music')
  await click(page, 'Mute character sounds')
  await click(page, 'Mute all')
  await click(page, 'Close')
  await expect(page.locator('.answers button').nth(1)).toHaveAttribute('aria-pressed', 'true')
  await page.reload()
  await click(page, 'Soundscape')
  await expect(style).toHaveValue('Relaxing piano')
  for (const control of ['Mute all', 'Mute character sounds', 'Shuffle']) {
    await expect(button(page, control)).toHaveAttribute('aria-pressed', 'true')
  }
  await expect(button(page, 'Play music')).toBeVisible()
  await click(page, 'Close')
  await expect(page.locator('.answers')).toBeVisible()
})
