import { expect, test } from '@playwright/test'

const widths = [360, 390, 1280] as const

for (const width of widths) {
  test(`home loads without horizontal overflow at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    await page.goto('/')
    await expect(page.getByRole('heading', { name: 'Lumen' })).toBeVisible()
    await expect(page.getByText('Column arithmetic for one family.')).toBeVisible()
    const overflow = await page.evaluate(() => {
      const root = document.documentElement
      return root.scrollWidth - root.clientWidth
    })
    expect(overflow).toBeLessThanOrEqual(0)
    await page.screenshot({
      path: `artifacts/playwright/home-${width}.png`,
      fullPage: true,
    })
  })
}
