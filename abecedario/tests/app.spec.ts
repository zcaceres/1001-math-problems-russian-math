import { expect, test, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { getCollection, primaryExampleWord } from '../src/explore/nouns'

async function openMenu(page: Page) {
  await page.getByRole('button', { name: 'Menú de actividades' }).click()
  await expect(page.getByRole('dialog', { name: 'El abecedario de Penélope', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Menú de actividades' })).toHaveAttribute('aria-expanded', 'true')
  await expect(page.getByRole('button', { name: 'Cerrar menú' })).toBeFocused()
}

async function selectMenuOption(page: Page, name: string) {
  await openMenu(page)
  await page.getByRole('button', { name, exact: true }).click()
  await expect(page.getByRole('dialog', { name: 'El abecedario de Penélope', exact: true })).not.toBeVisible()
  await expect(page.getByRole('button', { name: 'Menú de actividades' })).toHaveAttribute('aria-expanded', 'false')
}

async function unlockFamilies(page: Page) {
  await selectMenuOption(page, 'Para familias')
  const button = page.getByRole('button', { name: 'Mantén presionado para entrar' })
  await button.focus()
  await page.keyboard.down('Space')
  await expect(page.getByRole('heading', { name: 'Crecer a su ritmo.' })).toBeVisible()
  await page.keyboard.up('Space')
}

async function enterApp(page: Page) {
  await page.getByRole('button', { name: 'Entrar al abecedario' }).click()
  await expect(page.locator('.title-screen')).toHaveCount(0)
}

test.beforeEach(async ({ page }) => {
  // Observe real media playback; do not mock audio or bypass autoplay policies.
  await page.addInitScript(() => {
    const NativeAudio = window.Audio
    window.Audio = class extends NativeAudio {
      constructor(source?: string) {
        super(source)
        this.addEventListener('playing', () => sessionStorage.setItem('last-audio', this.currentSrc))
      }

      override pause() {
        if (!this.ended) sessionStorage.setItem('last-stopped-audio', this.currentSrc)
        super.pause()
      }
    }
  })
  await page.goto('/')
  await enterApp(page)
})

test('opens with only the core interaction, navigation and a collapsed menu', async ({ page }) => {
  await expect(page).toHaveTitle('El abecedario de Penélope')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Explorar los sonidos')
  await expect(page.getByRole('button')).toHaveCount(5)
  await expect(page.getByRole('button', { name: 'Para familias' })).not.toBeVisible()
  await expect(page.getByRole('button', { name: 'Escuchar y encontrar', exact: true })).not.toBeVisible()
  await expect(page.getByRole('img', { name: 'Letra 1 de 5' })).toBeVisible()
  await expect(page.getByRole('img', { name: 'Palabra 1 de 10' })).toBeVisible()
  await expect(page.locator('header, footer')).toHaveCount(0)
  await expect(page.getByRole('img', { name: 'abeja', exact: true })).toBeVisible()
  await expect.poll(() => page.locator('img').evaluateAll((images: HTMLImageElement[]) => images.every((image) => image.complete && image.naturalWidth > 0))).toBe(true)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  await expect.poll(() => page.evaluate(() => sessionStorage.getItem('last-audio'))).toContain('/audio/a.mp3')
})

test('plays separate human letter and word recordings on deliberate taps', async ({ page }) => {
  await page.getByRole('button', { name: 'Escuchar la letra a', exact: true }).click()
  await expect.poll(() => page.evaluate(() => sessionStorage.getItem('last-audio'))).toContain('/audio/a.mp3')
  await page.getByRole('button', { name: 'Escuchar la palabra abeja' }).click()
  await expect.poll(() => page.evaluate(() => sessionStorage.getItem('last-audio'))).toContain('/audio/abeja.mp3')
  await expect(page.getByRole('status')).not.toContainText('No pudimos')
})

test('navigates both ways across Example Words and changes the letter collection', async ({ page }) => {
  await expect(page.getByRole('img', { name: 'Palabra 1 de 10' })).toBeVisible()
  await page.getByRole('button', { name: 'Página siguiente' }).click()
  await expect(page.getByRole('button', { name: 'Escuchar la letra a', exact: true })).toBeVisible()
  await expect(page.getByRole('img', { name: 'avión', exact: true })).toBeVisible()
  await expect(page.getByRole('img', { name: 'Palabra 2 de 10' })).toBeVisible()
  await page.getByRole('button', { name: 'Página anterior' }).click()
  await expect(page.getByRole('img', { name: 'abeja', exact: true })).toBeVisible()
  await expect(page.getByRole('img', { name: 'Palabra 1 de 10' })).toBeVisible()
  await page.getByRole('button', { name: 'Página anterior' }).click()
  await expect(page.getByRole('img', { name: 'ukelele', exact: true })).toBeVisible()
  await expect(page.getByRole('img', { name: 'Letra 5 de 5' })).toBeVisible()
  await expect(page.getByRole('img', { name: 'Palabra 6 de 6' })).toBeVisible()
  await page.evaluate(() => sessionStorage.removeItem('last-audio'))
  await selectMenuOption(page, 'Primeras consonantes')
  await expect(page.getByRole('img', { name: 'Letra 1 de 4' })).toBeVisible()
  await expect(page.getByRole('img', { name: 'Palabra 1 de 10' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Escuchar la letra m', exact: true })).toBeVisible()
  await expect.poll(() => page.evaluate(() => sessionStorage.getItem('last-audio'))).toContain('/audio/m.mp3')
  await page.evaluate(() => sessionStorage.removeItem('last-audio'))
  await selectMenuOption(page, 'Explorar s, sol')
  await expect(page.getByRole('img', { name: 'sol', exact: true })).toBeVisible()
  await expect(page.getByRole('img', { name: 'Palabra 1 de 10' })).toBeVisible()
  await expect.poll(() => page.evaluate(() => sessionStorage.getItem('last-audio'))).toContain('/audio/s.mp3')
  await page.evaluate(() => sessionStorage.removeItem('last-audio'))
  await selectMenuOption(page, 'Las vocales')
  await expect(page.getByRole('button', { name: 'Escuchar la letra a', exact: true })).toBeVisible()
  await expect.poll(() => page.evaluate(() => sessionStorage.getItem('last-audio'))).toContain('/audio/a.mp3')
  await selectMenuOption(page, 'Escuchar y encontrar')
  await page.evaluate(() => sessionStorage.removeItem('last-audio'))
  await selectMenuOption(page, 'Explorar')
  await expect.poll(() => page.evaluate(() => sessionStorage.getItem('last-audio'))).toContain('/audio/a.mp3')
})

test('mute stops audio and an explicit listen action restores it', async ({ page }) => {
  await selectMenuOption(page, 'Silenciar sonido')
  await page.evaluate(() => sessionStorage.removeItem('last-audio'))
  await openMenu(page)
  await expect(page.getByRole('button', { name: 'Activar sonido' })).toBeVisible()
  await page.getByRole('button', { name: 'Cerrar menú' }).click()
  await page.getByRole('button', { name: 'Página siguiente' }).click()
  await expect(page.getByRole('img', { name: 'avión', exact: true })).toBeVisible()
  expect(await page.evaluate(() => sessionStorage.getItem('last-audio'))).toBeNull()
  await page.getByRole('button', { name: 'Escuchar la palabra avión' }).click()
  await expect.poll(() => page.evaluate(() => sessionStorage.getItem('last-audio'))).toContain('/audio/avion.mp3')
  await openMenu(page)
  await expect(page.getByRole('button', { name: 'Silenciar sonido' })).toBeVisible()
})

test('listening activity autoplays, allows immediate taps, gentle retry, post-match word replay, and advances without scores or timers', async ({ page }) => {
  await expect.poll(() => page.evaluate(() => sessionStorage.getItem('last-audio'))).toContain('/audio/a.mp3')
  await page.evaluate(() => sessionStorage.removeItem('last-audio'))
  await selectMenuOption(page, 'Escuchar y encontrar')
  await expect(page.locator('.choice-card')).toHaveCount(2)
  await expect(page.locator('.choice-card').first()).toHaveAttribute('aria-disabled', 'false')
  await expect(page.locator('.choice-card').nth(1)).toHaveAttribute('aria-disabled', 'false')
  await expect.poll(() => page.evaluate(() => sessionStorage.getItem('last-audio'))).toMatch(/\/audio\/[aeiou]\.mp3$/)
  const target = await page.evaluate(() => sessionStorage.getItem('last-audio')!.match(/\/([aeiou])\.mp3$/)![1])
  const wrong = page.locator('.choice-card').filter({ hasNotText: target })
  await wrong.click()
  await expect(page.locator('.listen-content [aria-live]')).toHaveText('Escuchemos una vez más. Tú puedes.')
  await page.evaluate(() => sessionStorage.removeItem('last-audio'))
  await page.getByRole('button', { name: `Elegir ${target}`, exact: true }).click()
  await expect(page.locator('.found-check')).toBeVisible()
  await expect(page.locator('.listen-content [aria-live]')).toHaveText('¡La encontraste!')
  const targetWord = primaryExampleWord(getCollection('vowels').cards.find((item) => item.symbol === target)!).wordClip
  await expect.poll(() => page.evaluate(() => sessionStorage.getItem('last-audio'))).toContain(`/audio/${targetWord}.mp3`)
  // Post-match: tapping matched card replays its word (D34); distractor is settled/disabled
  await expect(wrong).toHaveAttribute('aria-disabled', 'true')
  await page.evaluate(() => sessionStorage.removeItem('last-audio'))
  await page.getByRole('button', { name: `Elegir ${target}`, exact: true }).click()
  await expect.poll(() => page.evaluate(() => sessionStorage.getItem('last-audio'))).toContain(`/audio/${targetWord}.mp3`)
  // Advancing starts a non-repeating round and autoplays its phoneme immediately (D14, D33)
  await page.evaluate(() => sessionStorage.removeItem('last-audio'))
  await page.getByRole('button', { name: 'Otro sonido' }).click()
  await expect(page.locator('.found-check')).toHaveCount(0)
  await expect(page.locator('.listen-content [aria-live]')).toHaveText('Toca la letra que escuchaste.')
  await expect.poll(() => page.evaluate(() => sessionStorage.getItem('last-audio'))).toMatch(/\/audio\/[aeiou]\.mp3$/)
  expect(await page.evaluate(() => sessionStorage.getItem('last-audio'))).not.toContain(`/audio/${target}.mp3`)
  // Direct menu card jump while in listen exits into explore on that card with autoplay (D37)
  await page.evaluate(() => sessionStorage.removeItem('last-audio'))
  await selectMenuOption(page, 'Explorar e, elefante')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Explorar los sonidos')
  await expect(page.locator('.hero-letter')).toHaveText('e')
  await expect.poll(() => page.evaluate(() => sessionStorage.getItem('last-audio'))).toContain('/audio/e.mp3')
})

test('family controls require a hold and preserve case preferences', async ({ page }) => {
  await selectMenuOption(page, 'Para familias')
  await page.getByRole('button', { name: 'Mantén presionado para entrar' }).click()
  await expect(page.getByText('Así vemos las letras')).not.toBeVisible()
  await page.getByRole('button', { name: 'Cerrar espacio para familias' }).click()
  await unlockFamilies(page)
  await expect(page.getByText('Grabaciones de voz', { exact: true })).toBeVisible()
  await expect(page.locator('.audio-note')).toContainText('sonidos aislados (fonemas)')
  await page.getByRole('button', { name: /ABC Mayúsculas/ }).click()
  await page.getByRole('button', { name: 'Volver a descubrir' }).click()
  await expect(page.locator('.hero-letter')).toHaveText('A')
  await expect(page.getByRole('button', { name: 'Menú de actividades' })).toBeFocused()
  expect(await page.evaluate(() => localStorage.getItem('abecedario-letter-case'))).toBe('upper')
  expect(await page.evaluate(() => localStorage.getItem('semilla-letter-case'))).toBeNull()
  await page.reload()
  await enterApp(page)
  await expect(page.locator('.hero-letter')).toHaveText('A')
  await expect.poll(() => page.evaluate(() => sessionStorage.getItem('last-audio'))).toContain('/audio/a.mp3')
  await selectMenuOption(page, 'Para familias')
  await expect(page.getByRole('heading', { name: 'Un espacio para familias.' })).toBeVisible()
  await page.evaluate(() => sessionStorage.removeItem('last-audio'))
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).not.toBeVisible()
  await expect(page.getByRole('button', { name: 'Menú de actividades' })).toBeFocused()
  // Closing Para familias never triggers autoplay (FS-6, D35)
  expect(await page.evaluate(() => sessionStorage.getItem('last-audio'))).toBeNull()
})

test('shows a retryable message when audio cannot load', async ({ page }) => {
  await page.route('**/audio/a.mp3', (route) => route.abort())
  await page.getByRole('button', { name: 'Escuchar la letra a', exact: true }).click()
  await expect(page.getByRole('status')).toContainText('No pudimos reproducir')
  await page.unroute('**/audio/a.mp3')
  await page.getByRole('button', { name: 'Escuchar la letra a', exact: true }).click()
  await expect.poll(() => page.evaluate(() => sessionStorage.getItem('last-audio'))).toContain('/audio/a.mp3')
  await expect(page.getByRole('status')).not.toContainText('No pudimos')

  // Navigating to another page also clears an audio error banner (EX-11, D24)
  await page.route('**/audio/a.mp3', (route) => route.abort())
  await page.getByRole('button', { name: 'Escuchar la letra a', exact: true }).click()
  await expect(page.getByRole('status')).toContainText('No pudimos reproducir')
  await page.unroute('**/audio/a.mp3')
  await page.getByRole('button', { name: 'Página siguiente' }).click()
  await expect(page.locator('.hero-letter')).toHaveText('a')
  await expect(page.getByRole('img', { name: 'avión', exact: true })).toBeVisible()
  await expect.poll(() => page.evaluate(() => sessionStorage.getItem('last-audio'))).toContain('/audio/a.mp3')
  await expect(page.getByRole('status')).not.toContainText('No pudimos')
})

test('all 93 human-recorded clips and 84 Example Word illustrations load and play without runtime errors', async ({ page }) => {
  test.setTimeout(90000)
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  for (const collectionId of ['vowels', 'consonants'] as const) {
    const collection = getCollection(collectionId)
    await selectMenuOption(page, collection.label)
    for (const card of collection.cards) {
      for (const [wordIndex, example] of card.examples.entries()) {
        await expect(page.locator('.hero-letter')).toHaveText(card.symbol)
        await expect(page.getByRole('img', { name: example.word, exact: true })).toBeVisible()
        await expect.poll(() => page.locator('.hero-illustration').evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth > 0)).toBe(true)
        if (wordIndex === 0) {
          await page.evaluate(() => sessionStorage.removeItem('last-audio'))
          await page.getByRole('button', { name: `Escuchar la letra ${card.symbol}`, exact: true }).click()
          await expect.poll(() => page.evaluate(() => sessionStorage.getItem('last-audio'))).toContain(`/audio/${card.phonemeClip}.mp3`)
        }
        await page.evaluate(() => sessionStorage.removeItem('last-audio'))
        await page.getByRole('button', { name: `Escuchar la palabra ${example.word}`, exact: true }).click()
        await expect.poll(() => page.evaluate(() => sessionStorage.getItem('last-audio'))).toContain(`/audio/${example.wordClip}.mp3`)
        await page.getByRole('button', { name: 'Página siguiente' }).click()
      }
    }
  }
  expect(errors).toEqual([])
})

test('remains usable when preference storage is unavailable', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { get() { throw new Error('Storage is blocked') } })
  })
  await page.reload()
  await enterApp(page)
  await expect(page.locator('.hero-letter')).toHaveText('a')
  await unlockFamilies(page)
  await page.getByRole('button', { name: /ABC Mayúsculas/ }).click()
  await page.getByRole('button', { name: 'Volver a descubrir' }).click()
  await expect(page.locator('.hero-letter')).toHaveText('A')
})

test('exploration, listening, popover and family settings pass automated accessibility checks', async ({ page }) => {
  test.setTimeout(60000)
  const check = async () => {
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
    expect(results.violations.map((violation) => ({
      id: violation.id,
      nodes: violation.nodes.map((node) => ({ target: node.target, failure: node.failureSummary })),
    }))).toEqual([])
  }
  for (const collectionId of ['vowels', 'consonants'] as const) {
    const collection = getCollection(collectionId)
    await selectMenuOption(page, collection.label)
    for (const card of collection.cards) {
      await selectMenuOption(page, `Explorar ${card.symbol}, ${primaryExampleWord(card).word}`)
      await check()
    }
  }
  await openMenu(page)
  await check()
  await page.getByRole('button', { name: 'Escuchar y encontrar', exact: true }).click()
  await page.getByRole('button', { name: 'Escuchar la letra que buscamos' }).click()
  await check()
  await unlockFamilies(page)
  await check()
})

test('both activities fit the viewport without scrolling in either orientation', async ({ page }) => {
  for (const [width, height] of [[1024, 768], [768, 1024], [320, 568], [844, 390]]) {
    await page.setViewportSize({ width, height })
    for (const mode of ['Explorar', 'Escuchar y encontrar']) {
      await selectMenuOption(page, mode)
      if (mode === 'Explorar') {
        await expect(page.locator('.word-position')).toBeVisible()
        await expect(page.locator('.letter-position')).toBeVisible()
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
      expect(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight)).toBe(true)
      for (const button of await page.getByRole('button').all()) {
        const box = await button.boundingBox()
        expect(box).not.toBeNull()
        expect(box!.x).toBeGreaterThanOrEqual(0)
        expect(box!.y).toBeGreaterThanOrEqual(0)
        expect(box!.x + box!.width).toBeLessThanOrEqual(width + 1)
        expect(box!.y + box!.height).toBeLessThanOrEqual(height + 1)
        expect(box!.width).toBeGreaterThanOrEqual(44)
        expect(box!.height).toBeGreaterThanOrEqual(44)
      }
    }
  }
})

test('popover dismisses by outside tap, Escape and close, preserving the current letter and word', async ({ page, browserName }) => {
  await page.getByRole('button', { name: 'Página siguiente' }).click()
  await openMenu(page)
  await page.mouse.click(4, 100)
  await expect(page.getByRole('dialog', { name: 'El abecedario de Penélope', exact: true })).not.toBeVisible()
  await openMenu(page)
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: 'Menú de actividades' })).toBeFocused()
  await expect(page.getByRole('button', { name: 'Menú de actividades' })).toHaveAttribute('aria-expanded', 'false')
  // WebKit follows Safari's default: Option-Tab includes non-text controls.
  await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab')
  await expect(page.getByRole('button', { name: 'Escuchar la letra a', exact: true })).toBeFocused()
  await openMenu(page)
  await page.getByRole('button', { name: 'Cerrar menú' }).click()
  await expect(page.getByRole('button', { name: 'Menú de actividades' })).toBeFocused()
  await expect(page.locator('.hero-letter')).toHaveText('a')
  await expect(page.getByRole('img', { name: 'avión', exact: true })).toBeVisible()
})

