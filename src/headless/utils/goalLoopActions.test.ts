import { describe, expect, it } from 'vitest'
import type { GoalLoopView } from 'thefactory-tools/types'
import { applyGoalLoopAction, goalLoopActionWaits, sameGoalLoopAction } from './goalLoopActions'
import type { GoalLoopAction } from './goalLoopViewTypes'
import { goalAgentDraftsOf } from './goalLoopAgents'
import {
  GOAL_API_AGENT,
  GOAL_LIVE,
  GOAL_NOW,
  goalAgent,
  goalLoop,
  goalLoopAtSignOff,
  goalLoopAtWork,
  goalTally,
} from './testUtils/goalLoopFakes'

const loopId = 'loop-1'
const after = (loop: GoalLoopView, action: GoalLoopAction) =>
  applyGoalLoopAction(loop, action, GOAL_NOW)
const resultOf = (loop: GoalLoopView, n: number) => loop.rounds.find((r) => r.n === n)

const signOff = (over: Partial<Extract<GoalLoopAction, { kind: 'sign-off' }>> = {}) =>
  ({ kind: 'sign-off', loopId, choice: 'approve', commit: 'whole1', ...over }) as const

describe('an action shown before the backend answered', () => {
  it('stop keeps the round at work where it stands, and everything kept', () => {
    const next = after(goalLoopAtWork(), { kind: 'stop', loopId })
    expect(next).toMatchObject({ state: 'stopped', line: 'Stopped by you', now: 15 })
    expect(next).not.toHaveProperty('live')
    expect(resultOf(next, 5)).toMatchObject({ result: undefined, paused: { cause: 'stopped' } })
    expect(resultOf(next, 3)!.result).toBe('kept')
  })

  it('leaves nothing at work that the action ended, and shows an approval on its way in', () => {
    const work = { at: 'sign-off', steps: [] } as const
    const facts = { work: { ...work, steps: [] }, signOffIn: { kept: 1, rounds: 4 } }
    const stopped = after(goalLoopAtWork(facts), { kind: 'stop', loopId })
    for (const part of ['work', 'signOffIn']) expect(stopped).not.toHaveProperty(part)
    const asked = goalLoopAtSignOff({ work: facts.work })
    expect(after(asked, signOff()).work).toEqual({ at: 'bring-in', since: GOAL_NOW, steps: [] })
    expect(after(asked, signOff({ choice: 'reject' }))).not.toHaveProperty('work')
  })

  it('stop takes a waiting loop’s question away, and leaves an ended one alone', () => {
    expect(after(goalLoopAtSignOff(), { kind: 'stop', loopId })).not.toHaveProperty('waits')
    const reached = goalLoop({ state: 'reached' })
    expect(after(reached, { kind: 'stop', loopId })).toBe(reached)
  })

  it('start again works on an ended loop only', () => {
    const revive = { kind: 'revive', loopId } as const
    const next = after(goalLoop({ state: 'stopped', line: 'Stopped by you' }), revive)
    expect(next.state).toBe('working')
    expect(next).not.toHaveProperty('line')
    expect(after(goalLoop({ state: 'ended' }), revive).state).toBe('working')
    const waiting = goalLoopAtSignOff()
    expect(after(waiting, revive)).toBe(waiting)
  })

  it('a larger budget sends a waiting loop on, and is never added twice', () => {
    const add = { kind: 'budget', loopId, byUsd: 250, toUsd: 450 } as const
    const waits = { kind: 'budget', text: 'x', since: 0 } as const
    const next = after(goalLoop({ state: 'budget', waits }), add)
    expect(next).toMatchObject({ state: 'working', budgetUsd: 450 })
    expect(next).not.toHaveProperty('waits')
    expect(after(next, add)).toBe(next)
    expect(after(goalLoopAtSignOff(), add)).toMatchObject({ state: 'needs', budgetUsd: 450 })
  })

  it('go on changes no result: what no longer held was taken off when that was found', () => {
    const goOn = { kind: 'go-on', loopId } as const
    for (const kind of ['host-fault', 'not-confirmed'] as const) {
      const loop = goalLoop({ state: 'needs', line: 'x', waits: { kind, text: 'x', since: 0 } })
      const next = after(loop, goOn)
      expect(next).toMatchObject({ state: 'working', now: 15, rounds: loop.rounds })
      expect(next).not.toHaveProperty('waits')
      expect(next).not.toHaveProperty('line')
    }
    for (const loop of [goalLoopAtWork(), goalLoopAtSignOff()]) expect(after(loop, goOn)).toBe(loop)
  })

  it('approve goes on, or reaches the target, with what was signed off in the project', () => {
    const next = after(goalLoopAtSignOff(), signOff())
    expect(next).toMatchObject({ state: 'working', now: 15 })
    expect(next.rounds.map((round) => round.broughtIn)).toEqual([true, false, true, false])
    expect(after(goalLoopAtSignOff({ target: 15 }), signOff()).state).toBe('reached')
  })

  it('reject takes the kept rounds off and the number back', () => {
    const next = after(goalLoopAtSignOff(), signOff({ choice: 'reject', note: 'Wrong direction' }))
    expect(next).toMatchObject({ state: 'working', now: 17 })
    expect(resultOf(next, 3)).toMatchObject({
      result: 'dropped',
      why: 'rejected by you: Wrong direction',
      broughtIn: false,
    })
    const wordless = after(goalLoopAtSignOff(), signOff({ choice: 'reject' }))
    expect(resultOf(wordless, 3)!.why).toBe('rejected by you')
  })

  it('never decides another commit, or another loop', () => {
    const loop = goalLoopAtSignOff()
    expect(after(loop, signOff({ commit: 'other' }))).toBe(loop)
    expect(after(loop, signOff({ loopId: 'other' }))).toBe(loop)
    const working = goalLoopAtWork()
    expect(after(working, signOff())).toBe(working)
  })

  it('tells two actions apart by what they do and to which loop', () => {
    const stop = { kind: 'stop', loopId } as const
    expect(sameGoalLoopAction(stop, { ...stop })).toBe(true)
    expect(sameGoalLoopAction(stop, { kind: 'revive', loopId })).toBe(false)
    expect(sameGoalLoopAction(stop, { kind: 'stop', loopId: 'other' })).toBe(false)
  })

  it('lets only stop and start again wait for each other', () => {
    expect(goalLoopActionWaits({ kind: 'stop', loopId })).toBe(true)
    expect(goalLoopActionWaits({ kind: 'revive', loopId })).toBe(true)
    expect(goalLoopActionWaits({ kind: 'go-on', loopId })).toBe(false)
    expect(goalLoopActionWaits(signOff())).toBe(false)
  })
})

