import { describe, expect, it, vi } from 'vitest'
import type { GoalLoopView } from 'thefactory-tools/types'
import type { StartGoalLoopData } from '../headless/api/generated/types.gen'
import { FakeGoalLoops, type FakeGoalLoopsOptions } from './FakeGoalLoops'
import {
  FAKE_GOAL_ID,
  FAKE_GOAL_LOOP_ID as ID,
  FAKE_GOAL_LOOP_NOW,
  FAKE_GOAL_LOOP_SCENES,
} from './fixtures/goalLoopConstants'
import { FAKE_GROUP_ID, FAKE_PROJECT_ID } from './fixtures/projects'

const VIA = { decidedVia: 'web' } as const
type AgentsAsked = StartGoalLoopData['body']['agents']
const CODEX: AgentsAsked[number] = {
  runner: 'cli',
  cliTool: 'codex',
  cliModel: 'gpt-5.3-codex',
  cliCredentialId: 'cli-3',
}
const COMPOSER: AgentsAsked[number] = {
  runner: 'cli',
  cliTool: 'cursor-agent',
  cliModel: 'composer-2.5',
  cliCredentialId: 'cli-2',
}
const AGY: AgentsAsked[number] = {
  runner: 'cli',
  cliTool: 'antigravity',
  cliModel: 'gemini-4-hydrogen-medium',
  cliCredentialId: 'cli-4',
}
const startOf = (over: Partial<StartGoalLoopData['body']> = {}): StartGoalLoopData['body'] => ({
  ...VIA,
  projectId: FAKE_PROJECT_ID,
  goalId: FAKE_GOAL_ID,
  spendCapUsd: 250,
  agents: [{ runner: 'api' }],
  ...over,
})

const refuse = (status: number, message: string, extra?: Record<string, unknown>): never => {
  const at = extra?.agentAt
  throw new Error(`${status} ${message}${at === undefined ? '' : ` (agent ${at})`}`)
}

function loops(scene?: string, over: Partial<FakeGoalLoopsOptions> = {}) {
  const emit = vi.fn()
  const fake = new FakeGoalLoops({
    ...(scene ? { scene } : {}),
    now: () => FAKE_GOAL_LOOP_NOW,
    emit,
    ...over,
  })
  const loop = (): GoalLoopView => fake.read(FAKE_PROJECT_ID, refuse).loop!
  return { fake, emit, loop }
}

const paused = (loop: GoalLoopView) => loop.rounds.find((round) => round.paused)