test('touch users can play audio and select an activity from the popover', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'Touch interaction is exercised by the iPad and phone projects.')
  await page.getByRole('button', { name: 'Escuchar la letra a', exact: true }).tap()
  await expect.poll(() => page.evaluate(() => sessionStorage.getItem('last-audio'))).toContain('/audio/a.mp3')
  await page.getByRole('button', { name: 'Menú de actividades' }).tap()
  await page.getByRole('button', { name: 'Escuchar y encontrar', exact: true }).tap()
  await expect(page.locator('.choice-card')).toHaveCount(2)
  await expect(page.getByRole('dialog', { name: 'El abecedario de Penélope', exact: true })).not.toBeVisible()
})

test('the full Spanish app name fits the menu on narrow screens', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await openMenu(page)
  await expect(page.getByRole('heading', { name: 'El abecedario de Penélope', exact: true })).toBeVisible()
  const menu = page.getByRole('dialog', { name: 'El abecedario de Penélope', exact: true })
  expect(await menu.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true)
  const title = await page.locator('#menu-title').boundingBox()
  const close = await page.getByRole('button', { name: 'Cerrar menú' }).boundingBox()
  expect(title!.x + title!.width).toBeLessThanOrEqual(close!.x)
  expect(close!.width).toBeGreaterThanOrEqual(44)
})

