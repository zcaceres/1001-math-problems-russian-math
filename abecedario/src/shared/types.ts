/** What a verb or a port returns instead of throwing. */
export type Result<T, E> = { readonly ok: true; readonly value: T } | { readonly ok: false; readonly error: E }

export const ok = <T>(value: T): Result<T, never> => ({ ok: true, value })
export const err = <E>(error: E): Result<never, E> => ({ ok: false, error })

/**
 * A value of `T` that is also known to be a `Kind`, so one kind can't be passed for another:
 * `Brand<string, 'SoundCardId'>` is a string, but a plain string isn't a `SoundCardId`.
 */
export type Brand<T, Kind extends string> = T & { readonly __brand: Kind }

/** Clock port injected into domain verbs that measure elapsed time. */
export type Now = () => Date

/** Derived Playback Status observed from Browser Audio (D12, D13). */
export type PlaybackStatus = 'idle' | 'playing' | 'unavailable'

/** Canonical Activity noun shared across Session and Listening Round (D5, D13). */
export type Activity = 'explore' | 'listen'
