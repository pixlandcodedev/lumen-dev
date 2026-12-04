import { expect, type Page, test } from '@playwright/test'
import { readFileSync } from 'node:fs'
import type { Problem } from '../src/core/draw.ts'
import { buildSteps } from '../src/core/walk.ts'

const ARTIFACTS = '/opt/cursor/artifacts'

async function fits(page: Page) {
  const extra = await page.evaluate(() => {
    const root = document.documentElement
    const body = document.body
    return Math.max(root.scrollWidth - root.clientWidth, body.scrollWidth - body.clientWidth)
  })
  expect(extra).toBeLessThanOrEqual(1)
}

async function noVerticalScroll(page: Page) {
  const extra = await page.evaluate(() => document.documentElement.scrollHeight - document.documentElement.clientHeight)
  expect(extra).toBeLessThanOrEqual(1)
}

async function inViewport(page: Page, locator: ReturnType<Page['getByRole']>) {
  const box = await locator.boundingBox()
  const viewport = page.viewportSize()
  expect(box).not.toBeNull()
  expect(viewport).not.toBeNull()
  if (!box || !viewport) return
  expect(box.y).toBeGreaterThanOrEqual(-1)
  expect(box.x).toBeGreaterThanOrEqual(-1)
  expect(box.y + box.height).toBeLessThanOrEqual(viewport.height + 1)
  expect(box.x + box.width).toBeLessThanOrEqual(viewport.width + 1)
}

const KEEP = new Set([
  'walkthrough-nudge-390',
  'walkthrough-reveal-390',
  'retry-390',
  'walkthrough-360',
  'walkthrough-1280',
  'practice-360x640',
  'practice-390x844',
  'walkthrough-360x640',
  'walkthrough-390x844',
  'home-scrolled-390x844',
  'family-scrolled-390x844',
  'family-scrolled-1280x800',
  'pin-360x640',
  'family-1280x800',
  'paper-390x844',
  'paper-1280x800',
])

async function shot(page: Page, name: string) {
  await fits(page)
  if (KEEP.has(name)) await page.screenshot({ path: `${ARTIFACTS}/${name}.png` })
}

async function at(page: Page, width: number) {
  await page.setViewportSize({ width, height: 900 })
}

async function press(page: Page, digit: string) {
  const practice = page.getByRole('group', { name: 'Digits' })
  const pin = page.getByRole('group', { name: 'PIN digits' })
  const pad = (await practice.count()) > 0 ? practice : pin
  await pad.getByRole('button', { name: digit, exact: true }).click()
}

async function topBarTaps(page: Page) {
  const heights = await page.locator('header.page button').evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect().height))
  expect(heights.length).toBeGreaterThan(0)
  for (const height of heights) expect(height).toBeGreaterThanOrEqual(44)
  const bar = await page.locator('header.page .topbar, header.page .practice-top').first().boundingBox()
  expect(bar).not.toBeNull()
  if (!bar) return
  expect(bar.height).toBeGreaterThanOrEqual(46)
  expect(bar.height).toBeLessThanOrEqual(52)
}

async function wordmarkFamily(page: Page) {
  return page.locator('.wordmark').first().evaluate((el) => getComputedStyle(el).fontFamily)
}

async function cellsInsideSheet(page: Page) {
  const outside = await page.evaluate(() => {
    const sheet = document.querySelector('.paper-page')
    if (!sheet) return 999
    const box = sheet.getBoundingClientRect()
    return Array.from(sheet.querySelectorAll('.pp .c')).filter((cell) => {
      const rect = cell.getBoundingClientRect()
      return rect.left < box.left - 1 || rect.right > box.right + 1 || rect.top < box.top - 1 || rect.bottom > box.bottom + 1
    }).length
  })
  expect(outside).toBe(0)
}

async function divisionDigitsMatch(page: Page) {
  if ((await page.locator('.paper-div .c.dd').count()) === 0) return
  const addition = await page.locator('.pp .sheet:not(.div) .row:not(.scratch):not(.paper-ans) .c').first().evaluate((el) => getComputedStyle(el).fontSize)
  const division = await page.locator('.paper-div .c.dd').first().evaluate((el) => getComputedStyle(el).fontSize)
  expect(division).toBe(addition)
}

async function keypadMatchesPractice(page: Page) {
  const keys = await page.getByRole('group', { name: 'Digits' }).locator('.key').evaluateAll((nodes) =>
    nodes.map((node) => ({
      text: (node.textContent ?? '').trim(),
      hidden: node.getAttribute('aria-hidden') === 'true',
      x: node.getBoundingClientRect().x,
      y: node.getBoundingClientRect().y,
    })),
  )
  const zero = keys.find((item) => item.text === '0')
  const erase = keys.find((item) => item.text === 'Erase')
  const eight = keys.find((item) => item.text === '8')
  const nine = keys.find((item) => item.text === '9')
  const blank = keys.find((item) => item.hidden)
  expect(zero && erase && eight && nine && blank).toBeTruthy()
  if (!zero || !erase || !eight || !nine || !blank) return
  expect(Math.abs(zero.x - eight.x)).toBeLessThan(12)
  expect(Math.abs(erase.x - nine.x)).toBeLessThan(12)
  expect(blank.x).toBeLessThan(zero.x - 8)
  expect(zero.y).toBeGreaterThan(eight.y + 8)
}

async function answerAddition(page: Page) {
  const box = page.locator('[data-practice]')
  const an = Number(await box.getAttribute('data-an'))
  const as = Number(await box.getAttribute('data-as'))
  const bn = Number(await box.getAttribute('data-bn'))
  const bs = Number(await box.getAttribute('data-bs'))
  const scale = Math.max(as, bs)
  const n = an * 10 ** (scale - as) + bn * 10 ** (scale - bs)
  const digits = String(Math.abs(n))
  for (const ch of [...digits].reverse()) await press(page, ch)
  if (n < 0) await page.getByRole('button', { name: 'Toggle the answer sign' }).click()
  await page.getByRole('button', { name: 'Check', exact: true }).click()
}

