import { useEffect, useState } from 'react'
import { AppState } from 'react-native'

/**
 * Whether the app can be seen: false from when it goes to the background until it
 * is active again. What only covers it for a moment, as iOS's `inactive`, changes nothing.
 */
export function useAppInFront(): boolean {
  const [inFront, setInFront] = useState(true)
  useEffect(() => {
    const listener = AppState.addEventListener('change', (state) => {
      if (state === 'active') setInFront(true)
      else if (state === 'background') setInFront(false)
    })
    return () => listener.remove()
  }, [])
  return inFront
}
