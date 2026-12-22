import { test, expect, type Page } from '@playwright/test'

// Read the actual rendered frame, not UI labels or animation state.
function luminance(page: Page, x = 580, y = 250, w = 280, h = 405) {
  return page.evaluate(
    ([x, y, w, h]) =>
      new Promise<number>((resolve) =>
        requestAnimationFrame(() => {
          const canvas = document.querySelector('canvas')!
          const context = document.createElement('canvas').getContext('2d')!
          context.drawImage(canvas, x, y, w, h, 0, 0, 64, 64)
          const pixels = context.getImageData(0, 0, 64, 64).data
          let sum = 0
          for (let i = 0; i < pixels.length; i += 4) sum += (pixels[i] + pixels[i + 1] + pixels[i + 2]) / 3
          resolve(sum / 4096)
        }),
      ),
    [x, y, w, h],
  )
}
const errors: string[] = []
test.beforeEach(async ({ page }) => {
  errors.length = 0
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.goto('/')
  await expect(page.getByRole('button', { name: 'Turn off lights' })).toBeVisible()
})
test.afterEach(() => expect(errors).toEqual([]))

test('the tree and square dim and the ceremony restores them', async ({ page }) => {
  const bright = await luminance(page)
  expect(bright).toBeGreaterThan(50)
  await page.getByRole('button', { name: 'Turn off lights' }).click()
  await expect.poll(() => luminance(page)).toBeLessThan(bright * 0.68)
  await page.getByRole('button', { name: 'Light up Christmas' }).click()
  await expect.poll(() => luminance(page), { timeout: 15000 }).toBeGreaterThan(bright * 0.93)
})

test('star, presents and snowman respond to picking; orbit, zoom and reset work', async ({ page }) => {
  const canvas = page.locator('canvas')
  for (const [x, y] of [
    [720, 169],
    [720, 718],
    [375, 706],
  ]) {
    await page.mouse.move(x, y)
    await expect(canvas).toHaveCSS('cursor', 'pointer')
    await page.mouse.click(x, y)
  }
  await page.mouse.move(580, 380)
  await page.mouse.down()
  await page.mouse.move(990, 410, { steps: 10 })
  await page.mouse.up()
  await page.mouse.wheel(0, -420)
  await page.getByRole('button', { name: 'Reset view' }).click()
  await page.mouse.move(720, 169)
  await expect(canvas).toHaveCSS('cursor', 'pointer')
})

test('Berlin loads its bundled building mesh on demand', async ({ page }) => {
  const unexpected: string[] = []
  await page.route('**/*', (route) => {
    if (new URL(route.request().url()).origin === new URL(page.url()).origin) return route.continue()
    unexpected.push(route.request().url())
    return route.abort()
  })
  const loaded = page.waitForResponse((response) => response.url().endsWith('/models/pariser-platz.glb'))
  await page.getByRole('button', { name: 'Berlin', exact: true }).click()
  const response = await loaded
  expect(response.ok()).toBe(true)
  expect((await response.body()).subarray(0, 4).toString()).toBe('glTF')
  await expect(page.locator('.location')).toHaveText('Pariser Platz')
  expect(await luminance(page, 5, 335, 220, 245)).toBeGreaterThan(45)
  expect(unexpected).toEqual([])
})

test('switch city, weather and decorations on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  for (const [city, landmark] of [
    ['London', 'Trafalgar Square'],
    ['Berlin', 'Pariser Platz'],
    ['New York', 'Rockefeller Center'],
  ]) {
    await button(city).click()
    await expect(page.locator('.location')).toHaveText(landmark)
    await expect(button(city)).toHaveAttribute('aria-pressed', 'true')
    expect(await luminance(page, 85, 320, 220, 268)).toBeGreaterThan(45)
  }
  for (const [control, choices] of [
    ['Snow', ['Snowstorm', 'No snow', 'Gentle snow']],
    ['Decorate', ['Frost', 'Festive', 'Classic']],
  ] as const) {
    for (const choice of choices) {
      await button(control).click()
      await button(choice).click()
      await button(control).click()
      await expect(button(choice)).toHaveAttribute('aria-pressed', 'true')
      await page.keyboard.press('Escape')
    }
  }
})
