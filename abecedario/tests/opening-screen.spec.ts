import { expect, test, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

test.use({ reducedMotion: 'no-preference' })

async function installAudioObserver(page: Page) {
  await page.addInitScript(() => {
    const NativeAudio = window.Audio
    window.Audio = class extends NativeAudio {
      constructor(source?: string) {
        super(source)
        this.addEventListener('playing', () => sessionStorage.setItem('last-audio', this.currentSrc))
      }
    }
  })
}

async function openWithPausedClock(page: Page) {
  await page.clock.install({ time: new Date('2026-01-01T00:00:00Z') })
  await page.clock.pauseAt(new Date('2026-01-01T00:00:01Z'))
  await page.goto('/')
}

test('stays on the opening screen until an explicit gesture, keeping audio silent beforehand', async ({ page }) => {
  const audioRequests: string[] = []
  page.on('request', (request) => {
    if (new URL(request.url()).pathname.endsWith('.mp3')) audioRequests.push(request.url())
  })
  await openWithPausedClock(page)
  await expect(page.getByRole('heading', { name: 'El abecedario de Penélope', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Entrar al abecedario' })).toBeVisible()
  await expect(page.locator('.app-shell')).toHaveAttribute('inert', '')
  await expect(page.locator('.title-letter')).toHaveCount(8)
  expect(await page.locator('.title-letter').first().evaluate((letter) => getComputedStyle(letter).animationName)).toBe('title-letter-arrive')

  await page.clock.runFor(6000)
  await expect(page.locator('.title-screen')).toHaveCount(1)
  await expect(page.locator('.app-shell')).toHaveAttribute('inert', '')
  const viewportWidth = await page.evaluate(() => innerWidth)
  const cta = await page.locator('.title-skip > span').boundingBox()
  expect(Math.abs(cta!.x + cta!.width / 2 - viewportWidth / 2)).toBeLessThanOrEqual(2)
  expect(audioRequests).toEqual([])
})

test('tapping the opening screen enters Explorar immediately and autoplays the first phoneme', async ({ page, isMobile }) => {
  await installAudioObserver(page)
  await page.goto('/')
  const enter = page.getByRole('button', { name: 'Entrar al abecedario' })
  if (isMobile) await enter.tap()
  else await enter.click()
  await expect(page.locator('.title-screen')).toHaveCount(0)
  await expect(page.locator('.app-shell')).not.toHaveAttribute('inert', '')
  await expect(page.locator('.hero-letter')).toHaveText('a')
  await expect.poll(() => page.evaluate(() => sessionStorage.getItem('last-audio'))).toContain('/audio/a.mp3')
})

test('keyboard entry moves focus into exploration, autoplays card 1, and does not replay in menus', async ({ page, browserName }) => {
  await installAudioObserver(page)
  await page.goto('/')
  await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab')
  await expect(page.getByRole('button', { name: 'Entrar al abecedario' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator('.title-screen')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Escuchar la letra a', exact: true })).toBeFocused()
  await expect.poll(() => page.evaluate(() => sessionStorage.getItem('last-audio'))).toContain('/audio/a.mp3')
  await page.getByRole('button', { name: 'Menú de actividades' }).click()
  await page.getByRole('button', { name: 'Escuchar y encontrar', exact: true }).click()
  await page.getByRole('button', { name: 'Menú de actividades' }).click()
  await page.getByRole('button', { name: 'Explorar', exact: true }).click()
  await expect(page.locator('.title-screen')).toHaveCount(0)
  await page.reload()
  await expect(page.locator('.title-screen')).toHaveCount(1)
})

test('reduced motion shows the complete static title and still waits for explicit entry', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openWithPausedClock(page)
  expect(await page.locator('.title-letter').first().evaluate((letter) => ({
    animation: getComputedStyle(letter).animationName,
    opacity: getComputedStyle(letter).opacity,
  }))).toEqual({ animation: 'none', opacity: '1' })
  await page.clock.runFor(5000)
  await expect(page.locator('.title-screen')).toHaveCount(1)
  await page.getByRole('button', { name: 'Entrar al abecedario' }).click()
  await expect(page.locator('.title-screen')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Escuchar la letra a', exact: true })).toBeVisible()
})

test('the opening remains enterable when fonts fail and animations are disabled', async ({ page }) => {
  await page.route('**/*.woff2', (route) => route.abort())
  await page.goto('/')
  await page.addStyleTag({ content: '* { animation: none !important; }' })
  await page.getByRole('button', { name: 'Entrar al abecedario' }).click()
  await expect(page.locator('.title-screen')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Escuchar la letra a', exact: true })).toBeVisible()
})

test('the opening fits phones and both tablet orientations and remains accessible', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await expect(page.locator('.title-screen')).toHaveCount(1)
  for (const [width, height] of [[320, 568], [844, 390], [768, 1024], [1024, 768]]) {
    await page.setViewportSize({ width, height })
    const title = await page.locator('.title-composition').boundingBox()
    const cta = await page.locator('.title-skip > span').boundingBox()
    expect(title!.x).toBeGreaterThanOrEqual(0)
    expect(title!.y).toBeGreaterThanOrEqual(0)
    expect(title!.x + title!.width).toBeLessThanOrEqual(width)
    expect(title!.y + title!.height).toBeLessThanOrEqual(height)
    expect(cta!.y + cta!.height).toBeLessThanOrEqual(height)
    expect(cta!.height).toBeGreaterThanOrEqual(44)
    expect(Math.abs(cta!.x + cta!.width / 2 - width / 2)).toBeLessThanOrEqual(2)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.documentElement.scrollHeight <= innerHeight)).toBe(true)
  }
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
  expect(results.violations.map((violation) => ({ id: violation.id, targets: violation.nodes.map((node) => node.target) }))).toEqual([])
  await expect(page.locator('.title-screen')).toHaveCount(1)
})
