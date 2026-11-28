import type { RandomnessPort } from '../../listen/nouns.ts'

export type RandomnessMock = {
  readonly next: RandomnessPort
  queue(values: readonly number[]): void
}

export const createRandomnessMock = (): RandomnessMock => {
  const values: number[] = []
  return {
    next: () => values.shift() ?? 0,
    queue: (nextValues) => {
      values.length = 0
      values.push(...nextValues)
    },
  }
}
