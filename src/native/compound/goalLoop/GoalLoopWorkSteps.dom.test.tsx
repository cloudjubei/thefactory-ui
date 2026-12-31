import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('react-native', () => vi.importActual('react-native-web'))
vi.mock('react-native-svg', async () => (await import('./goalLoopTestMocks')).svgMock)
vi.mock('nativewind', () => ({ useColorScheme: () => ({ colorScheme: 'light' }) }))

import { GOAL_WORK_STATE_LABELS, type GoalWorkRow, type GoalWorkRowState } from '../../../headless'
import { nativeLightStatus } from '../../../tokens/native'
import { OverlayProvider } from '../../primitives/Overlay'
import GoalLoopWorkSteps from './GoalLoopWorkSteps'
import { colourOnPage } from './goalLoopTestMocks'

afterEach(cleanup)

const row = (
  name: string,
  state: GoalWorkRowState,
  facts: Partial<GoalWorkRow> = {},
): GoalWorkRow => ({
  name,
  state,
  stateLabel: GOAL_WORK_STATE_LABELS[state],
  ...facts,
})

const show = (...rows: GoalWorkRow[]) => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  render(
    <OverlayProvider>
      <GoalLoopWorkSteps rows={rows} />
    </OverlayProvider>,
  )
}

afterEach(() => vi.useRealTimers())

describe('GoalLoopWorkSteps (native)', () => {
  it('says each step with its state and its time, and leaves out a time nobody knows', () => {
    show(
      row('Build', 'done', { time: '31m' }),
      row('Measure', 'now', { time: '8m' }),
      row('Verdict', 'next'),
    )
    expect(screen.getByLabelText('Build, Done, 31m')).toBeTruthy()
    expect(screen.getByLabelText('Measure, Running, 8m')).toBeTruthy()
    expect(screen.getByLabelText('Verdict, Not started')).toBeTruthy()
    expect(screen.getAllByRole('listitem')).toHaveLength(3)
  })

  it('opens the step at work: its run, what it tests, and its bar against the last time', () => {
    show(
      row('Checks', 'done'),
      row('Measure', 'now', {
        pill: 'run 2 of 3 or 4',
        detail: 'All tests.',
        bar: 0.4,
        usual: 'About 20m last time',
      }),
    )
    const [checks, measure] = screen.getAllByRole('listitem').map((step) => within(step))
    expect(measure!.getByText('run 2 of 3 or 4')).toBeTruthy()
    expect(measure!.getByText('All tests.')).toBeTruthy()
    const bar = measure!.getByRole('progressbar', { name: 'About 20m last time' })
    expect(bar.getAttribute('aria-valuenow')).toBe('40')
    const fill = getComputedStyle(bar.firstElementChild!)
    expect(fill.width).toBe('40%')
    expect(fill.backgroundColor).toBe(colourOnPage(nativeLightStatus.running.bg))
    expect(checks!.queryByRole('progressbar')).toBeNull()
  })

  it('shows the agent’s own words without a bar, and all of what its tool is on when held', () => {
    show(
      row('Build', 'now', {
        usual: '22 to 41m in the last 5 rounds',
        says: 'I link them where the field is read.',
        doing: { text: 'Reads callDependencies.ts', on: 'src/knowledge/callDependencies.ts' },
      }),
    )
    expect(screen.queryByRole('progressbar', { name: /in the last/ })).toBeNull()
    expect(screen.getByText('The agent says')).toBeTruthy()
    expect(screen.getByText('I link them where the field is read.')).toBeTruthy()
    expect(screen.queryByText('src/knowledge/callDependencies.ts')).toBeNull()
    const line = screen.getByRole('button', { name: /callDependencies\.ts/ })
    fireEvent.mouseDown(line, { button: 0 })
    vi.advanceTimersByTime(1000)
    return screen.findByText('src/knowledge/callDependencies.ts')
  })

  it('holds the agent’s words and its tool to a fixed room, all of them there when held', () => {
    const says = 'I follow the field from where it is written to where it is read. '
      .repeat(4)
      .trim()
    const on = 'npx vitest run src/graph/callDependencies.test.ts --reporter=verbose'
    show(row('Build', 'now', { says, doing: { text: `Runs ${on}`, on } }))
    const words = getComputedStyle(screen.getByText(says))
    expect(words.getPropertyValue('-webkit-line-clamp')).toBe('3')
    expect(parseFloat(words.minHeight)).toBe(3 * parseFloat(words.lineHeight))
    expect(getComputedStyle(screen.getByText(`Runs ${on}`)).whiteSpace).toBe('nowrap')
    fireEvent.mouseDown(screen.getByRole('button', { name: /^Runs npx/ }), { button: 0 })
    vi.advanceTimersByTime(1000)
    return screen.findByText(on)
  })

  it('tells what is paused, what waits by itself and what waits for the person apart', () => {
    show(
      { ...row('Round 16', 'wait', { pill: 'Paused' }), stateLabel: 'Paused' },
      row('Agent’s limit reached', 'wait'),
      row('Your sign-off', 'hold'),
    )
    expect(screen.getByLabelText('Round 16, Paused')).toBeTruthy()
    expect(screen.getByLabelText('Agent’s limit reached, Waiting')).toBeTruthy()
    expect(screen.getByLabelText('Your sign-off, Needs you')).toBeTruthy()
    const colour = (words: string) => getComputedStyle(screen.getByText(words)).color
    expect(colour('Your sign-off')).toBe(colourOnPage(nativeLightStatus.on_hold.softFg))
    expect(colour('Agent’s limit reached')).not.toBe(colour('Your sign-off'))
  })
})
