import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { GoalLoopView } from 'thefactory-tools/types'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('react-native', () => vi.importActual('react-native-web'))
vi.mock('react-native-svg', async () => (await import('./goalLoopTestMocks')).svgMock)
vi.mock('nativewind', () => ({ useColorScheme: () => ({ colorScheme: 'light' }) }))

import {
  fakeGoalLoopScene,
  type FakeGoalLoopSceneId,
} from '../../../fakeBackend/fixtures/goalLoops'
import { FAKE_GOAL_LOOP_NOW } from '../../../fakeBackend/fixtures/goalLoopConstants'
import {
  GOAL_LOOP_COPY,
  goalAgentsLine,
  goalLoopDashboard,
  goalLoopStartView,
  goalRoundPanel,
  goalRoundRows,
  goalSignOffPanel,
  type LaunchModelChipSlot,
  type UseGoalLoop,
} from '../../../headless'
import { nativeLightStatus } from '../../../tokens/native'
import { OverlayProvider } from '../../primitives/Overlay'
import { colourOnPage } from './goalLoopTestMocks'
import GoalLoopPage, { type GoalLoopPageProps } from './GoalLoopPage'

afterEach(cleanup)

const now = FAKE_GOAL_LOOP_NOW
const done = () => vi.fn(async () => true)
const loopOf = (scene: FakeGoalLoopSceneId): GoalLoopView => fakeGoalLoopScene(scene, { now }).loop!

function useLoop(loop: GoalLoopView | undefined, over: Partial<UseGoalLoop> = {}): UseGoalLoop {
  return {
    loaded: true,
    error: null,
    dismissError: vi.fn(),
    readAgain: vi.fn(),
    dashboard: loop && goalLoopDashboard(loop, { now, look: loop.look }),
    start: {
      ...goalLoopStartView(fakeGoalLoopScene('none', { now }).goals, { busy: false }),
      choose: vi.fn(),
      budget: '',
      setBudget: vi.fn(),
      agents: {
        rows: [
          {
            id: 'agent-0',
            n: 1,
            name: 'API',
            moneyLabel: '',
            menuLabel: '',
            menu: [],
            chip: {} as LaunchModelChipSlot,
          },
        ],
        add: vi.fn(),
        move: vi.fn(),
        step: vi.fn(),
        choose: vi.fn(),
        takeLimit: vi.fn(),
        settle: vi.fn(),
      },
      canStart: false,
      go: done(),
    },
    chooseNew: vi.fn(),
    rounds: {
      ...(loop
        ? goalRoundRows(loop, { now, look: loop.look, only: 'all', all: false })
        : { rows: [], meta: '' }),
      only: 'all',
      setOnly: vi.fn(),
      toggleAll: vi.fn(),
    },
    agents: undefined,
    panel: undefined,
    openRound: vi.fn(),
    openSignOff: vi.fn(),
    closePanel: vi.fn(),
    diffOf: () => ({ state: 'reading' }),
    readDiff: vi.fn(),
    canApprove: false,
    tooLarge: undefined,
    approve: done(),
    reject: done(),
    requestStop: vi.fn(),
    cancelStop: vi.fn(),
    confirmStop: done(),
    startAgain: done(),
    goOn: done(),
    raiseBudget: done(),
    ...over,
  }
}

const show = (loop: UseGoalLoop, props: Partial<GoalLoopPageProps> = {}) =>
  render(
    <OverlayProvider>
      <GoalLoopPage loop={loop} {...props} />
    </OverlayProvider>,
  )

const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))

type Agents = NonNullable<UseGoalLoop['agents']>

/** The agents of the sample loop with four of them, the second at work. */
function agentsOf(over: Partial<Agents> = {}): Agents {
  const loop = loopOf('agents')
  return {
    line: goalAgentsLine(loop, { now, isUnsaved: false })!,
    isOpen: false,
    open: vi.fn(),
    close: vi.fn(),
    list: { ...useLoop(undefined).start.agents, rule: GOAL_LOOP_COPY.agents.rule },
    save: done(),
    undo: vi.fn(),
    ...over,
  }
}

