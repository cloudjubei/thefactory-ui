import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('react-native', () => vi.importActual('react-native-web'))
vi.mock('react-native-svg', async () => (await import('./goalLoopTestMocks')).svgMock)
vi.mock('nativewind', () => ({ useColorScheme: () => ({ colorScheme: 'light' }) }))

import { fakeGoalLoopScene } from '../../../fakeBackend/fixtures/goalLoops'
import { FAKE_GOAL_LOOP_NOW } from '../../../fakeBackend/fixtures/goalLoopConstants'
import { goalRoundPanel, type GoalRoundPanel, type GoalTestLine } from '../../../headless'
import { nativeLightStatus } from '../../../tokens/native'
import { OverlayProvider } from '../../primitives/Overlay'
import GoalRoundPanelView, { type GoalRoundPanelViewProps } from './GoalRoundPanelView'
import { colourOnPage } from './goalLoopTestMocks'

afterEach(cleanup)

const LOOP = fakeGoalLoopScene('needs', { now: FAKE_GOAL_LOOP_NOW }).loop!
const LAST = goalRoundPanel(LOOP, 15)!

function show(round: GoalRoundPanel, over: Partial<GoalRoundPanelViewProps> = {}) {
  const props: GoalRoundPanelViewProps = {
    round,
    openRound: vi.fn(),
    closePanel: vi.fn(),
    diffOf: () => ({ state: 'reading' }),
    readDiff: vi.fn(),
    ...over,
  }
  render(
    <OverlayProvider>
      <GoalRoundPanelView {...props} />
    </OverlayProvider>,
  )
  return props
}

const button = (name: string) => screen.getByRole('button', { name })

describe('GoalRoundPanelView (native)', () => {
  it('turns off the step past the last round, and past the first', () => {
    const off = (name: string) => button(name).getAttribute('aria-disabled') === 'true'
    show(LAST)
    expect([off('Earlier round'), off('Later round')]).toEqual([false, true])
    cleanup()
    show(goalRoundPanel(LOOP, 1)!)
    expect([off('Earlier round'), off('Later round')]).toEqual([true, false])
  })

  it('leads to the round it repairs, and to none where it repairs none', () => {
    const repaired = fakeGoalLoopScene('repaired', { now: FAKE_GOAL_LOOP_NOW }).loop!
    const { openRound } = show(goalRoundPanel(repaired, 17)!)
    fireEvent.click(button('round 16'))
    expect(openRound).toHaveBeenCalledWith(16)
    cleanup()
    show(goalRoundPanel(repaired, 16)!)
    expect(screen.queryByText('repairs')).toBeNull()
  })

  it('reads its own change again when that failed', () => {
    const { readDiff } = show(LAST, { diffOf: () => ({ state: 'failed', error: 'No.' }) })
    fireEvent.click(button('Try again'))
    expect(vi.mocked(readDiff).mock.calls).toEqual([[LAST.diff]])
  })

  it('draws the tests it broke in another tone than those it repaired', () => {
    const both = LOOP.rounds.find(({ lost, repaired }) => lost.length > 0 && repaired.length > 0)!
    const panel = goalRoundPanel(LOOP, both.n)!
    show(panel)
    const edge = (test: GoalTestLine) =>
      getComputedStyle(screen.getByText(test.name).parentElement!).borderLeftColor
    expect(edge(panel.lost!.tests[0]!)).toBe(colourOnPage(nativeLightStatus.stuck.bg))
    expect(edge(panel.repaired!.tests[0]!)).toBe(colourOnPage(nativeLightStatus.done.bg))
  })

  it('leaves the number its room beside a long measure', () => {
    const measure = 'Questions of the third kind that are answered without a source'
    show({ ...LAST, measure })
    const label = getComputedStyle(screen.getByText(measure))
    expect([label.maxWidth, label.flexShrink]).toEqual(['60%', '1'])
  })
})