test('practice, family, and offline', async ({ page, context }) => {
  test.setTimeout(240_000)
  await at(page, 390)
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Set a parent PIN' })).toBeVisible()
  await page.setViewportSize({ width: 360, height: 640 })
  await fits(page)
  await noVerticalScroll(page)
  await inViewport(page, page.getByRole('button', { name: '0', exact: true }))
  await inViewport(page, page.getByRole('button', { name: 'Erase', exact: true }))
  await at(page, 390)

  for (const digit of ['2', '5', '8', '0']) await press(page, digit)
  await expect(page.getByRole('heading', { name: 'Enter the same PIN again' })).toBeVisible()
  for (const digit of ['2', '5', '8', '0']) await press(page, digit)
  await expect(page.getByRole('heading', { name: 'Your recovery code' })).toBeVisible({ timeout: 30_000 })
  await page.getByRole('button', { name: 'I have written it down' }).click()

  await expect(page.getByRole('heading', { name: 'What is the learner’s first name?' })).toBeVisible()
  await shot(page, 'setup-390')
  await at(page, 1280)
  await shot(page, 'setup-1280')
  await at(page, 390)
  await page.getByLabel('First name').fill('Maya')
  await page.getByRole('button', { name: 'Next' }).click()
  await page.getByRole('radio', { name: '3', exact: true }).click()
  await page.getByRole('button', { name: 'Next' }).click()
  await page.getByRole('button', { name: 'Next' }).click()
  await page.getByRole('radio', { name: '8', exact: true }).click()
  await page.getByRole('button', { name: 'Save and go home' }).click()

  await expect(page.getByRole('heading', { name: /Maya/ })).toBeVisible()
  const homeWordmark = await wordmarkFamily(page)
  expect(homeWordmark.toLowerCase()).toContain('serif')
  await topBarTaps(page)
  await page.emulateMedia({ media: 'print' })
  await expect(page.locator('header.page')).toBeHidden()
  await page.emulateMedia({ media: 'screen' })
  const bar = page.locator('header.page')
  await expect(bar).toBeVisible()
  const barStyle = await bar.evaluate((el) => {
    const style = getComputedStyle(el)
    return { position: style.position, border: style.borderBottomWidth, background: style.backgroundColor, pad: style.paddingTop }
  })
  expect(barStyle.position).toBe('sticky')
  expect(parseFloat(barStyle.border)).toBe(1)
  expect(barStyle.background).toBe('rgb(243, 241, 236)')
  expect(barStyle.pad).toBe('0px')
  const hasSafeArea = await page.evaluate(() =>
    Array.from(document.styleSheets).some((sheet) => {
      try {
        return Array.from(sheet.cssRules).some((rule) => rule.cssText.includes('safe-area-inset-top'))
      } catch {
        return false
      }
    }),
  )
  expect(hasSafeArea).toBe(true)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(40)
  await fits(page)
  await inViewport(page, bar)
  await inViewport(page, page.getByRole('group', { name: 'View' }))
  await inViewport(page, page.getByRole('button', { name: 'Family', exact: true }))
  await shot(page, 'home-scrolled-390x844')
  await page.evaluate(() => window.scrollTo(0, 0))
  await at(page, 390)
  await shot(page, 'home-390')
  await at(page, 1280)
  await shot(page, 'home-1280')
  await at(page, 390)

  const stored = await page.evaluate(() => localStorage.getItem('lumen.v1'))
  await page.getByRole('button', { name: 'Paper set' }).click()
  await expect(page.getByRole('heading', { name: 'Lumen · Paper set' })).toBeVisible()
  await expect(page.locator('.pp')).toHaveCount(8)
  await expect(page.locator('.pp-key')).toHaveCount(0)
  await page.getByRole('button', { name: 'New page' }).click()
  expect(await page.evaluate(() => localStorage.getItem('lumen.v1'))).toBe(stored)
  await page.setViewportSize({ width: 360, height: 640 })
  await fits(page)
  await cellsInsideSheet(page)
  await divisionDigitsMatch(page)
  await page.setViewportSize({ width: 390, height: 844 })
  await fits(page)
  await cellsInsideSheet(page)
  await divisionDigitsMatch(page)
  await shot(page, 'paper-390x844')
  await page.setViewportSize({ width: 1280, height: 800 })
  await fits(page)
  await cellsInsideSheet(page)
  await divisionDigitsMatch(page)
  await shot(page, 'paper-1280x800')
  await page.emulateMedia({ media: 'print' })
  await expect(page.locator('.paper-controls')).toBeHidden()
  await expect(page.locator('header.page')).toHaveCount(0)
  await expect(page.locator('.pp-key')).toHaveCount(0)
  await divisionDigitsMatch(page)
  await page.emulateMedia({ media: 'screen' })
  await page.getByRole('switch', { name: /Answer key/ }).click()
  await expect(page.getByRole('heading', { name: 'Enter the parent PIN' })).toBeVisible()
  await expect(page.getByText('To turn the answer key on.')).toBeVisible()
  for (const digit of ['1', '1', '1', '1']) await press(page, digit)
  await expect(page.getByText('That PIN is not right.')).toBeVisible()
  await expect(page.locator('.pp-key')).toHaveCount(0)
  await page.getByRole('switch', { name: /Answer key/ }).click()
  for (const digit of ['2', '5', '8', '0']) await press(page, digit)
  await expect(page.locator('.pp-key')).toBeVisible()
  await page.emulateMedia({ media: 'print' })
  await expect(page.locator('.paper-controls')).toBeHidden()
  await expect(page.locator('.pp-key')).toBeVisible()
  await page.pdf({ path: `${ARTIFACTS}/paper-sample.pdf`, format: 'Letter' })
  await page.emulateMedia({ media: 'screen' })
  await page.getByRole('switch', { name: /Answer key/ }).click()
  await expect(page.getByRole('heading', { name: 'Enter the parent PIN' })).toHaveCount(0)
  await expect(page.locator('.pp-key')).toHaveCount(0)
  await page.getByRole('button', { name: 'Home' }).click()
  await expect(page.getByRole('heading', { name: /Maya/ })).toBeVisible()

  await page.getByRole('button', { name: /Add four-digit numbers/ }).click()
  await expect(page.locator('[data-skill="g3.add.4d"]')).toBeVisible()
  await keypadMatchesPractice(page)
  await shot(page, 'practice-addition-390')
  await at(page, 1280)
  await fits(page)
  await shot(page, 'practice-addition-1280')
  await at(page, 360)
  await fits(page)
  await shot(page, 'practice-360')
  await page.setViewportSize({ width: 360, height: 640 })
  await fits(page)
  await noVerticalScroll(page)
  await inViewport(page, page.getByRole('group', { name: 'Digits' }))
  await inViewport(page, page.getByRole('button', { name: 'Check', exact: true }))
  await shot(page, 'practice-360x640')
  await page.setViewportSize({ width: 390, height: 844 })
  await fits(page)
  await shot(page, 'practice-390x844')
  await at(page, 390)

  await press(page, '1')
  await page.getByRole('button', { name: 'Check', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Not yet.' })).toBeVisible()
  await expect(page.locator('.sheet.locked .slot.active, .sheet.locked .scratch.active')).toHaveCount(0)
  await shot(page, 'not-yet-390')
  await at(page, 1280)
  await shot(page, 'not-yet-1280')
  await at(page, 390)
  await page.getByRole('button', { name: 'Next problem' }).click()

  for (let n = 1; n < 8; n += 1) {
    await answerAddition(page)
    if (n === 1) {
      await expect(page.getByRole('heading', { name: 'Correct.' })).toBeVisible()
      await expect(page.locator('.sheet.locked .slot.active, .sheet.locked .scratch.active')).toHaveCount(0)
      await shot(page, 'correct-390')
      await at(page, 1280)
      await shot(page, 'correct-1280')
      await at(page, 390)
    } else {
      await expect(page.getByRole('heading', { name: 'Correct.' })).toBeVisible()
    }
    await page.getByRole('button', { name: n === 7 ? 'See the summary' : 'Next problem' }).click()
  }

  await expect(page.getByRole('heading', { name: 'Not yet mastered.' })).toBeVisible()
  expect(await wordmarkFamily(page)).toBe(homeWordmark)
  await shot(page, 'summary-390')
  await at(page, 1280)
  await shot(page, 'summary-1280')
  await at(page, 390)
  await page.getByRole('button', { name: 'Done' }).click()

  await page.evaluate(() => {
    const raw = localStorage.getItem('lumen.v1')
    if (!raw) throw new Error('missing record')
    const record = JSON.parse(raw) as {
      learners: { skillRecent: Record<string, { correct: boolean; seconds: number; timed: boolean; ratio: number; at: string }[]> }[]
    }
    const learner = record.learners[0]
    if (!learner) throw new Error('missing learner')
    learner.skillRecent['g3.add.4d'] = Array.from({ length: 10 }, (_, i) => ({
      correct: true,
      seconds: i === 4 ? 23 : 14,
      timed: false,
      ratio: (i === 4 ? 23 : 14) / 20,
      limitSeconds: 20,
      at: `2026-11-21T18:${String(i).padStart(2, '0')}:00.000Z`,
    }))
    localStorage.setItem('lumen.v1', JSON.stringify(record))
  })
  await page.reload()
  await page.getByRole('button', { name: 'Family' }).click()
  await expect(page.getByRole('heading', { name: 'Enter the parent PIN' })).toBeVisible()
  await page.setViewportSize({ width: 360, height: 640 })
  await fits(page)
  await noVerticalScroll(page)
  await inViewport(page, page.getByRole('button', { name: '0', exact: true }))
  await inViewport(page, page.getByRole('button', { name: 'Erase', exact: true }))
  await inViewport(page, page.getByRole('button', { name: 'Forgot PIN?' }))
  await shot(page, 'pin-360x640')
  await at(page, 390)
  await shot(page, 'pin-390')
  await at(page, 1280)
  await shot(page, 'pin-1280')
  await at(page, 390)
  for (const digit of ['2', '5', '8', '0']) await press(page, digit)
  await expect(page.getByRole('heading', { name: 'Maya' })).toBeVisible({ timeout: 20_000 })
  expect(await wordmarkFamily(page)).toBe(homeWordmark)
  await topBarTaps(page)
  await expect(page.locator('.fam-overtime')).toContainText('All right; 1 of the last 10 over time.')
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.evaluate(() => window.scrollTo(0, 0))
  await fits(page)
  await shot(page, 'family-1280x800')
  await at(page, 390)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(40)
  await fits(page)
  await inViewport(page, page.locator('header.page'))
  await inViewport(page, page.getByRole('button', { name: 'Student', exact: true }))
  await inViewport(page, page.getByRole('button', { name: 'Family', exact: true }))
  await shot(page, 'family-scrolled-390x844')
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
  await fits(page)
  await inViewport(page, page.locator('header.page'))
  await inViewport(page, page.getByRole('button', { name: 'Student', exact: true }))
  await inViewport(page, page.getByRole('group', { name: 'View' }))
  await shot(page, 'family-scrolled-1280x800')
  await page.evaluate(() => window.scrollTo(0, 0))
  await at(page, 390)
  await shot(page, 'family-390')
  await at(page, 1280)
  await shot(page, 'family-1280')
  await at(page, 390)

  await page.getByRole('button', { name: 'Add a learner' }).click()
  await page.getByLabel('First name').fill('Ada')
  await page.getByRole('button', { name: 'Next' }).click()
  await page.getByRole('radio', { name: '4', exact: true }).click()
  await page.getByRole('button', { name: 'Next' }).click()
  await page.getByRole('button', { name: 'Next' }).click()
  await page.getByRole('radio', { name: '8', exact: true }).click()
  await page.getByRole('button', { name: 'Save and go home' }).click()
  await expect(page.getByRole('heading', { name: /Ada/ })).toBeVisible()

  await page.getByRole('button', { name: /Multiply a decimal by one digit/ }).click()
  await press(page, '1')
  await page.getByRole('button', { name: 'Place the decimal point' }).click()
  await expect(page.locator('.pt-slot.placed')).toBeVisible()
  await shot(page, 'practice-decimal-390')
  await at(page, 1280)
  await shot(page, 'practice-decimal-1280')
  await at(page, 390)
  await page.getByRole('button', { name: 'Leave set and go home' }).click()

  await page.getByRole('button', { name: /Long division by a two-digit number/ }).click()
  const width = await page.locator('[data-practice]').getAttribute('data-width')
  expect(Number(width)).toBe(6)
  await page.getByRole('button', { name: /working pair 1 subtract/ }).first().click()
  await press(page, '4')
  await shot(page, 'practice-division-390')
  await at(page, 1280)
  await shot(page, 'practice-division-1280')
  await at(page, 360)
  await fits(page)
  await at(page, 390)
  await page.getByRole('button', { name: 'Leave set and go home' }).click()

  await page.getByRole('button', { name: /Multiply three-digit by two-digit/ }).click()
  expect(Number(await page.locator('[data-practice]').getAttribute('data-width'))).toBeGreaterThanOrEqual(5)
  await at(page, 360)
  await fits(page)
  await at(page, 390)
  await page.getByRole('button', { name: 'Leave set and go home' }).click()

  await page.getByRole('button', { name: 'Family' }).click()
  for (const digit of ['2', '5', '8', '0']) await press(page, digit)
  await expect(page.getByRole('heading', { name: 'Ada' })).toBeVisible({ timeout: 20_000 })
  await page.getByRole('button', { name: 'Add a learner' }).click()
  await page.getByLabel('First name').fill('Leo')
  await page.getByRole('button', { name: 'Next' }).click()
  await page.getByRole('radio', { name: '7', exact: true }).click()
  await page.getByRole('button', { name: 'Next' }).click()
  await page.getByRole('button', { name: 'Next' }).click()
  await page.getByRole('radio', { name: '8', exact: true }).click()
  await page.getByRole('button', { name: 'Save and go home' }).click()
  await expect(page.getByRole('heading', { name: /Leo/ })).toBeVisible()
  await page.getByRole('button', { name: /Subtract a negative/ }).click()
  await expect(page.getByRole('button', { name: 'Toggle the answer sign' })).toBeVisible()
  await shot(page, 'practice-subtraction-390')
  await at(page, 1280)
  await shot(page, 'practice-subtraction-1280')
  await at(page, 360)
  await fits(page)
  await at(page, 390)
  await page.getByRole('button', { name: 'Leave set and go home' }).click()

  await page.evaluate(async () => {
    const ready = await navigator.serviceWorker.ready
    if (!ready.active) throw new Error('service worker is not active')
  })
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('heading', { name: /Leo/ })).toBeVisible()
  await fits(page)
})

function additionProblem(an: number, bn: number): Problem {
  const sum = an + bn
  const whole = Math.max(String(an).length, String(bn).length, String(sum).length)
  return {
    skillId: 'g3.add.4d',
    op: 'add',
    a: { n: an, s: 0 },
    b: { n: bn, s: 0 },
    result: { n: sum, s: 0 },
    remainder: 0,
    traded: true,
    acrossZero: false,
    partials: [],
    steps: [],
    width: whole + 1,
    text: `${an} + ${bn}`,
    signed: false,
    isFact: false,
    needsRemainder: 'none',
    childPointPlaces: 0,
    answerScale: 0,
    whole,
    decimal: 0,
    budgetSeconds: 20,
  }
}

test('guided walkthrough, one nudge, one reveal, then a retry', async ({ page }) => {
  test.setTimeout(120_000)
  await at(page, 390)
  await page.goto('/')
  for (const digit of ['2', '5', '8', '0']) await press(page, digit)
  await expect(page.getByRole('heading', { name: 'Enter the same PIN again' })).toBeVisible()
  for (const digit of ['2', '5', '8', '0']) await press(page, digit)
  await page.getByRole('button', { name: 'I have written it down' }).click()
  await page.getByLabel('First name').fill('Nia')
  await page.getByRole('button', { name: 'Next' }).click()
  await page.getByRole('radio', { name: '3', exact: true }).click()
  await page.getByRole('button', { name: 'Next' }).click()
  await page.getByRole('button', { name: 'Next' }).click()
  await page.getByRole('radio', { name: '8', exact: true }).click()
  await page.getByRole('button', { name: 'Save and go home' }).click()
  await page.getByRole('button', { name: /Add four-digit numbers/ }).click()
  await press(page, '1')
  await page.getByRole('button', { name: 'Check', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Not yet.' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Work through it' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Next problem' })).toBeVisible()
  await expect(page.getByText('1 of 8')).toBeVisible()
  await page.getByRole('button', { name: 'Work through it' }).click()
  await expect(page.getByText('Walkthrough')).toBeVisible()
  await expect(page.getByText('1 of 8')).toBeVisible()
  await expect(page.locator('[data-sheet="attempt"]')).toHaveCount(1)
  await expect(page.locator('[data-sheet="guided"]')).toHaveCount(1)
  await expect(page.locator('.sheet')).toHaveCount(2)
  const attemptZoom = await page.locator('[data-sheet="attempt"]').evaluate((el) => parseFloat(getComputedStyle(el).zoom))
  expect(attemptZoom).toBeLessThan(0.9)
  const attemptBox = await page.locator('[data-sheet="attempt"]').boundingBox()
  const guidedBox = await page.locator('[data-sheet="guided"] .sheet').boundingBox()
  expect(attemptBox && guidedBox && attemptBox.height < guidedBox.height).toBeTruthy()
  await expect(page.locator('[data-sheet="attempt"] button:not([disabled])')).toHaveCount(0)
  await keypadMatchesPractice(page)
  for (const digit of ['9', '9']) await press(page, digit)
  const stepAnswer = page.getByLabel('step answer')
  await expect(stepAnswer).toHaveText('99')
  const border = await stepAnswer.evaluate((el) => {
    const style = getComputedStyle(el)
    return {
      style: style.borderTopStyle,
      top: style.borderTopWidth,
      right: style.borderRightWidth,
      bottom: style.borderBottomWidth,
      left: style.borderLeftWidth,
    }
  })
  expect(border.style).toBe('solid')
  for (const side of [border.top, border.right, border.bottom, border.left]) expect(parseFloat(side)).toBeGreaterThanOrEqual(1)
  await page.getByRole('button', { name: 'Check', exact: true }).click()
  await expect(page.getByRole('status').last()).toContainText('Not yet.')
  await shot(page, 'walkthrough-nudge-390')
  await page.setViewportSize({ width: 360, height: 640 })
  await fits(page)
  await noVerticalScroll(page)
  await inViewport(page, page.getByRole('group', { name: 'Digits' }))
  await inViewport(page, page.getByRole('button', { name: 'Check', exact: true }))
  await shot(page, 'walkthrough-360')
  await shot(page, 'walkthrough-360x640')
  await page.setViewportSize({ width: 390, height: 844 })
  await fits(page)
  await shot(page, 'walkthrough-390x844')
  await at(page, 1280)
  await fits(page)
  await shot(page, 'walkthrough-1280')
  await at(page, 390)
  for (const digit of ['9', '9']) await press(page, digit)
  await page.getByRole('button', { name: 'Check', exact: true }).click()
  await expect(page.getByRole('status').last()).toContainText("It's")
  await shot(page, 'walkthrough-reveal-390')

  const an = Number(await page.locator('[data-practice]').getAttribute('data-an'))
  const bn = Number(await page.locator('[data-practice]').getAttribute('data-bn'))
  const steps = buildSteps(additionProblem(an, bn))
  for (let i = 1; i < steps.length; i += 1) {
    const expected = steps[i]?.expected
    expect(expected).not.toBeNull()
    for (const ch of String(expected)) await press(page, ch)
    await page.getByRole('button', { name: 'Check', exact: true }).click()
  }
  await expect(page.getByText('Walkthrough')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Check', exact: true })).toBeVisible()
  await expect(page.getByText('1 of 8')).toBeVisible()
  await shot(page, 'retry-390')
  await answerAddition(page)
  await expect(page.getByRole('heading', { name: 'Correct.' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Work through it' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Next problem' }).click()
  await page.getByRole('button', { name: 'Leave set and go home' }).click()
  const stored = await page.evaluate(() => {
    const raw = localStorage.getItem('lumen.v1')
    const record = JSON.parse(raw ?? '{}') as { learners: { sessions: { attempts: { correct: boolean; problem: string }[] }[] }[] }
    return record.learners[0]?.sessions.at(-1)?.attempts ?? []
  })
  expect(stored).toHaveLength(1)
  expect(stored[0]?.correct).toBe(false)
})

test('decimal point can be tapped into the right gap', async ({ page }) => {
  test.setTimeout(120_000)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  for (const digit of ['2', '5', '8', '0']) await press(page, digit)
  await expect(page.getByRole('heading', { name: 'Enter the same PIN again' })).toBeVisible()
  for (const digit of ['2', '5', '8', '0']) await press(page, digit)
  await page.getByRole('button', { name: 'I have written it down' }).click()
  await page.getByLabel('First name').fill('Maya')
  await page.getByRole('button', { name: 'Next' }).click()
  await page.getByRole('radio', { name: '4', exact: true }).click()
  await page.getByRole('button', { name: 'Next' }).click()
  await page.getByRole('button', { name: 'Next' }).click()
  await page.getByRole('radio', { name: '8', exact: true }).click()
  await page.getByRole('button', { name: 'Save and go home' }).click()

  async function openDecimal() {
    await page.getByRole('button', { name: /Multiply a decimal by one digit/ }).click()
    await page.locator('[data-skill="g4.mul.dec1d"]').waitFor()
  }

  async function digitsOf() {
    const box = page.locator('[data-practice]')
    const an = Number(await box.getAttribute('data-an'))
    const as = Number(await box.getAttribute('data-as'))
    const bn = Number(await box.getAttribute('data-bn'))
    const bs = Number(await box.getAttribute('data-bs'))
    const scale = as + bs
    const text = String(an * bn).padStart(scale + 1, '0')
    return { an, as, bn, bs, scale, text }
  }

  async function typeDigits(text: string) {
    for (const ch of [...text].reverse()) await press(page, ch)
  }

  for (const width of [360, 390, 1280]) {
    await page.setViewportSize({ width, height: width === 360 ? 640 : width === 390 ? 844 : 800 })
    await openDecimal()
    const pointKey = page.getByRole('button', { name: 'Place the decimal point' })
    const keyBox = await pointKey.boundingBox()
    expect(keyBox && keyBox.width >= 44 && keyBox.height >= 44).toBeTruthy()
    await inViewport(page, pointKey)
    const check = page.getByRole('button', { name: 'Check', exact: true })
    await inViewport(page, check)
    await inViewport(page, page.getByRole('group', { name: 'Digits' }))
    const fits = await page.evaluate(() => document.documentElement.scrollHeight <= window.innerHeight + 1)
    expect(fits).toBe(true)
    const gaps = page.locator('.row.answer button[aria-label="decimal point slot"]')
    const count = await gaps.count()
    expect(count).toBeGreaterThan(0)
    for (let i = 0; i < count; i += 1) {
      const box = await gaps.nth(i).boundingBox()
      expect(box && box.width >= 44 && box.height >= 44).toBeTruthy()
    }
    const taps = await page.evaluate(() => {
      const owns = (selector: string) =>
        Array.from(document.querySelectorAll(selector)).every((el) => {
          const rect = el.getBoundingClientRect()
          const hit = document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2)
          return Boolean(hit && (hit === el || el.contains(hit)))
        })
      return { digits: owns('.row.answer button.c.slot'), gaps: owns('.row.answer button.pt-slot') }
    })
    expect(taps.digits).toBe(true)
    expect(taps.gaps).toBe(true)
    await page.screenshot({ path: `build/decimal-tap-${width}.png` })
    let drawn = await digitsOf()
    let gapCount = count
    let correct = gapCount - drawn.scale
    for (let attempt = 0; correct <= 0 && attempt < 12; attempt += 1) {
      await page.getByRole('button', { name: 'Leave set and go home' }).click()
      await openDecimal()
      drawn = await digitsOf()
      gapCount = await page.locator('.row.answer button[aria-label="decimal point slot"]').count()
      correct = gapCount - drawn.scale
    }
    expect(correct).toBeGreaterThan(0)
    await typeDigits(drawn.text)
    const answerGaps = page.locator('.row.answer button[aria-label="decimal point slot"]')
    await answerGaps.nth(correct - 1).click()
    await expect(page.locator('.row.answer .pt-slot.placed')).toHaveCount(1)
    await page.getByRole('button', { name: 'Check', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Not yet.' })).toBeVisible()
    await page.getByRole('button', { name: 'Next problem' }).click()
    const again = await digitsOf()
    await typeDigits(again.text)
    const nextGaps = page.locator('.row.answer button[aria-label="decimal point slot"]')
    const nextCount = await nextGaps.count()
    await nextGaps.nth(nextCount - again.scale).click()
    await expect(page.locator('.row.answer .pt-slot.placed')).toHaveCount(1)
    if (width === 390) await page.screenshot({ path: 'build/decimal-gap-390.png' })
    await page.getByRole('button', { name: 'Check', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Correct.' })).toBeVisible()
    await page.getByRole('button', { name: 'Leave set and go home' }).click()
  }

  await page.setViewportSize({ width: 390, height: 844 })
  await openDecimal()
  let walk = await digitsOf()
  let walkCorrect = (await page.locator('.row.answer button[aria-label="decimal point slot"]').count()) - walk.scale
  for (let attempt = 0; walkCorrect <= 0 && attempt < 12; attempt += 1) {
    await page.getByRole('button', { name: 'Leave set and go home' }).click()
    await openDecimal()
    walk = await digitsOf()
    walkCorrect = (await page.locator('.row.answer button[aria-label="decimal point slot"]').count()) - walk.scale
  }
  expect(walkCorrect).toBeGreaterThan(0)
  const { an, as, bn, bs, scale } = walk
  await typeDigits(walk.text)
  const gaps = page.locator('.row.answer button[aria-label="decimal point slot"]')
  await gaps.nth(walkCorrect - 1).click()
  await page.getByRole('button', { name: 'Check', exact: true }).click()
  await page.getByRole('button', { name: 'Work through it' }).click()
  await expect(page.getByText('Walkthrough')).toBeVisible()
  const steps = buildSteps({
    skillId: 'g4.mul.dec1d',
    op: 'mul',
    a: { n: an, s: as },
    b: { n: bn, s: bs },
    result: { n: an * bn, s: as + bs },
    remainder: 0,
    traded: false,
    acrossZero: false,
    partials: [an * bn],
    steps: [],
    width: 4,
    text: '',
    signed: false,
    isFact: false,
    needsRemainder: 'none',
    childPointPlaces: scale,
    answerScale: as,
    whole: 2,
    decimal: scale,
    budgetSeconds: 20,
  })
  for (const step of steps) {
    if (step.kind === 'point') {
      const walkGaps = page.locator('.walk-sheet .row.answer button[aria-label="decimal point slot"]')
      const walkCount = await walkGaps.count()
      await walkGaps.nth(walkCount - (step.pointPlaces ?? scale)).click()
      break
    }
    expect(step.expected).not.toBeNull()
    for (const ch of String(step.expected)) await press(page, ch)
    await page.getByRole('button', { name: 'Check', exact: true }).click()
  }
  await expect(page.getByText('Walkthrough')).toHaveCount(0)
  const retry = await digitsOf()
  await typeDigits(retry.text)
  const retryGaps = page.locator('.row.answer button[aria-label="decimal point slot"]')
  await retryGaps.nth((await retryGaps.count()) - retry.scale).click()
  await page.getByRole('button', { name: 'Check', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Correct.' })).toBeVisible()
})

test('a version 1 record loads with the same Mastered marks', async ({ page }) => {
  const at = (minute: number, ratio: number) => ({
    correct: true,
    seconds: 24,
    timed: true,
    ratio,
    at: `2026-11-21T16:${String(minute).padStart(2, '0')}:00-07:00`,
  })
  const record = {
    version: 1,
    createdAt: '2026-11-21T12:00:00-07:00',
    updatedAt: '2026-11-21T16:20:00-07:00',
    device: { activeLearnerId: 'l_maya' },
    parentLock: {
      kdf: { name: 'PBKDF2-SHA-256', iterations: 150000 },
      pinSalt: 'q8mX2r9JkVb3T0w1Zp6YcA==',
      pinHash: '3kq0Jw8pA1vN6yR2tB5sL9cE7uH4mQxZ0aG1dF8iK2o=',
      recoverySalt: 'Vb3T0w1Zp6YcAq8mX2r9Jk==',
      recoveryHash: 'yR2tB5sL9cE7uH4mQxZ0aG1dF8iK2o3kq0Jw8pA1vN=',
      pinSetAt: '2026-11-21T12:00:00-07:00',
      recoverySetAt: '2026-11-21T12:00:00-07:00',
      failedTries: 0,
      waitUntil: null,
      failedSinceOpen: 0,
    },
    learners: [
      {
        id: 'l_maya',
        name: 'Maya',
        grade: '3',
        ops: { add: true, sub: true, mul: true, div: true },
        timed: true,
        setSize: 8,
        createdAt: '2026-11-21T12:00:00-07:00',
        counters: { finishedSets: 1, currentRun: 10, bestRun: 10, tradeCorrect: 0, factCorrect: 0 },
        practiceDays: ['2026-11-21'],
        lastScore: { correct: 8, total: 8, sessionId: 's_1' },
        marks: [{ id: 'first-set', earnedAt: '2026-11-21T16:20:00-07:00', sessionId: 's_1' }],
        skillRecent: {
          'g3.add.4d': [at(0, 0), ...Array.from({ length: 10 }, (_, i) => at(i + 1, 0.8))],
        },
        misses: [],
        sessions: [],
        checks: [],
      },
    ],
  }
  const raw = JSON.stringify(record)
  await page.goto('/')
  await page.evaluate((stored) => localStorage.setItem('lumen.v1', stored), raw)
  await page.reload()
  const row = page.getByRole('button', { name: /Add four-digit numbers/ })
  await expect(row).toContainText('Mastered')
  await expect(page.getByRole('heading', { name: /Maya/ })).toBeVisible()
  const stored = await page.evaluate(() => ({
    version: JSON.parse(localStorage.getItem('lumen.v1') ?? '{}').version as number,
    backup: localStorage.getItem('lumen.v1.backup'),
    limit: JSON.parse(localStorage.getItem('lumen.v1') ?? '{}').learners[0].skillRecent['g3.add.4d'][1].limitSeconds as number,
  }))
  expect(stored.version).toBe(2)
  expect(stored.backup).toBe(raw)
  expect(stored.limit).toBe(30)
  await page.reload()
  await expect(row).toContainText('Mastered')
  expect(await page.evaluate(() => localStorage.getItem('lumen.v1.backup'))).toBe(raw)
})

test('backup export and import at 360, 390, and 1280', async ({ page }) => {
  test.setTimeout(120_000)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  for (const digit of ['2', '5', '8', '0']) await press(page, digit)
  await expect(page.getByRole('heading', { name: 'Enter the same PIN again' })).toBeVisible()
  for (const digit of ['2', '5', '8', '0']) await press(page, digit)
  await page.getByRole('button', { name: 'I have written it down' }).click()
  await page.getByLabel('First name').fill('Maya')
  await page.getByRole('button', { name: 'Next' }).click()
  await page.getByRole('radio', { name: '4', exact: true }).click()
  await page.getByRole('button', { name: 'Next' }).click()
  await page.getByRole('button', { name: 'Next' }).click()
  await page.getByRole('radio', { name: '8', exact: true }).click()
  await page.getByRole('button', { name: 'Save and go home' }).click()
  await expect(page.getByRole('heading', { name: /Maya/ })).toBeVisible()
  await page.evaluate(() => {
    const record = JSON.parse(localStorage.getItem('lumen.v1') ?? '{}') as {
      learners: { skillRecent: Record<string, unknown[]> }[]
    }
    const at = '2026-11-29T16:00:00.000Z'
    const learner = record.learners[0]
    if (!learner) throw new Error('missing learner')
    learner.skillRecent['g4.add.5d'] = Array.from({ length: 10 }, () => ({
      correct: true,
      seconds: 10,
      timed: false,
      ratio: 10 / 30,
      limitSeconds: 30,
      at,
    }))
    localStorage.setItem('lumen.v1', JSON.stringify(record))
  })
  await page.reload()
  await page.getByRole('button', { name: 'Family' }).click()
  for (const digit of ['2', '5', '8', '0']) await press(page, digit)
  const skill = page.locator('.fam-skills li', { hasText: 'Add five-digit numbers' })
  await expect(skill).toContainText('Mastered')

  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Export progress' }).click(),
  ])
  const exported = readFileSync(await download.path(), 'utf8')
  expect(exported).not.toContain('pinHash')
  expect(exported).not.toContain('pinSalt')
  expect(exported).not.toContain('recoveryHash')
  expect(exported).not.toContain('recoverySalt')

  for (const [width, height] of [
    [360, 640],
    [390, 844],
    [1280, 800],
  ] as const) {
    await page.setViewportSize({ width, height })
    await page.locator('#backup-file').setInputFiles({
      name: 'bad.json',
      mimeType: 'application/json',
      buffer: Buffer.from('{'),
    })
    await expect(page.getByText('This file could not be read.')).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Maya' })).toBeVisible()
    await expect(skill).toContainText('Mastered')
    await page.locator('#backup-file').setInputFiles({
      name: 'lumen-backup.json',
      mimeType: 'application/json',
      buffer: Buffer.from(exported),
    })
    const replace = page.getByRole('button', { name: 'Replace progress' })
    const keep = page.getByRole('button', { name: 'Keep current progress' })
    await expect(page.getByText('1 learner, last used')).toBeVisible()
    await replace.scrollIntoViewIfNeeded()
    for (const button of [replace, keep]) {
      const box = await button.boundingBox()
      expect(box).not.toBeNull()
      expect(box!.width).toBeGreaterThanOrEqual(44)
      expect(box!.height).toBeGreaterThanOrEqual(44)
    }
    await page.screenshot({ path: `/opt/cursor/artifacts/backup-confirm-${width}.png` })
    await keep.click()
    await expect(replace).toHaveCount(0)
    await expect(page.getByRole('heading', { name: 'Maya' })).toBeVisible()
  }

  await page.evaluate(() => {
    const record = JSON.parse(localStorage.getItem('lumen.v1') ?? '{}') as { learners: { name: string }[] }
    const learner = record.learners[0]
    if (!learner) throw new Error('missing learner')
    learner.name = 'Noah'
    localStorage.setItem('lumen.v1', JSON.stringify(record))
  })
  await page.reload()
  await page.getByRole('button', { name: 'Family' }).click()
  for (const digit of ['2', '5', '8', '0']) await press(page, digit)
  await expect(page.getByRole('heading', { name: 'Noah' })).toBeVisible()
  await page.locator('#backup-file').setInputFiles({
    name: 'lumen-backup.json',
    mimeType: 'application/json',
    buffer: Buffer.from(exported),
  })
  await page.getByRole('button', { name: 'Replace progress' }).click()
  await expect(page.getByRole('heading', { name: 'Maya' })).toBeVisible()
  await expect(page.locator('.fam-skills li', { hasText: 'Add five-digit numbers' })).toContainText('Mastered')
  const keys = await page.evaluate(() => ({
    live: localStorage.getItem('lumen.v1') ?? '',
    previous: localStorage.getItem('lumen.v2.backup') ?? '',
  }))
  expect(keys.live).toContain('Maya')
  expect(keys.live).toContain('pinHash')
  expect(keys.previous).toContain('Noah')
  expect(exported).not.toContain('pinHash')
})

test('a parent can choose a skill from another grade', async ({ page }) => {
  test.setTimeout(120_000)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  for (const digit of ['2', '5', '8', '0']) await press(page, digit)
  await expect(page.getByRole('heading', { name: 'Enter the same PIN again' })).toBeVisible()
  for (const digit of ['2', '5', '8', '0']) await press(page, digit)
  await page.getByRole('button', { name: 'I have written it down' }).click()
  await page.getByLabel('First name').fill('Maya')
  await page.getByRole('button', { name: 'Next' }).click()
  await page.getByRole('radio', { name: '3', exact: true }).click()
  await page.getByRole('button', { name: 'Next' }).click()
  await page.getByRole('button', { name: 'Next' }).click()
  await page.getByRole('radio', { name: '8', exact: true }).click()
  await page.getByRole('button', { name: 'Save and go home' }).click()
  await expect(page.getByRole('heading', { name: /Maya/ })).toBeVisible()
  await expect(page.locator('.path button')).toHaveCount(10)
  await expect(page.getByRole('button', { name: 'Choose a skill' })).toHaveCount(0)

  for (const [width, height] of [
    [360, 640],
    [390, 844],
    [1280, 800],
  ] as const) {
    await page.setViewportSize({ width, height })
    await page.getByRole('button', { name: 'Family' }).click()
    for (const digit of ['2', '5', '8', '0']) await press(page, digit)
    await page.getByRole('button', { name: 'Choose a skill' }).click()
    await expect(page.getByRole('heading', { name: 'Choose a skill' })).toBeVisible()
    const chips = page.getByRole('radio')
    await expect(chips).toHaveCount(9)
    for (let i = 0; i < 9; i += 1) {
      const box = await chips.nth(i).boundingBox()
      expect(box).not.toBeNull()
      expect(box!.width).toBeGreaterThanOrEqual(44)
      expect(box!.height).toBeGreaterThanOrEqual(44)
    }
    await fits(page)
    await page.evaluate(() => window.scrollTo(0, 0))
    await page.screenshot({ path: `/opt/cursor/artifacts/skill-pick-${width}.png` })
    await page.getByRole('radio', { name: '6', exact: true }).click()
    await page.getByRole('button', { name: /Long division by a two-digit number/ }).click()
    await expect(page.locator('[data-skill="g6.div.long2d"]')).toBeVisible()
    await page.getByRole('button', { name: 'Leave set and go home' }).click()
    await expect(page.locator('.path button')).toHaveCount(10)
    await expect(page.getByRole('button', { name: 'Choose a skill' })).toHaveCount(0)
    await expect(page.locator('[data-skill="g6.div.long2d"]')).toHaveCount(0)
  }

  await page.reload()
  await page.getByRole('button', { name: 'Family' }).click()
  for (const digit of ['2', '5', '8', '0']) await press(page, digit)
  await expect(page.getByText('Last chosen: Long division by a two-digit number')).toBeVisible()
  const stored = await page.evaluate(() => {
    const record = JSON.parse(localStorage.getItem('lumen.v1') ?? '{}') as {
      learners: { skillPick?: { skillId: string }; sessions: { skillIds: string[]; kind: string }[] }[]
    }
    return record.learners[0]
  })
  expect(stored?.skillPick?.skillId).toBe('g6.div.long2d')
  expect(stored?.sessions.some((session) => session.kind === 'skill' && session.skillIds.includes('g6.div.long2d'))).toBe(true)
})

test('a parent can run a diagnostic check', async ({ page }) => {
  test.setTimeout(120_000)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  for (const digit of ['2', '5', '8', '0']) await press(page, digit)
  await expect(page.getByRole('heading', { name: 'Enter the same PIN again' })).toBeVisible()
  for (const digit of ['2', '5', '8', '0']) await press(page, digit)
  await page.getByRole('button', { name: 'I have written it down' }).click()
  await page.getByLabel('First name').fill('Maya')
  await page.getByRole('button', { name: 'Next' }).click()
  await page.getByRole('radio', { name: '4', exact: true }).click()
  await page.getByRole('button', { name: 'Next' }).click()
  await page.getByRole('button', { name: 'Next' }).click()
  await page.getByRole('radio', { name: '8', exact: true }).click()
  await page.getByRole('button', { name: 'Save and go home' }).click()
  await expect(page.getByRole('heading', { name: /Maya/ })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Beginning check' })).toHaveCount(0)

  await page.getByRole('button', { name: 'Family' }).click()
  for (const digit of ['2', '5', '8', '0']) await press(page, digit)
  await page.getByRole('button', { name: 'Beginning check' }).click()
  await expect(page.getByText('1 of 22')).toBeVisible()
  await expect(page.getByText('Not yet.')).toHaveCount(0)

  for (const [width, height] of [
    [360, 640],
    [390, 844],
    [1280, 800],
  ] as const) {
    await page.setViewportSize({ width, height })
    await fits(page)
    await page.screenshot({ path: `/opt/cursor/artifacts/check-${width}.png` })
  }

  await press(page, '1')
  await page.getByRole('button', { name: 'Check', exact: true }).click()
  await expect(page.getByText('2 of 22')).toBeVisible()
  await expect(page.getByText('Not yet.')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Work through it' })).toHaveCount(0)

  await page.reload()
  await page.getByRole('button', { name: 'Family' }).click()
  for (const digit of ['2', '5', '8', '0']) await press(page, digit)
  await page.getByRole('button', { name: 'Resume' }).click()
  await expect(page.getByText('2 of 22')).toBeVisible()
  await page.getByRole('button', { name: 'Leave set and go home' }).click()
  await expect(page.getByRole('heading', { name: /Maya/ })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Discard' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Family' }).click()
  for (const digit of ['2', '5', '8', '0']) await press(page, digit)
  await page.getByRole('button', { name: 'Discard' }).click()
  await expect(page.getByRole('button', { name: 'Resume' })).toHaveCount(0)

  await page.evaluate(() => {
    const record = JSON.parse(localStorage.getItem('lumen.v1') ?? '{}') as { learners: { checks: unknown[]; grade: string }[] }
    const learner = record.learners[0]
    if (!learner) throw new Error('missing learner')
    learner.checks.push({
      id: 'c_done',
      form: 'beginning',
      grade: '4',
      startedAt: '2026-11-29T16:00:00.000Z',
      endedAt: '2026-11-29T16:05:00.000Z',
      localDate: '2026-11-29',
      items: [
        { skillId: 'g3.add.4d', problem: '1000 + 2000', answer: '3000', correct: true },
        { skillId: 'g3.add.4d', problem: '1000 + 2001', answer: '3002', correct: false },
        { skillId: 'g3.sub.4d', problem: '5000 − 1000', answer: '4000', correct: true },
      ],
    })
    localStorage.setItem('lumen.v1', JSON.stringify(record))
  })
  await page.reload()
  await page.getByRole('button', { name: 'Family' }).click()
  for (const digit of ['2', '5', '8', '0']) await press(page, digit)
  await page.getByRole('button', { name: 'See the check' }).click()
  for (const [width, height] of [
    [360, 640],
    [390, 844],
    [1280, 800],
  ] as const) {
    await page.setViewportSize({ width, height })
    await expect(page.getByText('One problem can be a slip.')).toBeVisible()
    await expect(page.getByText('Looks solid')).toBeVisible()
    await expect(page.getByText('Check this one')).toBeVisible()
    await expect(page.getByText('1000 + 2001')).toBeVisible()
    await expect(page.getByText('Answer: 3002')).toBeVisible()
    await expect(page.getByText('Not done yet.').first()).toBeVisible()
    await fits(page)
    await page.evaluate(() => window.scrollTo(0, 0))
    await page.screenshot({ path: `/opt/cursor/artifacts/check-results-${width}.png` })
  }
})

test('leaving a check never opens Family without the PIN', async ({ page }) => {
  test.setTimeout(120_000)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  for (const digit of ['2', '5', '8', '0']) await press(page, digit)
  await expect(page.getByRole('heading', { name: 'Enter the same PIN again' })).toBeVisible()
  for (const digit of ['2', '5', '8', '0']) await press(page, digit)
  await page.getByRole('button', { name: 'I have written it down' }).click()
  await page.getByLabel('First name').fill('Maya')
  await page.getByRole('button', { name: 'Next' }).click()
  await page.getByRole('radio', { name: '4', exact: true }).click()
  await page.getByRole('button', { name: 'Next' }).click()
  await page.getByRole('button', { name: 'Next' }).click()
  await page.getByRole('radio', { name: '8', exact: true }).click()
  await page.getByRole('button', { name: 'Save and go home' }).click()
  await expect(page.getByRole('heading', { name: /Maya/ })).toBeVisible()

  async function lockedOut() {
    await expect(page.getByRole('button', { name: 'Discard' })).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Export progress' })).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Import progress' })).toHaveCount(0)
  }

  async function enterFamily() {
    await page.getByRole('button', { name: 'Family' }).click()
    await expect(page.getByRole('heading', { name: 'Enter the parent PIN' })).toBeVisible()
    await lockedOut()
    for (const digit of ['2', '5', '8', '0']) await press(page, digit)
    await expect(page.getByRole('heading', { name: 'Maya' })).toBeVisible()
  }

  for (const [width, height] of [
    [360, 640],
    [390, 844],
    [1280, 800],
  ] as const) {
    await page.setViewportSize({ width, height })
    await enterFamily()
    await page.getByRole('button', { name: 'Beginning check' }).click()
    await expect(page.getByText('1 of 22')).toBeVisible()
    await page.getByRole('button', { name: 'Leave set and go home' }).click()
    await expect(page.getByRole('heading', { name: /Maya/ })).toBeVisible()
    await lockedOut()

    await enterFamily()
    await page.evaluate(() => {
      const record = JSON.parse(localStorage.getItem('lumen.v1') ?? '{}') as {
        learners: { checks: { endedAt: string | null; items: unknown[] }[] }[]
      }
      const check = [...(record.learners[0]?.checks ?? [])].reverse().find((item) => item.endedAt === null)
      if (!check) throw new Error('missing check')
      check.items = Array.from({ length: 21 }, () => ({
        skillId: 'g3.add.4d',
        problem: '1 + 1',
        answer: '2',
        correct: true,
      }))
      localStorage.setItem('lumen.v1', JSON.stringify(record))
    })
    await page.reload()
    await enterFamily()
    await expect(page.getByText('A beginning check is not finished.')).toBeVisible()
    await page.getByRole('button', { name: 'Resume' }).click()
    await expect(page.getByText('22 of 22')).toBeVisible()
    await press(page, '1')
    await page.getByRole('button', { name: 'Check', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Done.' })).toBeVisible()
    await page.getByRole('button', { name: 'Home', exact: true }).click()
    await expect(page.getByRole('heading', { name: /Maya/ })).toBeVisible()
    await lockedOut()
    await page.getByRole('button', { name: 'Family' }).click()
    await expect(page.getByRole('heading', { name: 'Enter the parent PIN' })).toBeVisible()
    await lockedOut()
    await page.getByRole('button', { name: 'Back to Student' }).click()
  }

  await enterFamily()
  await page.getByRole('button', { name: 'Ending check' }).click()
  await expect(page.getByText('1 of 20')).toBeVisible()
  await page.getByRole('button', { name: 'Leave set and go home' }).click()
  await expect(page.getByRole('heading', { name: /Maya/ })).toBeVisible()
  await lockedOut()
  await enterFamily()
  await expect(page.getByText('An ending check is not finished.')).toBeVisible()
  await page.getByRole('button', { name: 'Discard' }).click()
  await expect(page.getByText('An ending check is not finished.')).toHaveCount(0)
})
