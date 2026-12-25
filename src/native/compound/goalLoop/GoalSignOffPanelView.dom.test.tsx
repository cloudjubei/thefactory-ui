import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('react-native', () => vi.importActual('react-native-web'))
vi.mock('react-native-svg', async () => (await import('./goalLoopTestMocks')).svgMock)
vi.mock('nativewind', () => ({ useColorScheme: () => ({ colorScheme: 'light' }) }))

import { fakeGoalLoopDiffOf, fakeGoalLoopScene } from '../../../fakeBackend/fixtures/goalLoops'
import { FAKE_GOAL_LOOP_NOW } from '../../../fakeBackend/fixtures/goalLoopConstants'
import { goalSignOffPanel, type GoalLoopDiffRef, type GoalLoopDiffState } from '../../../headless'
import { OverlayProvider } from '../../primitives/Overlay'
import GoalSignOffPanelView, { type GoalSignOffPanelViewProps } from './GoalSignOffPanelView'

afterEach(cleanup)

const LOOP = fakeGoalLoopScene('needs', { now: FAKE_GOAL_LOOP_NOW }).loop!
const SIGN_OFF = goalSignOffPanel(LOOP)!
const [FIRST, SECOND] = SIGN_OFF.rounds
const read = ({ from, commit }: GoalLoopDiffRef): GoalLoopDiffState => ({
  state: 'read',
  diff: fakeGoalLoopDiffOf(LOOP, { baseRef: from, headRef: commit })!,
})

function show(over: Partial<GoalSignOffPanelViewProps> = {}) {
  const props: GoalSignOffPanelViewProps = {
    signOff: SIGN_OFF,
    closePanel: vi.fn(),
    diffOf: read,
    readDiff: vi.fn(),
    canApprove: true,
    tooLarge: undefined,
    approve: vi.fn(async () => true),
    reject: vi.fn(async () => true),
    ...over,
  }
  render(
    <OverlayProvider>
      <GoalSignOffPanelView {...props} />
    </OverlayProvider>,
  )
  return props
}

const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }))

describe('GoalSignOffPanelView (native)', () => {
  it('approves only once every change has been read', () => {
    const waiting = show({ canApprove: false, diffOf: () => ({ state: 'reading' }) })
    press('Approve')
    expect(waiting.approve).not.toHaveBeenCalled()
    expect(screen.getAllByText('Reading the changes…').length).toBeGreaterThan(0)
    cleanup()

    const ready = show()
    press('Approve')
    expect(ready.approve).toHaveBeenCalledTimes(1)
  })

  it('reads every change that failed again, and no other', () => {
    const [failed, ...others] = SIGN_OFF.diffs
    const { readDiff } = show({
      canApprove: false,
      diffOf: (ref) => (ref === failed ? { state: 'failed', error: 'No.' } : read(ref)),
    })
    expect(others.length).toBeGreaterThan(0)
    press('Try again')
    expect(vi.mocked(readDiff).mock.calls.map(([ref]) => ref)).toEqual([failed])
  })

  it('reads the one change again from its own row', () => {
    const whole = SIGN_OFF.whole.diff
    const { readDiff } = show({
      canApprove: false,
      diffOf: (ref) => (ref === whole ? { state: 'failed', error: 'No.' } : read(ref)),
    })
    fireEvent.click(screen.getByText('The one change you approve'))
    const [inRow, besideApprove] = screen.getAllByRole('button', { name: 'Try again' })
    expect(besideApprove).toBeTruthy()
    fireEvent.click(inRow!)
    expect(vi.mocked(readDiff).mock.calls.map(([ref]) => ref)).toEqual([whole])
  })

  it('names beside Approve what is too large to show', () => {
    show({ tooLarge: '1 file is too large to show: docs/languages.json' })
    expect(screen.getByText('1 file is too large to show: docs/languages.json')).toBeTruthy()
  })

  it('rejects with one of the answers, and goes back without one', () => {
    const { reject } = show()
    press('Reject')
    expect(screen.queryByRole('button', { name: 'Approve' })).toBeNull()
    press('Back')
    expect(reject).not.toHaveBeenCalled()
    press('Reject')
    press('Wrong direction')
    expect(vi.mocked(reject).mock.calls).toEqual([['Wrong direction']])
  })

  it('opens one round at a time under itself, with its change to unfold', () => {
    show()
    expect(screen.queryByText(FIRST!.review!.text)).toBeNull()
    fireEvent.click(screen.getByText(FIRST!.tried))
    expect(screen.getByText(FIRST!.review!.text)).toBeTruthy()
    expect(screen.queryByText(/^Hunk 1/)).toBeNull()
    fireEvent.click(screen.getByText(/^\d+ files?$/))
    expect(screen.getAllByText(/^Hunk 1/).length).toBeGreaterThan(0)

    fireEvent.click(screen.getByText(SECOND!.tried))
    expect(screen.queryByText(FIRST!.review!.text)).toBeNull()
    fireEvent.click(screen.getByText(SECOND!.tried))
    expect(screen.queryByText(SECOND!.review!.text)).toBeNull()
  })

  it('shows the one change with its lines at once', () => {
    show()
    fireEvent.click(screen.getByText('The one change you approve'))
    expect(screen.getAllByText(/^Hunk 1/).length).toBeGreaterThan(0)
  })
})