describe('FakeGoalLoops', () => {
  it('starts waiting for a sign-off, or in the scene it is told, and refuses one it has not', () => {
    expect(loops().loop().waits?.kind).toBe('sign-off')
    expect(loops('budget').loop().state).toBe('budget')
    expect(() => loops('nope')).toThrow(/no goal loop scene 'nope'.*needs-pasted/)
  })

  it('goes into every scene on request, and says so on the socket', () => {
    const { fake, emit } = loops()
    for (const scene of FAKE_GOAL_LOOP_SCENES) {
      const answer = fake.show(scene, refuse)
      expect(fake.scenes().scene).toBe(scene)
      expect(emit).toHaveBeenLastCalledWith('goal:loop-update', answer)
      expect(fake.read(FAKE_PROJECT_ID, refuse)).toBe(answer)
    }
    expect(() => fake.show('nope', refuse)).toThrow(/^404 /)
    expect(() => fake.show(undefined, refuse)).toThrow(/^404 /)
  })

  it('has no goal on another project, and none for a group', () => {
    const { fake } = loops()
    expect(fake.read('thefactory-ui', refuse)).toEqual({ projectId: 'thefactory-ui', goals: [] })
    expect(() => fake.read(FAKE_GROUP_ID, refuse)).toThrow(/^400 Goals for groups come later/)
    expect(() => fake.read('nope', refuse)).toThrow('404 There is no project nope.')
  })

  it('approves the measured commit only, and goes on with the next round in a new batch', () => {
    const { fake, loop } = loops()
    const { commit } = loop().waits!.signOff!.confirmation
    expect(() => fake.signOff(ID, { ...VIA, choice: 'approve', commit: 'x' }, refuse)).toThrow(
      /^409 /,
    )
    fake.signOff(ID, { ...VIA, choice: 'approve', commit }, refuse)
    expect(loop()).toMatchObject({ state: 'working', now: 12, live: { round: 16, step: 'Build' } })
    expect(loop()).not.toHaveProperty('waits')
    expect(loop().rounds.at(-1)).toMatchObject({ n: 16, batch: 4, broughtIn: false })
    for (const round of loop().rounds) expect(round.broughtIn).toBe(round.result === 'kept')
    expect(() => fake.signOff(ID, { ...VIA, choice: 'approve', commit }, refuse)).toThrow(/^409 /)
  })

  it('takes a rejected batch off, and only that one', () => {
    const { fake, loop } = loops()
    const { commit } = loop().waits!.signOff!.confirmation
    fake.signOff(ID, { ...VIA, choice: 'reject', note: 'Wrong direction', commit }, refuse)
    expect(loop()).toMatchObject({ state: 'working', now: 19 })
    expect(loop().rounds.filter((round) => round.result === 'kept')).toHaveLength(5)
    expect(loop().rounds[14]).toMatchObject({
      result: 'dropped',
      why: 'rejected by you: Wrong direction',
    })
    expect(loop().rounds.at(-1)).toMatchObject({ before: 19 })
  })

  it('stops with the round at work kept, and starts again with that round at that step', () => {
    let now = FAKE_GOAL_LOOP_NOW
    const { fake, loop } = loops('working', { now: () => now })
    const { costUsd } = loop().live!
    fake.stop(ID, refuse)
    expect(loop()).toMatchObject({ state: 'stopped', now: 12, line: 'Stopped by you' })
    for (const part of ['live', 'work', 'signOffIn']) expect(loop()).not.toHaveProperty(part)
    expect(paused(loop())).toMatchObject({ n: 16, costUsd, paused: { cause: 'stopped' } })
    expect(paused(loop())!.steps.map(({ state }) => state)).toEqual([
      'done',
      'done',
      'done',
      'paused',
      'off',
    ])
    expect(() => fake.stop(ID, refuse)).toThrow(/^409 /)
    now += 60_000
    fake.revive(ID, refuse)
    expect(loop()).toMatchObject({ state: 'working', live: { round: 16, step: 'Measure' } })
    expect(loop().live).toMatchObject({ costUsd, since: now })
    expect(loop().rounds).toHaveLength(16)
    expect(paused(loop())).toBeUndefined()
    expect(() => fake.revive(ID, refuse)).toThrow(/^409 /)
  })

  it('waits for the same thing again once a waiting loop was stopped and started', () => {
    for (const scene of ['needs', 'budget', 'budget-between', 'needs-paused', 'not-confirmed']) {
      const { fake, loop } = loops(scene)
      const before = loop()
      fake.stop(ID, refuse)
      expect(loop()).not.toHaveProperty('waits')
      fake.revive(ID, refuse)
      expect(loop()).toEqual(before)
    }
  })

  it('goes on after a fault with the same round, and after a changed project without the batch', () => {
    const fault = loops('host-fault')
    fault.fake.goOn(ID, refuse)
    expect(fault.loop()).toMatchObject({ state: 'working', live: { round: 16, step: 'Measure' } })
    expect(fault.loop().rounds).toHaveLength(16)
    expect(fault.loop().spentUsd).toBeCloseTo(loops('host-fault').loop().spentUsd)

    expect(fault.loop().rounds[15]!.startedAt).toBe(
      loops('host-fault').loop().rounds[15]!.startedAt,
    )

    const notStarted = loops('not-started')
    notStarted.fake.goOn(ID, refuse)
    expect(notStarted.loop()).toMatchObject({
      state: 'working',
      live: { round: 16, step: 'Build' },
    })
    expect(notStarted.loop().rounds.at(-1)!.batch).toBe(3)

    const behind = loops('checkout-behind')
    behind.fake.goOn(ID, refuse)
    expect(behind.loop()).toMatchObject({ state: 'working', now: 12 })
    expect(behind.loop().rounds.at(-1)!.batch).toBe(4)

    const moved = loops('not-confirmed')
    const { rounds } = moved.loop()
    moved.fake.goOn(ID, refuse)
    expect(moved.loop()).toMatchObject({ state: 'working', now: 19 })
    expect(moved.loop().rounds.slice(0, -1)).toEqual(rounds)
    expect(() => loops('needs').fake.goOn(ID, refuse)).toThrow(/^409 /)
  })

  it('goes on with the same round once any budget is left, and refuses to raise it by nothing', () => {
    const { fake, loop } = loops('budget')
    const { costUsd } = paused(loop())!
    expect(() => fake.raise(ID, { ...VIA, byUsd: 0 }, refuse)).toThrow(/^400 /)
    fake.raise(ID, { ...VIA, byUsd: 0.1 }, refuse)
    expect(loop()).toMatchObject({ state: 'budget', budgetUsd: 270.1 })
    expect(paused(loop())!.n).toBe(16)
    fake.raise(ID, { ...VIA, byUsd: 1 }, refuse)
    expect(loop()).toMatchObject({ state: 'working', budgetUsd: 271.1 })
    expect(loop().live).toMatchObject({ round: 16, step: 'Review', costUsd })
    const between = loops('budget-between')
    between.fake.raise(ID, { ...VIA, byUsd: 1 }, refuse)
    expect(between.loop()).toMatchObject({ state: 'working', live: { round: 16, step: 'Build' } })
    const waiting = loops('needs')
    waiting.fake.raise(ID, { ...VIA, byUsd: 250 }, refuse)
    expect(waiting.loop()).toMatchObject({ state: 'needs', budgetUsd: 750 })
    const over = loops('stopped')
    expect(() => over.fake.raise(ID, { ...VIA, byUsd: 250 }, refuse)).toThrow(/^409 /)
  })

  it('spends a budget to its end, then waits for more with the round kept', () => {
    let now = FAKE_GOAL_LOOP_NOW
    const { fake, loop } = loops('budget', { now: () => now })
    fake.raise(ID, { ...VIA, byUsd: 1 }, refuse)
    now += 2 * 60_000
    expect(loop()).toMatchObject({ state: 'budget', waits: { kind: 'budget', round: 16 } })
    expect(paused(loop())).toMatchObject({ n: 16, paused: { cause: 'spent' } })
    expect(loop().spentUsd).toBeGreaterThanOrEqual(loop().budgetUsd)
    fake.raise(ID, { ...VIA, byUsd: 250 }, refuse)
    expect(loop()).toMatchObject({ state: 'working', live: { round: 16, step: 'Review' } })
  })

  it('has a paused round go on after an approval, and ends it with a rejection', () => {
    const decide = (choice: 'approve' | 'reject') => {
      const { fake, loop } = loops('needs-paused')
      const { commit } = loop().waits!.signOff!.confirmation
      expect(loop().waits).toMatchObject({ round: 16, signOff: { paused: 16 } })
      fake.raise(ID, { ...VIA, byUsd: 100 }, refuse)
      fake.signOff(ID, { ...VIA, choice, commit }, refuse)
      return loop()
    }
    expect(decide('approve')).toMatchObject({ state: 'working', live: { round: 16 } })
    const rejected = decide('reject')
    expect(rejected.live!.round).toBe(17)
    expect(rejected.rounds[15]).toMatchObject({ result: 'void', cause: 'rejected' })
  })

  it('starts a goal it has, one loop at a time, with any budget', () => {
    const { fake, loop } = loops('none')
    const refused = (over: Partial<StartGoalLoopData['body']>) =>
      expect(() => fake.start(startOf(over), refuse))
    refused({ projectId: FAKE_GROUP_ID }).toThrow(/^400 Goals for groups come later/)
    refused({ projectId: 'nope' }).toThrow(/^404 /)
    refused({ projectId: 'thefactory-ui' }).toThrow(/^404 There is no approved goal/)
    refused({ goalId: 'x' }).toThrow(/^404 There is no approved goal/)
    refused({ spendCapUsd: 0 }).toThrow('400 The budget has to be more than $0.')
    fake.start(startOf(), refuse)
    expect(loop()).toMatchObject({
      state: 'working',
      budgetUsd: 250,
      work: { at: 'start', steps: [{ name: 'install', state: 'now' }, { name: 'read-base' }] },
    })
    for (const part of ['start', 'now', 'live']) expect(loop()).not.toHaveProperty(part)
    expect(loop()).not.toHaveProperty('look')
    refused({}).toThrow(/^409 /)
    refused({ spendCapUsd: 0 }).toThrow(/^400 /)
    fake.stop(loop().id, refuse)
    const stopped = loop().id
    expect(loop().agent).toMatchObject({ runner: 'api' })
    fake.start(startOf({ agents: [CODEX] }), refuse)
    expect(loop().id).not.toBe(stopped)
    expect(loop().agent).toEqual({ runner: 'cli', cli: 'codex', model: 'gpt-5.3-codex' })
  })

  it('starts on a whole list, and refuses it for one agent of it, naming its place', () => {
    const { fake, loop } = loops('none')
    const refused = (...agents: AgentsAsked) =>
      expect(() => fake.start(startOf({ agents }), refuse))
    const mini = { ...CODEX, cliModel: 'gpt-5.3-codex-mini' }
    refused().toThrow('400 A loop needs at least one agent.')
    refused({ ...COMPOSER, cliModel: 'composer-preview' }).toThrow(
      '400 composer-preview has no list price, so the budget could not hold it. Pick one that has, for example composer-2.5. (agent 0)',
    )
    refused(CODEX, { ...COMPOSER, cliModel: 'auto' }).toThrow(
      '400 Agent 2 of the list: auto chooses between models as it runs',
    )
    refused(CODEX, CODEX).toThrow(/^400 Codex .* is in the list twice.*\(agent 1\)$/)
    refused({ ...CODEX, spendCapUsd: 0 }).toThrow(
      /^400 The limit of Codex .* more than \$0\. \(agent 0\)$/,
    )
    refused({ ...CODEX, spendCapUsd: 90 }, mini).toThrow(/^400 .*needs a limit.*\(agent 1\)$/)
    refused({ ...CODEX, cliCredentialId: undefined }, COMPOSER).toThrow(
      /^400 Agent 1 of the list: Codex .* can work on more than one login.*\(agent 0\)$/,
    )
    fake.start(startOf({ agents: [{ ...COMPOSER, spendCapUsd: 90 }, CODEX] }), refuse)
    expect(loop().agents).toMatchObject([
      { cli: 'cursor-agent', authCredentialId: 'cli-2', spendCapUsd: 90, spentUsd: 0 },
      { cli: 'codex', turnLimit: { limitTurns: true, maxTurns: 200 } },
    ])
    expect(loop().agent.cli).toBe('cursor-agent')
  })

  it('takes another list for the next round, an agent that is away still away in it', () => {
    const { fake, loop } = loops('agents')
    const [first, second] = loop().agents
    expect(loop().live?.agentAt).toBe(1)
    const save = (agents: AgentsAsked, lastRead = loop().agents) =>
      fake.setAgents(ID, { ...VIA, agents, lastRead }, refuse)
    save([CODEX, { ...AGY, effort: 'high' }])
    expect(loop().agents).toMatchObject([
      { cli: 'codex', spentUsd: second!.spentUsd },
      { cli: 'antigravity', away: first!.away },
    ])
    expect(loop().live).toMatchObject({ round: 16, agentAt: 0 })
    expect(() => save([CODEX], [first!])).toThrow(/^409 The agents of this loop are no longer/)
    save([COMPOSER])
    expect(loop().live).not.toHaveProperty('agentAt')
    expect(loop().work?.agent?.name).toBe(second!.name)
    save([AGY])
    expect(loop().agents[0]).not.toHaveProperty('away')
  })

  it('goes on from a wait for its agents only when one of the new list can work', () => {
    const { fake, loop } = loops('agents-away')
    const { since } = loop().waits!
    const save = (agents: AgentsAsked) =>
      fake.setAgents(ID, { ...VIA, agents, lastRead: loop().agents }, refuse)
    save([AGY])
    expect(loop()).toMatchObject({ state: 'needs', waits: { since, forAgent: true } })
    expect(loop().waits?.changedAt).toEqual(expect.any(Number))
    save([AGY, { runner: 'api' }])
    expect(loop()).toMatchObject({ state: 'working', live: { round: 16, agentAt: 1 } })
    expect(loop().agents[0]).toHaveProperty('away')
    expect(loop().rounds[15]).toMatchObject({
      agent: { runner: 'api' },
      earlier: [{ agent: { cli: 'antigravity' }, costUsd: expect.any(Number) }],
    })
  })

  it('tries one agent again, and leaves the others and the list alone', () => {
    const { fake, loop } = loops('agents-away')
    const { agents } = loop()
    const tryAt = (agentAt: number, lastRead = loop().agents) =>
      fake.tryAgain(ID, { ...VIA, agentAt, lastRead }, refuse)
    expect(() => tryAt(9)).toThrow(/^400 There is no agent at this place/)
    expect(() => tryAt(0, agents.slice(1))).toThrow(/^409 The agents of this loop/)
    tryAt(1)
    expect(loop()).toMatchObject({ state: 'working', live: { agentAt: 1 } })
    expect(loop().agents.map((agent) => 'away' in agent)).toEqual([true, false, true])
    const before = loop()
    tryAt(1)
    expect(loop()).toEqual(before)
  })

  it('leaves an agent away through a stop and a new start, and tries all again on Go on', () => {
    const { fake, loop } = loops('agents')
    fake.stop(ID, refuse)
    fake.revive(ID, refuse)
    expect(loop().agents[0]).toHaveProperty('away')
    expect(loop().live?.agentAt).toBe(1)
    const away = loops('agents-away')
    away.fake.goOn(ID, refuse)
    expect(away.loop().agents.some((agent) => 'away' in agent)).toBe(false)
  })

  it('reaches the target when the approved change is there', () => {
    const { fake, loop } = loops('needs')
    const { commit } = loop().waits!.signOff!.confirmation
    loop().waits!.signOff!.after = 0
    fake.signOff(ID, { ...VIA, choice: 'approve', commit }, refuse)
    expect(loop()).toMatchObject({ state: 'reached', line: 'Target reached' })
  })

  it('notes a look at the present number, and refuses a loop it does not hold', () => {
    const { fake, loop } = loops()
    fake.look(ID, refuse)
    expect(loop().look).toEqual({ at: FAKE_GOAL_LOOP_NOW, value: 12 })
    for (const act of [
      () => fake.look('x', refuse),
      () => fake.stop('x', refuse),
      () => fake.revive('x', refuse),
      () => fake.goOn('x', refuse),
      () => fake.setAgents('x', { ...VIA, agents: [CODEX], lastRead: [] }, refuse),
      () => fake.tryAgain('x', { ...VIA, agentAt: 0, lastRead: [] }, refuse),
      () => fake.raise('x', { ...VIA, byUsd: 250 }, refuse),
      () => fake.signOff('x', { ...VIA, choice: 'approve', commit: 'c' }, refuse),
    ])
      expect(act).toThrow(/^404 /)
  })

  it('goes on with the clock, and says so on the socket only when something changed', () => {
    let now = FAKE_GOAL_LOOP_NOW
    const { fake, emit, loop } = loops('building', { now: () => now })
    fake.tick()
    expect(emit).not.toHaveBeenCalled()
    now += 60_000
    fake.tick()
    expect(emit).toHaveBeenCalledTimes(1)
    expect(emit).toHaveBeenLastCalledWith('goal:loop-update', fake.read(FAKE_PROJECT_ID, refuse))
    expect(loop().work!.agent!.turn).toBe(19)
    now += 60_000
    expect(loop().work!.agent!.turn).toBe(21)
  })

  it('moves by itself only when it is told how often', () => {
    vi.useFakeTimers()
    try {
      let now = FAKE_GOAL_LOOP_NOW
      const still = loops('building', { now: () => now })
      const ticking = loops('building', { now: () => now, tickMs: 3000 })
      now += 60_000
      vi.advanceTimersByTime(3000)
      expect(still.emit).not.toHaveBeenCalled()
      expect(ticking.emit).toHaveBeenCalledTimes(1)
    } finally {
      vi.clearAllTimers()
      vi.useRealTimers()
    }
  })

  it('has a run for the round at work only', () => {
    expect(loops('working').fake.run()).toMatchObject({ goalRound: { round: 16 } })
    expect(loops('needs').fake.run()).toBeUndefined()
    expect(loops('none').fake.run()).toBeUndefined()
  })
})