test('horizontal swipes wrap around cards without triggering the card underneath', async ({ page }) => {
  const drag = async (dx: number, dy: number) => {
    const box = await page.locator('.picture-panel').boundingBox()
    expect(box).not.toBeNull()
    const startX = box!.x + box!.width / 2
    const startY = box!.y + box!.height / 2
    await page.mouse.move(startX, startY)
    await page.mouse.down()
    await page.mouse.move(startX + dx, startY + dy, { steps: 6 })
    await page.mouse.up()
  }

  // Swipe left on picture panel: advances a 1/10 (abeja) -> a 2/10 (avión) and plays a.mp3 (never abeja.mp3)
  await page.evaluate(() => sessionStorage.removeItem('last-audio'))
  await drag(-100, 8)
  await expect(page.locator('.hero-letter')).toHaveText('a')
  await expect(page.getByRole('img', { name: 'avión', exact: true })).toBeVisible()
  await expect(page.getByRole('img', { name: 'Palabra 2 de 10' })).toBeVisible()
  await expect.poll(() => page.evaluate(() => sessionStorage.getItem('last-audio'))).toContain('/audio/a.mp3')

  // Swipe right returns a 2/10 -> a 1/10 (abeja) and plays a.mp3 (never avion.mp3)
  await page.evaluate(() => sessionStorage.removeItem('last-audio'))
  await drag(100, -8)
  await expect(page.locator('.hero-letter')).toHaveText('a')
  await expect(page.getByRole('img', { name: 'abeja', exact: true })).toBeVisible()
  await expect(page.getByRole('img', { name: 'Palabra 1 de 10' })).toBeVisible()
  await expect.poll(() => page.evaluate(() => sessionStorage.getItem('last-audio'))).toContain('/audio/a.mp3')

  // Swipe right from first card word 1 wraps a 1/10 -> u 6/6 (ukelele) (EX-14, D20, D45)
  await page.evaluate(() => sessionStorage.removeItem('last-audio'))
  await drag(100, 0)
  await expect(page.locator('.hero-letter')).toHaveText('u')
  await expect(page.getByRole('img', { name: 'ukelele', exact: true })).toBeVisible()
  await expect(page.getByRole('img', { name: 'Letra 5 de 5' })).toBeVisible()
  await expect(page.getByRole('img', { name: 'Palabra 6 de 6' })).toBeVisible()
  await expect.poll(() => page.evaluate(() => sessionStorage.getItem('last-audio'))).toContain('/audio/u.mp3')

  // Short jitter and mostly-vertical drags stay on u 6/6
  await drag(-20, 4)
  await expect(page.locator('.hero-letter')).toHaveText('u')
  await expect(page.getByRole('img', { name: 'ukelele', exact: true })).toBeVisible()
  await drag(-50, 110)
  await expect(page.locator('.hero-letter')).toHaveText('u')
  await expect(page.getByRole('img', { name: 'ukelele', exact: true })).toBeVisible()
})

