import { useCallback, useState } from 'react'

type Held<T> = { stop: string | undefined; value: T; round: number }

/**
 * State that belongs to one stop: `initial` from the first render at another
 * one, for good — coming back to a stop that reads the same starts over too —
 * and a value set for an earlier stop never shows at a later.
 */
export function useStopState<T>(stop: string | undefined, initial: T): [T, (value: T) => void] {
  const [held, setHeld] = useState<Held<T>>({ stop, value: initial, round: 0 })
  const { round } = held
  const moved = held.stop !== stop
  if (moved) setHeld({ stop, value: initial, round: round + 1 })
  const set = useCallback(
    (value: T) => setHeld((now) => (now.round === round ? { ...now, value } : now)),
    [round],
  )
  return [moved ? initial : held.value, set]
}
