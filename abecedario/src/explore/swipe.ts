import type { NavigateDirection } from './nouns.ts'

export const SWIPE_MIN_PX = 48

/**
 * Classifies a pointer/touch drag delta into a horizontal card navigation direction (D21).
 * Swiping left advances to the next Sound Card; swiping right returns to the previous one.
 * Short jitter (< 48px) and vertical/diagonal drags return null so normal tap behavior holds.
 */
export const parseSwipeGesture = (dx: number, dy: number): NavigateDirection | null => {
  if (!Number.isFinite(dx) || !Number.isFinite(dy)) return null
  if (Math.abs(dx) < SWIPE_MIN_PX || Math.abs(dx) <= Math.abs(dy)) return null
  return dx < 0 ? 'next' : 'previous'
}
