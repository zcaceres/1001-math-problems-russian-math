import { useCallback, useRef, type CSSProperties } from 'react'
import { Icon } from './Icon'

/**
 * Tap-to-enter opening screen (D18, D19, I7). Never auto-dismisses: an explicit
 * user gesture unlocks Browser Audio before Explorar autoplays the first Sound Card.
 */
export function OpeningScreen({ onEnter }: { onEnter: (restoreFocus: boolean) => void }) {
  const screen = useRef<HTMLElement>(null)
  const entered = useRef(false)

  const handleEnter = useCallback(() => {
    if (entered.current) return
    entered.current = true
    onEnter(screen.current?.contains(document.activeElement) ?? false)
  }, [onEnter])

  return (
    <main ref={screen} className="title-screen" aria-labelledby="opening-title">
      <div className="title-composition">
        <span className="title-emblem" aria-hidden="true">
          <svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
            <path d="M16 39.5h32" stroke="#8a9161" strokeWidth="2.2" strokeLinecap="round" opacity="0.48" />
            <circle cx="32.5" cy="25.5" r="9.5" stroke="#b76b53" strokeWidth="5.8" />
            <path d="M23 16v30" stroke="#b76b53" strokeWidth="5.8" strokeLinecap="round" />
          </svg>
        </span>
        <h1 id="opening-title" aria-label="El abecedario de Penélope">
          <span className="title-prefix" aria-hidden="true">El abecedario de</span>
          <span className="title-name" aria-hidden="true">
            {Array.from('Penélope').map((letter, index) => (
              <span
                className="title-letter"
                key={index}
                style={{ '--letter-delay': `${300 + index * 65}ms` } as CSSProperties}
              >{letter}</span>
            ))}
          </span>
        </h1>
      </div>
      <button className="title-skip" aria-label="Entrar al abecedario" onClick={handleEnter}>
        <span>Entrar <Icon name="arrow-right" size={18} /></span>
      </button>
    </main>
  )
}
