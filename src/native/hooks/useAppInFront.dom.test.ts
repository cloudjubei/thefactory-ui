import { act, renderHook } from '@testing-library/react'
import { expect, it, vi } from 'vitest'

const app = vi.hoisted(() => ({ heard: new Set<(state: string) => void>() }))
vi.mock('react-native', () => ({
  AppState: {
    addEventListener: (_event: string, listener: (state: string) => void) => {
      app.heard.add(listener)
      return { remove: () => app.heard.delete(listener) }
    },
  },
}))

import { useAppInFront } from './useAppInFront'

it('is false only while the app is in the background', () => {
  const { result, unmount } = renderHook(useAppInFront)
  const turns = (state: string) => {
    act(() => app.heard.forEach((listener) => listener(state)))
    return result.current
  }
  expect(result.current).toBe(true)
  expect(['inactive', 'background', 'inactive', 'active'].map(turns)).toEqual([
    true,
    false,
    false,
    true,
  ])
  unmount()
  expect(app.heard.size).toBe(0)
})