describe('another list of agents, and one agent tried again', () => {
  const until = GOAL_NOW + 1000
  const away = { why: 'its plan is used up for now', failure: 'quota-exceeded' } as const
  const FIRST = goalAgent({ cli: 'antigravity', model: 'gemini', away: { ...away, until } })
  const SECOND = goalAgent({ away })
  const agents = [FIRST, SECOND]
  const forAgent = { kind: 'host-fault', text: 'x', since: 0, forAgent: true, until } as const
  const waiting = goalLoop({ state: 'needs', line: 'x', agents, waits: forAgent })
  const save = (rows: readonly (typeof FIRST)[]) =>
    ({ kind: 'agents', loopId, rows: goalAgentDraftsOf(rows) }) as const

  it('has a waiting loop go on only where one of the list can work', () => {
    expect(after(waiting, save([GOAL_API_AGENT, FIRST]))).toMatchObject({ state: 'working' })
    expect(after(waiting, save([GOAL_API_AGENT, FIRST]))).not.toHaveProperty('waits')
    const still = after(waiting, save([SECOND]))
    expect(still).toMatchObject({ state: 'needs', waits: { since: 0, forAgent: true } })
    expect(still.waits).not.toHaveProperty('until')
    expect(still.waits?.text).toContain('its plan is used up for now')
    expect(after(waiting, save([SECOND, FIRST])).waits?.until).toBe(until)
  })

  it('keeps what each agent of the list did, and claims nothing for another model', () => {
    const did = goalTally({ rounds: [1, 2] })
    const loop = goalLoopAtWork({ agents: [goalAgent({ tally: did }), GOAL_API_AGENT] })
    const mini = goalAgent({ model: 'mini' })
    const next = after(loop, save([mini, goalAgent({ spendCapUsd: 90 })]))
    expect(next.agents.map(({ tally }) => tally)).toEqual([undefined, did])
  })

  it('names each agent, what it used, and that a limit is used up', () => {
    const loop = goalLoopAtWork({
      agents: [goalAgent({ spentUsd: 44 }), GOAL_API_AGENT],
      live: { ...GOAL_LIVE, agentAt: 0 },
    })
    const mini = goalAgent({ model: 'mini', spendCapUsd: 40 })
    const next = after(loop, save([GOAL_API_AGENT, mini]))
    expect(next.agents).toMatchObject([
      { name: 'API · claude-opus-5-5', spentUsd: 0 },
      { name: 'Codex · mini', spentUsd: 44, away: { why: expect.stringContaining('$40') } },
    ])
    expect(next.agents[1]?.away).not.toHaveProperty('failure')
    expect(next.live?.agentAt).toBeUndefined()
    expect(after(next, save([GOAL_API_AGENT, mini]))).toEqual(next)
  })

  it('ends the absence of that one agent, and a wait for it', () => {
    const tried = after(waiting, { kind: 'try-again', loopId, agent: SECOND })
    expect(tried).toMatchObject({ state: 'working', agents: [{ away: { until } }, {}] })
    expect(tried.agents[1]).not.toHaveProperty('away')
    const working = goalLoopAtWork({ agents })
    expect(after(working, { kind: 'try-again', loopId, agent: SECOND }).live).toEqual(working.live)
    const other = { kind: 'try-again', loopId, agent: GOAL_API_AGENT } as const
    expect(after(working, other)).toBe(working)
  })

  it('Go on tries every one of them again', () => {
    const next = after(waiting, { kind: 'go-on', loopId })
    expect(next.agents.some((agent) => 'away' in agent)).toBe(false)
  })

  it('is the same try for the same agent only, and a save is never sent for another', () => {
    const tried = (agent: typeof FIRST) => ({ kind: 'try-again', loopId, agent }) as const
    expect(sameGoalLoopAction(tried(FIRST), tried({ ...FIRST }))).toBe(true)
    expect(sameGoalLoopAction(tried(FIRST), tried(SECOND))).toBe(false)
    expect(sameGoalLoopAction(save([FIRST]), save([FIRST]))).toBe(false)
  })
})
