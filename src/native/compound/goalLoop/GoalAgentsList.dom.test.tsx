import {
  act,
  cleanup,
  createEvent,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('react-native', () => vi.importActual('react-native-web'))
vi.mock('react-native-svg', async () => (await import('./goalLoopTestMocks')).svgMock)
vi.mock('nativewind', () => ({ useColorScheme: () => ({ colorScheme: 'light' }) }))

const clis = vi.hoisted(() => ({
  enabledClis: ['codex', 'cursor-agent'],
  cachesByCli: {
    codex: [
      { id: 'login-1', name: 'Main login' },
      { id: 'login-2', name: 'Second login' },
    ],
    'cursor-agent': [{ id: 'login-3', name: 'Cursor login' }],
  },
  defaultModel: { codex: 'gpt-5', 'cursor-agent': 'composer' },
}))
vi.mock('../../../headless/contexts/CliConfigsContext', () => ({ useCliConfigs: () => clis }))
vi.mock('../../../headless/contexts/LLMConfigsContext', () => ({
  useLLMConfigs: () => ({ configs: [], activeAgentRunConfig: null }),
}))

import type { GoalAgentDraft } from '../../../headless'
import { useGoalAgentList } from '../../../headless/hooks/useGoalAgentList'
import { goalAgentDraftsOf } from '../../../headless/utils/goalLoopAgents'
import {
  GOAL_LIVE,
  GOAL_NOW,
  goalAgent,
  goalLoopAtWork,
  goalTally,
} from '../../../headless/utils/testUtils/goalLoopFakes'
import { OverlayProvider } from '../../primitives/Overlay'
import GoalAgentsList from './GoalAgentsList'

const ROW_HEIGHT = 80

vi.stubGlobal(
  'ResizeObserver',
  class {
    private readonly _onResize: ResizeObserverCallback
    constructor(onResize: ResizeObserverCallback) {
      this._onResize = onResize
    }
    observe(target: Element) {
      const contentRect = { width: 366, height: ROW_HEIGHT } as DOMRectReadOnly
      this._onResize([{ target, contentRect } as ResizeObserverEntry], this)
    }
    unobserve() {}
    disconnect() {}
  },
)
vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(ROW_HEIGHT)

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

const LIST = [
  goalAgent({
    cli: 'antigravity',
    model: 'gemini',
    away: { why: 'its plan is used up for now', failure: 'quota-exceeded' },
  }),
  goalAgent({
    authCredentialId: 'login-2',
    spentUsd: 39,
    tally: goalTally({ rounds: [1, 2, 5], attempts: 11, usedUsd: 39 }),
  }),
  goalAgent({ cli: 'cursor-agent', model: 'composer', spendCapUsd: 100 }),
]
const loop = goalLoopAtWork({ agents: LIST, live: { ...GOAL_LIVE, agentAt: 1 } })
const tryAgain = vi.fn()

function Held({
  inForm = false,
  agents = goalAgentDraftsOf(LIST),
}: {
  inForm?: boolean
  agents?: readonly GoalAgentDraft[]
}) {
  const [rows, setRows] = useState(agents)
  const list = useGoalAgentList({
    agents: rows,
    change: setRows,
    now: GOAL_NOW,
    ...(inForm ? {} : { loop, tryAgain }),
  })
  return (
    <OverlayProvider>
      <GoalAgentsList
        list={list}
        inForm={inForm}
        renderModelChip={({ cli, model }) => <i>{`${cli} ${model}`}</i>}
      />
    </OverlayProvider>
  )
}

const rows = () => screen.getAllByRole('listitem')
const names = () => rows().map((row) => row.querySelector('i')?.textContent)
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))
const openMenu = (name: string) => press(new RegExp(`^More for ${name}`))
const grip = (name: string) => screen.getByLabelText(new RegExp(`^Move ${name}`))

/** Once every row told its height, which react-native-web does a tick later. */
const laidOut = () => act(() => new Promise((resolve) => setTimeout(resolve, 5)))

let eventTime = 0

/** A finger on the dots of an agent, moved by as much. A move at the time of the one before it is ignored, so each has its own. */
function drag(name: string, byY: number, end: 'up' | 'held' = 'up') {
  const held = grip(name)
  const fire = (type: 'mouseDown' | 'mouseMove' | 'mouseUp', clientY: number) => {
    const event = createEvent[type](held, { clientX: 10, clientY, button: 0, buttons: 1 })
    Object.defineProperty(event, 'timeStamp', { value: (eventTime += 16) })
    fireEvent(held, event)
  }
  fire('mouseDown', 200)
  fire('mouseMove', 200 + byY / 2)
  fire('mouseMove', 200 + byY)
  if (end === 'up') fire('mouseUp', 200 + byY)
}

