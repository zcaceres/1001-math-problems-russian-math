import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { PositionIndicators, WordPositionDots } from './PositionIndicators.tsx'

describe('PositionIndicators & WordPositionDots (EX-13, D43, D48)', () => {
  it('renders only letter dots when a Sound Card has a single Example Word or showWordDots is false', () => {
    const html = renderToStaticMarkup(
      <PositionIndicators
        cardIds={['a', 'e', 'i', 'o', 'u']}
        activeCardIndex={0}
        cardPosition={{ current: 1, total: 5 }}
        wordKeys={['abeja']}
        activeWordIndex={0}
        wordPosition={{ current: 1, total: 1 }}
      />,
    )

    expect(html).toContain('role="img"')
    expect(html).toContain('aria-label="Letra 1 de 5"')
    expect(html).not.toContain('word-position')
    expect(html).not.toContain('<button')

    const letterOnlyHtml = renderToStaticMarkup(
      <PositionIndicators
        cardIds={['a', 'e', 'i', 'o', 'u']}
        activeCardIndex={0}
        cardPosition={{ current: 1, total: 5 }}
        wordKeys={['abeja', 'avion']}
        activeWordIndex={1}
        wordPosition={{ current: 2, total: 2 }}
        showWordDots={false}
      />,
    )
    expect(letterOnlyHtml).toContain('aria-label="Letra 1 de 5"')
    expect(letterOnlyHtml).not.toContain('word-position')

    expect(
      renderToStaticMarkup(
        <WordPositionDots wordKeys={['abeja']} activeWordIndex={0} wordPosition={{ current: 1, total: 1 }} />,
      ),
    ).toBe('')
  })

  it.each([
    { total: 10, activeWordIndex: 1, expectedLabel: 'Palabra 2 de 10' },
    { total: 8, activeWordIndex: 7, expectedLabel: 'Palabra 8 de 8' },
    { total: 6, activeWordIndex: 0, expectedLabel: 'Palabra 1 de 6' },
  ])(
    'renders a visual-only Word Position dot row for $total Example Words with zero interactive buttons ($expectedLabel)',
    ({ total, activeWordIndex, expectedLabel }) => {
      const wordKeys = Array.from({ length: total }, (_, i) => `word-${i + 1}`)
      const html = renderToStaticMarkup(
        <PositionIndicators
          cardIds={['a', 'e', 'i', 'o', 'u']}
          activeCardIndex={2}
          cardPosition={{ current: 3, total: 5 }}
          wordKeys={wordKeys}
          activeWordIndex={activeWordIndex}
          wordPosition={{ current: activeWordIndex + 1, total }}
        />,
      )

      expect(html).toContain('aria-label="Letra 3 de 5"')
      expect(html).toContain(`class="word-position" role="img" aria-label="${expectedLabel}"`)
      const wordSection = html.split('class="word-position"')[1] ?? ''
      const spans = wordSection.match(/<span\b[^>]*><\/span>/g) ?? []
      expect(spans).toHaveLength(total)
      expect(spans[activeWordIndex]).toContain('class="current"')
      expect(spans.filter((span) => span.includes('class="current"'))).toHaveLength(1)
      expect(html).not.toContain('<button')
    },
  )
})