test('opening the menu immediately stops active audio (EX-10, D12, I1)', async ({ page }) => {
  await expect.poll(() => page.evaluate(() => sessionStorage.getItem('last-audio'))).toContain('/audio/a.mp3')
  await page.evaluate(() => {
    sessionStorage.removeItem('last-audio')
    sessionStorage.removeItem('last-stopped-audio')
  })
  await page.getByRole('button', { name: 'Escuchar la palabra abeja' }).click()
  await expect.poll(() => page.evaluate(() => sessionStorage.getItem('last-audio'))).toContain('/audio/abeja.mp3')
  await openMenu(page)
  await expect.poll(() => page.evaluate(() => sessionStorage.getItem('last-stopped-audio'))).toContain('/audio/abeja.mp3')
  await expect(page.locator('.hero-illustration.is-speaking')).toHaveCount(0)
})

test('hiding the page cancels an in-progress 2-second Family Gate hold (D40, FS-2, I5)', async ({ page }) => {
  await selectMenuOption(page, 'Para familias')
  const button = page.getByRole('button', { name: 'Mantén presionado para entrar' })
  await button.focus()
  await page.keyboard.down('Space')
  await expect(page.locator('.hold-button.is-holding')).toBeVisible()
  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'hidden' })
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await expect(page.locator('.hold-button.is-holding')).toHaveCount(0)
  await page.waitForTimeout(2100)
  await expect(page.getByRole('heading', { name: 'Un espacio para familias.' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Crecer a su ritmo.' })).toHaveCount(0)
  await page.keyboard.up('Space')
})