describe('GoalLoopPage (native)', () => {
  it('leads to the round at work and the project’s chat, and offers neither without the host', () => {
    const onOpenRun = vi.fn()
    const onAsk = vi.fn()
    const working = loopOf('working')
    show(useLoop(working), { onOpenRun, onAsk })
    press('Open process')
    press('Ask about this loop')
    expect(onOpenRun).toHaveBeenCalledWith(working.live!.runId)
    expect(onAsk).toHaveBeenCalledTimes(1)
    cleanup()

    show(useLoop(working))
    expect(screen.queryByText('Open process')).toBeNull()
    expect(screen.queryByLabelText('Ask about this loop')).toBeNull()
  })

  it('has the agent at work and the count of the others in its header, and opens the list from there', () => {
    const agents = agentsOf()
    show(useLoop(loopOf('agents'), { agents }))
    const line = screen.getByText('Change').closest('[role="button"]')!
    expect(line.textContent).toBe('Agents2Codexand 3 moreChange')
    fireEvent.click(line)
    press(/^Agent .*Show the agents$/)
    expect(agents.open).toHaveBeenCalledTimes(2)
    cleanup()

    const line2 = { ...agents.line, unsaved: 'Not saved' }
    show(useLoop(loopOf('agents'), { agents: agentsOf({ line: line2 }) }))
    expect(screen.getByText('Not saved')).toBeTruthy()
    cleanup()

    show(useLoop(loopOf('reached')))
    expect(screen.queryByText('Change')).toBeNull()
    expect(screen.queryByLabelText(/Show the agents$/)).toBeNull()
  })

  it('saves the list or takes its changes back in the sheet, and neither while there are none', () => {
    const foot = {
      state: 'unsaved',
      lead: 'Not saved yet.',
      text: 'Counts from round 17 on.',
    } as const
    const open = agentsOf({ isOpen: true, foot: { ...foot, canSave: true } })
    show(useLoop(loopOf('agents'), { agents: open }))
    expect(screen.getByText('Each round goes to the first that can work.')).toBeTruthy()
    press('Save')
    press('Undo changes')
    press('Close')
    expect(open.save).toHaveBeenCalledTimes(1)
    expect(open.undo).toHaveBeenCalledTimes(1)
    expect(open.close).toHaveBeenCalledTimes(1)
    cleanup()

    const marked = agentsOf({
      isOpen: true,
      foot: { ...foot, canSave: false },
      notice: 'No such loop.',
    })
    show(useLoop(loopOf('agents'), { agents: marked }))
    press('Save')
    expect(marked.save).not.toHaveBeenCalled()
    expect(screen.getByText('No such loop.')).toBeTruthy()
    cleanup()

    const saved = { state: 'saved', lead: 'Saved.', text: 'Counts from round 17 on.' } as const
    show(useLoop(loopOf('agents'), { agents: agentsOf({ isOpen: true, foot: saved }) }))
    expect(screen.getByText('Saved.')).toBeTruthy()
    expect(screen.queryByText('Save')).toBeNull()
    cleanup()

    show(useLoop(loopOf('agents'), { agents: agentsOf() }))
    expect(screen.queryByText('Each round goes to the first that can work.')).toBeNull()
  })

  it('stops only after it asked', () => {
    const working = loopOf('working')
    const calm = useLoop(working)
    show(calm)
    press('Stop the loop')
    expect(calm.requestStop).toHaveBeenCalledTimes(1)
    expect(calm.confirmStop).not.toHaveBeenCalled()
    expect(screen.queryByText('Keep going')).toBeNull()
    cleanup()

    const asked = useLoop(working, {
      dashboard: goalLoopDashboard(working, { now, stopAsked: true }),
    })
    show(asked)
    press('Keep going')
    expect(asked.cancelStop).toHaveBeenCalledTimes(1)
    expect(asked.confirmStop).not.toHaveBeenCalled()
    press('Stop')
    expect(asked.confirmStop).toHaveBeenCalledTimes(1)
  })

  it('starts a stopped loop again where Stop was', () => {
    const loop = useLoop(loopOf('stopped'))
    show(loop)
    expect(screen.queryByLabelText('Stop the loop')).toBeNull()
    press('Start again')
    expect(loop.startAgain).toHaveBeenCalledTimes(1)
  })

  it.each(['stopped', 'ended'] as const)(
    'offers a new loop beside Start again once one is over: %s',
    (scene) => {
      const loop = useLoop(loopOf(scene))
      show(loop)
      expect(screen.getByLabelText('Start again')).toBeTruthy()
      press('New loop')
      expect(loop.chooseNew).toHaveBeenCalledTimes(1)
      expect(loop.startAgain).not.toHaveBeenCalled()
    },
  )

  it.each([
    ['host-fault', 'Go on', 'goOn', []],
    ['not-confirmed', 'Go on', 'goOn', []],
    ['budget', 'Add $250', 'raiseBudget', [250]],
    ['budget', 'Add $500', 'raiseBudget', [500]],
    ['reached', 'New loop', 'chooseNew', []],
  ] as const)('goes on from %s with %s', (scene, button, action, sent) => {
    const loop = useLoop(loopOf(scene))
    show(loop)
    press(button)
    expect(vi.mocked(loop[action]).mock.calls).toEqual([sent])
  })

  it('leads back from a new loop’s start, and offers no way back without a loop', () => {
    const back = vi.fn()
    const none = useLoop(undefined)
    show({ ...none, start: { ...none.start, back } })
    press('Back')
    expect(back).toHaveBeenCalledTimes(1)
    cleanup()

    show(none)
    expect(screen.queryByText('Back')).toBeNull()
  })

  it.each([
    ['needs', ['Sign off 3 kept changes', 'Working now', 'Since your last look', 'Target']],
    ['no-agent', ['Go on', 'Working now', 'Since your last look', 'Target']],
  ] as const)(
    '%s: leads with what needs the person, then what works now, above the figures and the chart',
    (scene, order) => {
      show(useLoop(loopOf(scene)))
      const parts = [...order, 'lower is better', 'Goal and limits'].map(
        (words) => screen.getAllByText(words)[0]!,
      )
      for (const [at, part] of parts.slice(1).entries()) {
        expect(parts[at]!.compareDocumentPosition(part)).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
      }
    },
  )

  it('opens the sign-off', () => {
    const loop = useLoop(loopOf('needs'))
    show(loop)
    press('Review')
    expect(loop.openSignOff).toHaveBeenCalledTimes(1)
  })

  it('says the same line in the header as over the steps, in the colour of how the loop stands', () => {
    const colourOf = (scene: FakeGoalLoopSceneId) => {
      const loop = useLoop(loopOf(scene))
      show(loop)
      const { text } = loop.dashboard!.header.now!
      const { color } = getComputedStyle(screen.getAllByText(text)[0]!)
      cleanup()
      return color
    }
    expect(colourOf('working')).toBe(colourOnPage(nativeLightStatus.running.softFg))
    expect(colourOf('needs')).toBe(colourOnPage(nativeLightStatus.on_hold.softFg))
    expect(colourOf('limit')).toBe(colourOnPage(nativeLightStatus.queued.softFg))
  })

  it('says why the chart and the rounds are empty before the first reading', () => {
    show(useLoop(loopOf('reading')))
    expect(screen.getByText('The line begins with the starting point.')).toBeTruthy()
    expect(screen.getByText(/^None yet\. Round 1 starts by itself/)).toBeTruthy()
  })

  it('has one sentence where the loop has no steps to show', () => {
    show(useLoop(loopOf('between')))
    expect(screen.getByText('Nothing yet. It goes on by itself.')).toBeTruthy()
    expect(screen.queryAllByRole('listitem')).toHaveLength(0)
  })

  it('opens a round from the last look and from the list, and turns the list', () => {
    const loop = useLoop(loopOf('needs'))
    show(loop)
    const rows = screen.getAllByText('Merge double links before counting')
    expect(rows).toHaveLength(2)
    for (const row of rows) fireEvent.click(row)
    expect(vi.mocked(loop.openRound).mock.calls).toEqual([[14], [14]])
    fireEvent.click(screen.getByRole('radio', { name: 'Kept' }))
    expect(loop.rounds.setOnly).toHaveBeenCalledWith('kept')
    press('Show all 15')
    expect(loop.rounds.toggleAll).toHaveBeenCalledTimes(1)
  })

  it('says which round a round repairs, at work and in the list', () => {
    show(useLoop(loopOf('repairing')))
    expect(screen.getByText('repairs round 16')).toBeTruthy()
    cleanup()
    show(useLoop(loopOf('repaired')))
    expect(screen.getByText('Round 17 · repairs round 16 · 4 fewer failing')).toBeTruthy()
  })

  it('steps from round to round in its sheet, and stops at the last one', () => {
    const needs = loopOf('needs')
    const loop = useLoop(needs, { panel: goalRoundPanel(needs, 15) })
    show(loop)
    press('Later round')
    expect(loop.openRound).not.toHaveBeenCalled()
    press('Earlier round')
    expect(vi.mocked(loop.openRound).mock.calls).toEqual([[14]])
  })

  it('carries nothing half decided over to the sign-off of another commit', () => {
    const needs = loopOf('needs')
    const loop = useLoop(needs, { panel: goalSignOffPanel(needs) })
    const page = (commit: string) => (
      <OverlayProvider>
        <GoalLoopPage loop={{ ...loop, panel: { ...goalSignOffPanel(needs)!, commit } }} />
      </OverlayProvider>
    )
    const { rerender } = render(page('one'))
    const [kept] = goalSignOffPanel(needs)!.rounds
    press('Reject')
    fireEvent.click(screen.getAllByText(kept!.tried).at(-1)!)
    expect(screen.getByText(kept!.review!.text)).toBeTruthy()
    rerender(page('one'))
    expect(screen.queryByRole('button', { name: 'Approve' })).toBeNull()
    rerender(page('two'))
    expect(screen.getByRole('button', { name: 'Approve' })).toBeTruthy()
    expect(screen.queryByText(kept!.review!.text)).toBeNull()
  })

  it('says in the header why an action was taken back, until it is put away', () => {
    const loop = useLoop(loopOf('host-fault'), { error: 'This loop is not waiting to go on.' })
    show(loop)
    expect(screen.getByText('This loop is not waiting to go on.')).toBeTruthy()
    press('Dismiss')
    expect(loop.dismissError).toHaveBeenCalledTimes(1)
  })

  it('offers to read again what could not be read, and no start in its place', () => {
    const loop = useLoop(undefined, { error: 'The backend is starting.' })
    show({ ...loop, start: { ...loop.start, goals: [] } })
    press('Try again')
    expect(loop.readAgain).toHaveBeenCalledTimes(1)
    expect(screen.queryByText('No loop yet')).toBeNull()
  })

  it('starts nothing before the loop was read', () => {
    show(useLoop(undefined, { loaded: false }))
    expect(screen.queryByText('No loop yet')).toBeNull()
  })

  it('starts a loop on a goal, an agent and a budget, and not without them', () => {
    const loop = useLoop(undefined)
    show(loop, { renderModelChip: () => 'the app’s own chooser' })
    expect(screen.getByText('the app’s own chooser')).toBeTruthy()
    press('Start loop')
    expect(loop.start.go).not.toHaveBeenCalled()
    const other = loop.start.goals.find((goal) => !goal.chosen)!
    fireEvent.click(screen.getByText(other.name))
    expect(loop.start.choose).toHaveBeenCalledWith(other.id)
    fireEvent.change(screen.getByLabelText('Budget (required)'), { target: { value: '250' } })
    expect(loop.start.setBudget).toHaveBeenCalledWith('250')
    cleanup()

    const ready = useLoop(undefined, { start: { ...loop.start, budget: '250', canStart: true } })
    show(ready)
    press('Start loop')
    expect(ready.start.go).toHaveBeenCalledTimes(1)
  })
})
