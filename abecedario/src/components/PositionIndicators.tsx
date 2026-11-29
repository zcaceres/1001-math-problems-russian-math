import type { CardPosition, WordPosition } from '../explore/queries'

export function PositionIndicators({
  cardIds,
  activeCardIndex,
  cardPosition,
  wordKeys,
  activeWordIndex,
  wordPosition,
}: {
  cardIds: readonly string[]
  activeCardIndex: number
  cardPosition: CardPosition
  wordKeys: readonly string[]
  activeWordIndex: number
  wordPosition: WordPosition
}) {
  return (
    <div className="position-indicators">
      <div
        className="letter-position"
        role="img"
        aria-label={`Letra ${cardPosition.current} de ${cardPosition.total}`}
      >
        {cardIds.map((id, index) => (
          <span key={id} className={index === activeCardIndex ? 'current' : ''} />
        ))}
      </div>
      {wordPosition.total > 1 && (
        <div
          className="word-position"
          role="img"
          aria-label={`Palabra ${wordPosition.current} de ${wordPosition.total}`}
        >
          {wordKeys.map((key, index) => (
            <span key={key} className={index === activeWordIndex ? 'current' : ''} />
          ))}
        </div>
      )}
    </div>
  )
}
