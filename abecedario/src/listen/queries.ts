import { displayedSymbol } from '../explore/queries.ts'
import type { LetterCase } from '../explore/nouns.ts'
import type { ListeningRoundState } from './nouns.ts'

export const roundChoicesDisplay = (
  round: ListeningRoundState,
  letterCase: LetterCase,
): readonly [string, string] => [
  displayedSymbol(round.choices[0], letterCase),
  displayedSymbol(round.choices[1], letterCase),
]
