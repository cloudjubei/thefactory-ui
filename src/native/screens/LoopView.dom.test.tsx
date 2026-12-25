import { act, cleanup, render } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'

const shown = vi.hoisted(() => ({
  hear: undefined as ((state: string) => void) | undefined,
  asked: vi.fn((_projectId: string, _options: { inFront?: boolean; now?: () => number }) => ({})),
}))
vi.mock('react-native', () => ({
  AppState: {
    addEventListener: (_event: string, hear: (state: string) => void) => {
      shown.hear = hear
      return { remove: () => {} }
    },
  },
}))
vi.mock('../../headless', () => ({ useGoalLoop: shown.asked }))
vi.mock('../compound/goalLoop/GoalLoopPage', () => ({ default: () => null }))

import LoopView from './LoopView'

afterEach(cleanup)

it('tells the loop when its page goes out of sight with the app, and when it is back', () => {
  const now = () => 7
  render(<LoopView projectId="shop" now={now} />)
  expect(shown.asked).toHaveBeenLastCalledWith('shop', { inFront: true, now })
  act(() => shown.hear?.('background'))
  expect(shown.asked).toHaveBeenLastCalledWith('shop', { inFront: false, now })
  act(() => shown.hear?.('active'))
  expect(shown.asked).toHaveBeenLastCalledWith('shop', { inFront: true, now })
})
