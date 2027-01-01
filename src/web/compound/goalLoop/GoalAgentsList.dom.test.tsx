import {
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
import GoalAgentsList from './GoalAgentsList'

afterEach(cleanup)

const LIST = [
  goalAgent({
    cli: 'antigravity',
    model: 'gemini',
    away: { why: 'its plan is used up for now', failure: 'quota-exceeded' },
    spentUsd: 0.1,
    tally: goalTally({ attempts: 1, usedUsd: 0.1 }),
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
const submit = vi.fn()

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
    <form
      onSubmit={(e) => {
        e.preventDefault()
        submit()
      }}
    >
      <GoalAgentsList list={list} inForm={inForm} />
    </form>
  )
}

const rows = () => screen.getAllByRole('listitem')
const names = () => rows().map((row) => row.querySelector('b')?.textContent)
const grip = (name: string) => screen.getByRole('button', { name: new RegExp(`^Move ${name}`) })
const menu = (name: string, item: string) => {
  fireEvent.click(screen.getByRole('button', { name: new RegExp(`^More for ${name}`) }))
  fireEvent.click(screen.getByRole('menuitem', { name: new RegExp(`^${item}`) }))
}

describe('the list of agents', () => {
  it('moves an agent by the arrow keys, and keeps the focus on it', () => {
    render(<Held />)
    const held = grip('Cursor')
    held.focus()
    fireEvent.keyDown(held, { key: 'ArrowUp' })
    fireEvent.keyDown(held, { key: 'ArrowUp' })
    fireEvent.keyDown(held, { key: 'ArrowUp' })
    expect(names()).toEqual(['Cursor · composer', 'Antigravity · gemini', 'Codex · gpt-5'])
    expect(document.activeElement).toBe(grip('Cursor'))
    expect(document.activeElement?.getAttribute('aria-label')).toBe(
      'Move Cursor · composer. Number 1 of 3',
    )
  })

  it('moves an agent beside the one it is dropped on', () => {
    render(<Held />)
    const [first, , third] = rows()
    vi.spyOn(first!, 'getBoundingClientRect').mockReturnValue({ top: 0, height: 80 } as DOMRect)
    const dataTransfer = { setData: vi.fn() }
    fireEvent.mouseDown(grip('Cursor'))
    fireEvent.dragStart(third!, { dataTransfer })
    const over = createEvent.dragOver(first!, { dataTransfer })
    Object.defineProperty(over, 'clientY', { value: 10 })
    fireEvent(first!, over)
    fireEvent.drop(first!, { dataTransfer })
    expect(names()).toEqual(['Cursor · composer', 'Antigravity · gemini', 'Codex · gpt-5'])
  })

  it('takes a limit in the row by Enter, without sending the form it stands in', () => {
    render(<Held inForm />)
    fireEvent.click(screen.getByRole('button', { name: /^Spending limit of Codex/ }))
    const field = screen.getByLabelText('Spending limit in dollars')
    expect(document.activeElement).toBe(field)
    fireEvent.change(field, { target: { value: '0' } })
    fireEvent.keyDown(field, { key: 'Enter' })
    expect(screen.getByText('Type an amount above $0.')).toBeTruthy()
    fireEvent.change(field, { target: { value: '120' } })
    fireEvent.keyDown(field, { key: 'Enter' })
    expect(screen.queryByLabelText('Spending limit in dollars')).toBeNull()
    expect(within(rows()[1]!).getByText('$120')).toBeTruthy()
    expect(submit).not.toHaveBeenCalled()
  })

  it('closes a number by Escape, and leaves the panel around it open', () => {
    const onWindow = vi.fn()
    window.addEventListener('keydown', onWindow)
    render(<Held />)
    menu('Codex', 'Turns per step')
    fireEvent.keyDown(screen.getByLabelText('Turns per step'), { key: 'Escape' })
    expect(screen.queryByLabelText('Turns per step')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: /^More for Codex/ }))
    fireEvent.keyDown(screen.getByRole('menu'), { key: 'Escape' })
    expect(screen.queryByRole('menu')).toBeNull()
    expect(onWindow).not.toHaveBeenCalled()
    window.removeEventListener('keydown', onWindow)
  })

  it('shows what each agent did, and where its time and its cost went', async () => {
    render(<Held />)
    const [first, second, third] = rows().map((row) => within(row))
    expect(first!.getByText('Round 1 · 1 attempt')).toBeTruthy()
    expect(first!.getByText('$0.10')).toBeTruthy()
    expect(second!.getByText('3 rounds · 11 attempts')).toBeTruthy()
    expect(third!.getByText('Not used yet')).toBeTruthy()
    expect(third!.queryByText(/attempt/)).toBeNull()
    expect(third!.getByText('$0.00')).toBeTruthy()
    fireEvent.click(second!.getByText('3m 12s'))
    expect((await screen.findByRole('tooltip')).textContent).toMatch(
      /Worked in this loop.*Agent thinking.*Bash ×31/,
    )
    fireEvent.click(second!.getByText('$39.00'))
    await waitFor(() =>
      expect(screen.getAllByRole('tooltip').at(-1)!.textContent).toMatch(
        /Used in this loop, at list price\$38\.85 of it has no details\./,
      ),
    )
  })

  it('offers Try again at the agent that is away, and only there', () => {
    render(<Held />)
    menu('Antigravity', 'Try again')
    expect(tryAgain).toHaveBeenCalledExactlyOnceWith(goalAgentDraftsOf(LIST)[0]!.id)
    fireEvent.click(screen.getByRole('button', { name: /^More for Codex/ }))
    expect(screen.queryByRole('menuitem', { name: 'Try again' })).toBeNull()
  })

  it('puts an agent right with the limit of the other one on its login', () => {
    const cursor = LIST[2]!
    const beside = { ...cursor, model: 'fast', spendCapUsd: undefined }
    render(<Held agents={goalAgentDraftsOf([cursor, beside])} />)
    expect(screen.getByRole('alert').textContent).toContain('Needs a limit too')
    fireEvent.click(screen.getByRole('button', { name: 'Use $100 here too' }))
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('has for one agent at a start nothing but itself and the way to add another', () => {
    const { turnLimit: _turns, ...usual } = goalAgentDraftsOf(LIST)[1]!
    render(<Held inForm agents={[usual]} />)
    expect(screen.queryByRole('button', { name: /^(Move|More|Spending)/ })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Add agent' }))
    expect(names()).toEqual(['Codex · gpt-5', 'Cursor · composer'])
    menu('Cursor', 'Remove')
    expect(names()).toEqual(['Codex · gpt-5'])
  })
})