describe('the list of agents (native)', () => {
  it('moves an agent by its menu, which closes, and offers no step past an end', async () => {
    render(<Held />)
    openMenu('Cursor')
    expect(screen.getByText('Move down').closest('[role="button"]')).toHaveProperty(
      'ariaDisabled',
      'true',
    )
    press('Move up')
    expect(names()).toEqual(['antigravity gemini', 'cursor-agent composer', 'codex gpt-5'])
    await waitFor(() => expect(screen.queryByText('Move down')).toBeNull())
  })

  it('moves an agent by its dots to where it is let go', async () => {
    render(<Held />)
    await laidOut()
    drag('Cursor', -ROW_HEIGHT * 2)
    expect(names()).toEqual(['cursor-agent composer', 'antigravity gemini', 'codex gpt-5'])
    expect(grip('Cursor').getAttribute('aria-label')).toBe('Move Cursor · composer. Number 1 of 3')
    drag('Cursor', ROW_HEIGHT * 1.2)
    expect(names()).toEqual(['antigravity gemini', 'cursor-agent composer', 'codex gpt-5'])
    drag('Cursor', ROW_HEIGHT * 9)
    expect(names()).toEqual(['antigravity gemini', 'codex gpt-5', 'cursor-agent composer'])
  })

  it('changes nothing while an agent is held, nor when it is let go where it was', async () => {
    render(<Held />)
    await laidOut()
    const before = names()
    drag('Antigravity', ROW_HEIGHT / 4)
    expect(names()).toEqual(before)
    drag('Antigravity', ROW_HEIGHT * 3, 'held')
    expect(names()).toEqual(before)
    fireEvent.mouseUp(grip('Antigravity'), { button: 0 })
    expect(names()).toEqual(['codex gpt-5', 'cursor-agent composer', 'antigravity gemini'])
  })

  it('shows at each agent how it stands, what it did and what it used', async () => {
    render(<Held />)
    const [first, second, third] = rows().map((row) => within(row))
    expect(first!.getByText('Away')).toBeTruthy()
    expect(first!.getByText('Its plan is used up for now')).toBeTruthy()
    expect(second!.getByText('Works on round 5')).toBeTruthy()
    expect(second!.getByText(/^Second login/)).toBeTruthy()
    expect(second!.getByText('3 rounds · 11 attempts')).toBeTruthy()
    expect(second!.getByText('3m 12s')).toBeTruthy()
    expect(third!.getByText('Not used yet')).toBeTruthy()
    expect(third!.queryByText(/attempt/)).toBeNull()
    expect(
      third!.getByRole('button', { name: /^Spending limit of Cursor.*\$0\.00 of \$100$/ }),
    ).toBeTruthy()
    fireEvent.click(second!.getByRole('button', { name: '$39.00. Show cost details' }))
    expect(await screen.findByText('Used in this loop, at list price')).toBeTruthy()
    expect(screen.getByText('$38.85 of it has no details.')).toBeTruthy()
  })

  it('takes a limit in the row, and none of nothing', () => {
    render(<Held inForm />)
    press(/^Spending limit of Codex/)
    const field = screen.getByLabelText('Spending limit in dollars')
    fireEvent.change(field, { target: { value: '0' } })
    fireEvent.keyDown(field, { key: 'Enter' })
    expect(screen.getByText('Type an amount above $0.')).toBeTruthy()
    fireEvent.change(field, { target: { value: '120' } })
    fireEvent.keyDown(field, { key: 'Enter' })
    expect(screen.queryByLabelText('Spending limit in dollars')).toBeNull()
    expect(within(rows()[1]!).getByText(/^\$120/)).toBeTruthy()
  })

  it('closes the number again by the amount that opened it, and by Cancel', () => {
    render(<Held />)
    press(/^Spending limit of Codex/)
    press(/^Spending limit of Codex/)
    expect(screen.queryByLabelText('Spending limit in dollars')).toBeNull()
    openMenu('Codex')
    press(/^Turns per step/)
    expect(screen.getByLabelText('Turns per step')).toBeTruthy()
    press('Cancel')
    expect(screen.queryByLabelText('Turns per step')).toBeNull()
  })

  it('offers Try again at the agent that is away, and only there', async () => {
    render(<Held />)
    openMenu('Antigravity')
    press('Try again')
    expect(tryAgain).toHaveBeenCalledExactlyOnceWith(goalAgentDraftsOf(LIST)[0]!.id)
    await waitFor(() => expect(screen.queryByText('Try again')).toBeNull())
    openMenu('Codex')
    expect(screen.queryByText('Try again')).toBeNull()
  })

  it('puts an agent right with the limit of the other one on its login', () => {
    const cursor = LIST[2]!
    const beside = { ...cursor, model: 'fast', spendCapUsd: undefined }
    render(<Held agents={goalAgentDraftsOf([cursor, beside])} />)
    expect(screen.getByRole('alert').textContent).toContain('Needs a limit too')
    press('Use $100 here too')
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('has for one agent at a start nothing but itself and the way to add another', () => {
    const { turnLimit: _turns, ...usual } = goalAgentDraftsOf(LIST)[1]!
    render(<Held inForm agents={[usual]} />)
    expect(screen.queryByLabelText(/^(Move|More|Spending)/)).toBeNull()
    expect(screen.getByText('It takes over when the first cannot work.')).toBeTruthy()
    press('Add agent')
    expect(names()).toEqual(['codex gpt-5', 'cursor-agent composer'])
    openMenu('Cursor')
    press('Remove')
    expect(names()).toEqual(['codex gpt-5'])
  })
})
