import { act, cleanup, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

type Touch = (event: { nativeEvent: { locationX: number } }) => void
type Touched = {
  children?: ReactNode
  accessibilityLabel?: string
  onLayout?: (event: { nativeEvent: { layout: { width: number } } }) => void
  onStartShouldSetResponder?: () => boolean
  onResponderTerminationRequest?: () => boolean
  onResponderTerminate?: () => void
} & Partial<Record<'onResponderGrant' | 'onResponderMove' | 'onResponderRelease', Touch>>

const { surface } = vi.hoisted(() => ({ surface: { current: {} as Record<string, unknown> } }))

vi.mock('react-native', async () => {
  const { useLayoutEffect } = await import('react')
  return {
    StyleSheet: { absoluteFill: {} },
    Text: ({ children }: { children?: ReactNode }) => children,
    View: ({ children, onLayout, ...props }: Touched) => {
      if (props.onResponderGrant) surface.current = props
      useLayoutEffect(() => onLayout?.({ nativeEvent: { layout: { width: 366 } } }), [])
      return props.accessibilityLabel ? (
        <div aria-label={props.accessibilityLabel}>{children}</div>
      ) : (
        <div>{children}</div>
      )
    },
  }
})
vi.mock('react-native-svg', async () => (await import('./goalLoopTestMocks')).svgMock)
vi.mock('nativewind', () => ({ useColorScheme: () => ({ colorScheme: 'light' }) }))

import { goalLoopChart, goalLoopChartLayout, GOAL_LOOP_CHART_HEIGHTS } from '../../../headless'
import { fakeGoalLoopScene } from '../../../fakeBackend/fixtures/goalLoops'
import { FAKE_GOAL_LOOP_NOW } from '../../../fakeBackend/fixtures/goalLoopConstants'
import GoalLoopChartView from './GoalLoopChartView'

const LOOP = fakeGoalLoopScene('working', { now: FAKE_GOAL_LOOP_NOW }).loop!
const CHART = goalLoopChart(LOOP, { now: FAKE_GOAL_LOOP_NOW, look: LOOP.look })
const { marks } = goalLoopChartLayout(CHART, {
  width: 366,
  height: GOAL_LOOP_CHART_HEIGHTS.compact,
  compact: true,
})
const at = (n: number) => ({
  nativeEvent: { locationX: marks.find((mark) => mark.n === n)!.x + 1 },
})
const finger = () => surface.current as Required<Touched>
const title = (n: number) => CHART.points.find((point) => point.n === n)!.title

const onOpenRound = vi.fn()

beforeEach(() => {
  vi.useFakeTimers()
  onOpenRound.mockReset()
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('GoalLoopChartView (native)', () => {
  it('opens the round nearest to a tap, and says nothing of it before', () => {
    render(<GoalLoopChartView chart={CHART} onOpenRound={onOpenRound} />)
    act(() => finger().onResponderGrant(at(8)))
    expect(screen.queryByText(title(8))).toBeNull()
    act(() => finger().onResponderRelease(at(8)))
    expect(onOpenRound.mock.calls).toEqual([[8]])
  })

  it('says what a round was while a finger is held, follows it, and opens none', () => {
    render(<GoalLoopChartView chart={CHART} onOpenRound={onOpenRound} />)
    act(() => finger().onResponderGrant(at(8)))
    act(() => vi.advanceTimersByTime(300))
    expect(screen.getByText(title(8), { exact: false })).toBeTruthy()
    act(() => finger().onResponderMove(at(15)))
    expect(screen.getByText(title(15), { exact: false })).toBeTruthy()
    expect(screen.queryByText(title(8), { exact: false })).toBeNull()
    act(() => finger().onResponderRelease(at(15)))
    expect(screen.queryByText(title(15), { exact: false })).toBeNull()
    expect(onOpenRound).not.toHaveBeenCalled()
  })

  it('gives a finger that scrolls to the page, opening nothing, and keeps one that is held', () => {
    render(<GoalLoopChartView chart={CHART} onOpenRound={onOpenRound} />)
    act(() => finger().onResponderGrant(at(8)))
    expect(finger().onResponderTerminationRequest()).toBe(true)
    act(() => finger().onResponderTerminate())
    act(() => vi.advanceTimersByTime(1000))
    expect(screen.queryByText(title(8), { exact: false })).toBeNull()

    act(() => finger().onResponderGrant(at(8)))
    act(() => vi.advanceTimersByTime(300))
    expect(finger().onResponderTerminationRequest()).toBe(false)
    expect(onOpenRound).not.toHaveBeenCalled()
  })

  it('takes no touch without a round to open', () => {
    render(<GoalLoopChartView chart={{ ...CHART, points: [] }} onOpenRound={onOpenRound} />)
    expect(finger().onStartShouldSetResponder()).toBe(false)
  })

  it('reads out where the number is', () => {
    render(<GoalLoopChartView chart={CHART} onOpenRound={onOpenRound} />)
    expect(screen.getByLabelText(CHART.spoken)).toBeTruthy()
  })
})
