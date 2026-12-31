import { describe, expect, it } from 'vitest'
import { GOAL_LOOP_TEXT } from 'thefactory-tools/constants'
import type { GoalAgentView, GoalLoopView, GoalRoundPause } from 'thefactory-tools/types'
import { applyGoalLoopAction } from './goalLoopActions'
import { goalAgentDraftsOf, goalAgentRows, goalAgentsFoot, withGoalAgents } from './goalLoopAgents'
import { goalLoopChart, goalLoopChartLayout } from './goalLoopChart'
import { goalClock } from './goalLoopFormat'
import { goalRoundPauseLine } from './goalLoopPaused'
import {
  goalLoopDashboard,
  goalLoopNavState,
  goalRoundPanel,
  goalRoundRows,
  goalSignOffPanel,
} from './goalLoopView'
import { GOAL_LOOP_CHART_PAUSE_GAP } from './goalLoopViewConstants'
import type { GoalLoopAction } from './goalLoopViewTypes'
import { goalLoopWork } from './goalLoopWork'
import {
  GOAL_API_AGENT,
  GOAL_LIVE,
  GOAL_NOW,
  GOAL_ROUNDS,
  goalAgent,
  goalAnswer,
  goalAt,
  goalLoop,
  goalLoopAtSignOff,
  goalLoopAtWork,
  goalLoopPaused,
  goalRound,
} from './testUtils/goalLoopFakes'

const loopId = 'loop-1'
const page = (loop: GoalLoopView, stopAsked = false) =>
  goalLoopDashboard(loop, { now: GOAL_NOW, look: loop.look, stopAsked })
const after = (loop: GoalLoopView, action: GoalLoopAction) =>
  applyGoalLoopAction(loop, action, GOAL_NOW)
const roundOf = (loop: GoalLoopView, n = 5) => loop.rounds.find((round) => round.n === n)!
const pause = (cause: GoalRoundPause['cause'], why: string): { paused: GoalRoundPause } => ({
  paused: { cause, why, since: goalAt(59) },
})
const fault = (over: Partial<NonNullable<GoalLoopView['waits']>> = {}) =>
  goalLoopPaused(
    {
      state: 'needs',
      spentUsd: 58,
      waits: { kind: 'host-fault', text: 'x', since: goalAt(59), round: 5, ...over },
    },
    { step: 'Build', ...pause('agent', 'its agent could not go on') },
  )
/** The kept round 3 at its sign-off, with round 5 of the same batch standing still beside it. */
const besideSignOff = (over: Partial<GoalLoopView> = {}) => {
  const asked = goalLoopAtSignOff()
  return goalLoopPaused(
    {
      state: 'needs',
      waits: { ...asked.waits!, round: 5, signOff: { ...asked.waits!.signOff!, paused: 5 } },
      work: { at: 'sign-off', since: goalAt(55), steps: [] },
      ...over,
    },
    { batch: 2 },
  )
}

describe('a spent budget', () => {
  it('says where its round stands, and that it goes on from there', () => {
    expect(page(goalLoopPaused()).banner).toMatchObject({
      title: 'The budget is spent',
      body: '$200.00 of $200. Round 5 stopped at Review and goes on from there once you add budget.',
      actions: [{ byUsd: 250 }, { byUsd: 500 }],
    })
  })

  it('speaks of the next round where none stands still', () => {
    expect(page(goalLoop({ state: 'budget', spentUsd: 200 })).banner!.body).toBe(
      '$200.00 of $200. The next round starts once you add budget.',
    )
  })
})

describe('“Working now” of a round that stands still', () => {
  const work = (loop: GoalLoopView) => goalLoopWork(loop, GOAL_NOW)!

  it('has its steps, the one it stands at open, what it used and the way to its process', () => {
    expect(work(goalLoopPaused())).toEqual({
      title: 'Round 5',
      tried: 'Try 5',
      line: 'Round 5 is paused at Review',
      mood: 'asks',
      rows: [
        { name: 'Build', state: 'done', stateLabel: 'Done' },
        { name: 'Checks', state: 'done', stateLabel: 'Done' },
        {
          name: 'Review',
          state: 'hold',
          stateLabel: 'Paused',
          time: '1h 00m',
          pill: 'Paused',
          detail: 'The budget is spent. It goes on from here once you add budget.',
        },
        { name: 'Measure', state: 'next', stateLabel: 'Not started' },
        { name: 'Verdict', state: 'next', stateLabel: 'Not started' },
      ],
      you: 'Now',
      cost: '$14.00',
      runId: 'run-5',
    })
    expect(page(goalLoopPaused())).not.toHaveProperty('quiet')
    expect(page(goalLoopPaused()).header.now).toEqual({
      text: 'Round 5 is paused at Review',
      tone: 'on_hold',
    })
  })

  it('waits for its agent at its own step, and never calls the round void', () => {
    const until = GOAL_NOW + 70 * 60_000
    const shown = work(fault({ forAgent: true, until, isTold: true, failure: 'quota-exceeded' }))
    const at = goalClock(until, GOAL_NOW)
    expect(shown).toMatchObject({
      title: 'Round 5',
      line: `Agent’s limit reached, goes on at ${at}`,
      mood: 'waits',
      you: 'Not now',
    })
    expect(shown.rows.map(({ state }) => state)).toEqual(['wait', 'next', 'next', 'next', 'next'])
    expect(shown.rows[0]).toMatchObject({
      name: 'Build',
      stateLabel: 'Paused',
      pill: 'Paused',
      time: '1h 10m left',
      detail: `Agent’s limit reached. It opens again at ${at}. The loop goes on by itself.`,
      usual: '1h 00m of 2h 10m',
    })
  })

  it('names why no agent can work, one that came no further with this round too', () => {
    const agents = [
      goalAgent({ away: { why: 'its sign-in is lost', failure: 'auth-expired' }, name: 'Codex' }),
      { ...GOAL_API_AGENT, name: 'API' },
    ]
    const loop = { ...fault({ forAgent: true }), agents }
    expect(work(loop)).toMatchObject({ line: 'No agent can work', mood: 'asks', you: 'Now' })
    expect(work(loop).rows[0]!.detail).toBe(
      'No agent can work. Codex: its sign-in is lost. API: it came no further with round 5.',
    )
    expect(page(loop).banner!.body).toBe(
      'Codex: its sign-in is lost. API: it came no further with round 5. Fix one of them, then press Go on. Round 5 stopped at Build and goes on from there.',
    )
  })

  it('says of a fault of the host what sends it on', () => {
    const { hostFault, kept } = GOAL_LOOP_TEXT.wait
    const text = `${hostFault('Docker is not running.')} ${kept(5, 'Measure')}`
    const loop = goalLoopPaused(
      {
        state: 'needs',
        spentUsd: 58,
        waits: { kind: 'host-fault', text, since: goalAt(59), round: 5 },
      },
      { step: 'Measure', ...pause('host-fault', text) },
    )
    expect(work(loop).rows[3]).toMatchObject({
      state: 'hold',
      detail: 'Docker is not running. It goes on from here once you press Go on.',
    })
    expect(page(loop).banner).toMatchObject({
      title: 'The last round could not be measured, twice',
      body: 'Docker is not running. Round 5 stopped at Measure and goes on from there.',
    })
    expect(goalRoundPanel(loop, 5)!.why).toBe('Docker is not running.')
  })

  it('goes on in a moment where nothing holds it up any more', () => {
    const going = goalLoopPaused({ state: 'working', waits: undefined, spentUsd: 58 })
    expect(work(going)).toMatchObject({ line: 'Round 5 is paused at Review', mood: 'waits' })
    expect(work(going).rows[2]).toMatchObject({
      state: 'wait',
      detail: 'It goes on from here in a moment.',
    })
  })

  it('stands beside a stop, and beside kept rounds in place of the next round', () => {
    const stopped = goalLoopPaused(
      { state: 'stopped', line: 'Stopped by you', waits: undefined },
      pause('stopped', 'stopped by you'),
    )
    expect(work(stopped).rows[1]).toEqual({
      name: 'Round 5',
      state: 'wait',
      stateLabel: 'Paused',
      pill: 'Paused',
      detail: 'Stopped at Review. It goes on from there once you start the loop again.',
    })
    const last = (loop: GoalLoopView) => work(loop).rows.at(-1)
    expect(last(besideSignOff())).toMatchObject({
      name: 'Round 5',
      stateLabel: 'Paused',
      detail: 'Stopped at Review. It goes on from there after your sign-off, once you add budget.',
    })
    const confirming = { state: 'working', waits: undefined, spentUsd: 58 } as const
    const together = besideSignOff({ ...confirming, work: { at: 'confirm', steps: [] } })
    expect(last(together)!.detail).toBe(
      'Stopped at Review. It goes on from there after your sign-off, once an agent can work.',
    )
    const bringIn = besideSignOff({ ...confirming, work: { at: 'bring-in', steps: [] } })
    expect(last(bringIn)!.detail).toBe(
      'Stopped at Review. It goes on from there once an agent can work.',
    )
  })

  it('ends with the changes it was built on, where those no longer hold', () => {
    const text = GOAL_LOOP_TEXT.wait.notConfirmed('2 tests that passed now fail')
    const waits = { kind: 'not-confirmed', text, since: goalAt(59), round: 5 } as const
    const loop = goalLoopPaused({ state: 'needs', waits })
    expect(page(loop).banner!.body).toContain(
      'Round 5 was built on them and ends too. Its work stays on record.',
    )
    expect(work(loop).rows[2]!.detail).toBe(
      'It was built on changes that no longer hold, and ends with them. Its work stays on record.',
    )
    expect(roundOf(after(loop, { kind: 'go-on', loopId }))).toMatchObject({
      result: 'void',
      cause: 'rejected',
      why: 'built on kept changes that did not hold',
    })
  })
})

describe('the list, the chart and the last look', () => {
  const rows = (loop: GoalLoopView, only: 'all' | 'kept' = 'all') =>
    goalRoundRows(loop, { now: GOAL_NOW, look: loop.look, only, all: false })

  it('list it first, as paused and nothing else', () => {
    const list = rows(goalLoopPaused())
    expect(list.meta).toBe('4 done · 2 kept · 1 paused')
    expect(list.rows.map(({ n }) => n)).toEqual([5, 4, 3, 2, 1])
    expect(list.rows[0]).toEqual({
      n: 5,
      result: 'paused',
      resultLabel: 'Paused',
      tried: 'Try 5',
      line: 'Round 5 · paused at Review',
      when: '1 h ago',
      duration: '2h 00m',
      costUsd: 14,
      cost: '$14.00',
      lookAbove: false,
    })
    expect(rows(goalLoopPaused(), 'kept').rows.map(({ n }) => n)).toEqual([3, 1])
    const first = goalLoopPaused()
    expect(rows({ ...first, rounds: [roundOf(first)] })).not.toHaveProperty('empty')
  })

  it('mark it on the line at the moment it stopped', () => {
    const chart = goalLoopChart(goalLoopPaused(), { now: GOAL_NOW })
    expect(chart.points.at(-1)).toMatchObject({
      n: 5,
      at: goalAt(59),
      result: 'paused',
      value: 15,
      level: 15,
      title: 'Round 5 · Paused',
      line: expect.stringMatching(/^Paused at Review · /),
    })
    expect(chart.legend.map(({ text }) => text)).toEqual([
      'Kept 2',
      'Dropped 1',
      'Void 1',
      'Paused 1',
    ])
  })

  it('part its mark from the one before it, where it stopped right after that', () => {
    const marksAt = (since: number) => {
      const loop = goalLoopPaused({}, { paused: { cause: 'spent', why: 'x', since } })
      const chart = goalLoopChart(loop, { now: GOAL_NOW })
      return goalLoopChartLayout(chart, { width: 700, height: 262 }).marks.slice(-2)
    }
    const [before, right] = marksAt(goalAt(40.1))
    expect(right!.x - before!.x).toBe(GOAL_LOOP_CHART_PAUSE_GAP)
    const [same, later] = marksAt(goalAt(59))
    expect(later!.x - same!.x).toBeGreaterThan(50)
  })

  it('count it once among what is new', () => {
    expect(page(goalLoopPaused()).since).toMatchObject({
      rounds: '3 rounds',
      results: '1 kept, 1 void, 1 paused',
      costUsd: 34,
      lines: [{ n: 3 }, { n: 4 }, { n: 5, result: 'paused' }],
    })
    expect(page(goalLoopPaused()).tiles[2]).toMatchObject({ value: '4' })
  })
})

describe('a paused round opened', () => {
  it('shows where it stands, why, its work so far and how it goes on', () => {
    const panel = goalRoundPanel(goalLoopPaused(), 5)!
    expect(panel).toMatchObject({
      result: 'paused',
      resultLabel: 'Paused',
      tone: 'queued',
      number: 'Not measured yet',
      why: 'The budget is spent',
      note: 'Its work is kept. It goes on from Review once you add budget.',
      diff: { from: 'c3', commit: 'c5' },
      earlier: 4,
    })
    expect(panel.steps.map(({ label }) => label)).toEqual([
      'Build',
      'Checks',
      'Review · paused',
      'Measure · still to come',
      'Verdict · still to come',
    ])
    expect(panel).not.toHaveProperty('first')
    expect(goalRoundPanel(goalLoopPaused(), 4)!.later).toBe(5)
    expect(goalRoundPanel(goalLoopAtWork(), 5)).toBeUndefined()
    const early = goalLoopPaused({}, { commit: undefined, step: 'Build' })
    expect(goalRoundPanel(early, 5)).not.toHaveProperty('diff')
  })

  it('names the reason of its own, where that is not the budget', () => {
    const turns = goalLoopPaused(
      { state: 'working', waits: undefined, spentUsd: 58 },
      pause('turns', 'its agent used all its turns'),
    )
    expect(goalRoundPanel(turns, 5)!.why).toBe('Its agent used all its turns')
    const reached = goalLoopPaused({ state: 'reached', waits: undefined })
    expect(goalRoundPanel(reached, 5)!.note).toBe('Its work is kept.')
  })

  it('says of one that ended with the changes it was built on that its work stays', () => {
    const rounds = [...GOAL_ROUNDS, goalRound(5, { result: 'void', cause: 'rejected' })]
    expect(goalRoundPanel(goalLoop({ rounds }), 5)!.note).toBe(
      'It ended with the changes it was built on. Its work stays on record.',
    )
  })
})

describe('a round several agents worked on', () => {
  const earlier = [
    { agent: { runner: 'cli', cli: 'antigravity', model: 'gemini' }, costUsd: 3, estimatedUsd: 1 },
  ] as const
  const names = {
    title: '2 agents worked on it',
    lines: ['Antigravity · gemini: about $3.00', 'Codex · GPT-5: $11.00'],
  }
  const modelName = ({ model }: { model?: string }) => (model === 'gpt-5' ? 'GPT-5' : undefined)

  it('shows each with what it used, wherever the round is opened', () => {
    const loop = goalLoopPaused({}, { earlier: [...earlier], estimatedUsd: 1 })
    expect(goalRoundPanel(loop, 5, modelName)!.agents).toEqual(names)
    expect(goalRoundPanel(loop, 4, modelName)).not.toHaveProperty('agents')
    const asked = goalLoopAtSignOff()
    const rounds = asked.rounds.map((round) =>
      round.n === 3 ? { ...round, costUsd: 14, estimatedUsd: 1, earlier: [...earlier] } : round,
    )
    expect(goalSignOffPanel({ ...asked, rounds }, modelName)!.rounds[0]!.agents).toEqual(names)
  })

  it('names them in their order while it is at work or stands still', () => {
    const by = 'Antigravity · gemini, then Codex · gpt-5'
    const atWork = goalLoopAtWork()
    const rounds = atWork.rounds.map((round) =>
      round.n === 5 ? { ...round, earlier: [...earlier] } : round,
    )
    const working = goalLoopWork({ ...atWork, rounds }, GOAL_NOW)!
    expect(working.by).toBe(by)
    const paused = goalLoopPaused({}, { earlier: [...earlier] })
    expect(goalLoopWork(paused, GOAL_NOW)!.by).toBe(by)
    expect(goalLoopWork(goalLoopPaused(), GOAL_NOW)).not.toHaveProperty('by')
  })
})

describe('stop', () => {
  const stop = { kind: 'stop', loopId } as const

  it('is asked with the round in progress kept', () => {
    const asked =
      'Stop the loop? The round in progress is kept, like everything before it. Start again, and it goes on where it stood.'
    expect(page(goalLoopAtWork(), true).header.stopAsk).toBe(asked)
    expect(page(goalLoopPaused(), true).header.stopAsk).toBe(asked)
  })

  it('pauses the round at its step, and starting again goes on with it', () => {
    const steps = roundOf(goalLoopPaused()).steps.map((step) =>
      step.state === 'paused' ? { ...step, state: 'now' as const } : step,
    )
    const working = goalLoopAtWork()
    const rounds = working.rounds.map((round) => (round.n === 5 ? { ...round, steps } : round))
    const next = after({ ...working, rounds }, stop)
    expect(roundOf(next)).toMatchObject({
      paused: { cause: 'stopped', why: 'stopped by you', since: GOAL_NOW },
      steps: roundOf(goalLoopPaused()).steps,
    })
    for (const part of ['result', 'endedAt'])
      expect(roundOf(next)[part as 'result']).toBeUndefined()
    const again = after(next, { kind: 'revive', loopId })
    expect(again).toMatchObject({ state: 'working', live: { round: 5, step: 'Review' } })
    expect(roundOf(again)).not.toHaveProperty('paused')
    expect(roundOf(again).steps).toEqual(steps)
    expect(goalLoopWork(again, GOAL_NOW)).toMatchObject({
      title: 'Round 5',
      line: 'Round 5: Review, starting',
      cost: '$4.00',
    })
  })
})

describe('what sends it on', () => {
  const add = (loop: GoalLoopView, byUsd: number) =>
    after(loop, { kind: 'budget', loopId, byUsd, toUsd: loop.budgetUsd + byUsd })

  it('is any budget that leaves something to spend', () => {
    expect(add(goalLoopPaused(), 1)).toMatchObject({ state: 'working', live: { round: 5 } })
    const over = add(goalLoopPaused({ spentUsd: 203 }), 2)
    expect(over).toMatchObject({ state: 'budget', budgetUsd: 202 })
    expect(roundOf(over)).toHaveProperty('paused')
  })

  it('is an agent that can work: another list, one tried again, and Go on', () => {
    const away = { why: 'its sign-in is lost', failure: 'auth-expired' } as const
    const agents = [goalAgent({ away }), GOAL_API_AGENT]
    const loop = { ...fault({ forAgent: true }), agents }
    const save = (rows: typeof agents) =>
      after(loop, { kind: 'agents', loopId, rows: goalAgentDraftsOf(rows) })
    const fresh = { ...GOAL_API_AGENT, model: 'other', llmConfigId: 'config-2' }
    expect(save([fresh])).toMatchObject({ state: 'working', live: { round: 5, step: 'Build' } })
    expect(save([goalAgent({ away })])).toMatchObject({ state: 'needs' })
    const tried = after(loop, { kind: 'try-again', loopId, agent: agents[0]! })
    expect(tried).toMatchObject({ state: 'working', live: { round: 5 } })
    expect(after(loop, { kind: 'go-on', loopId })).toMatchObject({ live: { round: 5 } })
  })

  it('is an approval, once that is in; a rejection ends it, its commit still named', () => {
    const decide = (choice: 'approve' | 'reject') =>
      after(besideSignOff(), { kind: 'sign-off', loopId, choice, commit: 'whole1' })
    expect(roundOf(decide('approve'))).toHaveProperty('paused')
    expect(decide('approve').work?.at).toBe('bring-in')
    expect(roundOf(decide('reject'))).toMatchObject({
      result: 'void',
      cause: 'rejected',
      why: 'built on kept changes you rejected',
      endedAt: GOAL_NOW,
      commit: 'c5',
    })
    expect(roundOf(decide('reject'))).not.toHaveProperty('paused')
  })

  it('shows the budget as used up beside a sign-off too', () => {
    expect(page(besideSignOff()).tiles[3]).toMatchObject({ bar: 1, spent: true })
    expect(page(goalLoopAtSignOff()).tiles[3]).not.toHaveProperty('spent')
  })

  it('is said in the sign-off, with what either answer means for it', () => {
    expect(goalSignOffPanel(besideSignOff())!.paused).toEqual({
      title: 'Round 5 is paused at Review',
      text: 'It was built on these changes. Approve, and it goes on from there once you add budget. Reject, and it ends; its work stays on record.',
      ifRejected: 'Round 5 was built on these changes and ends too. Its work stays on record.',
    })
    expect(goalSignOffPanel(goalLoopAtSignOff())).not.toHaveProperty('paused')
  })
})

describe('its agents’ list', () => {
  const agents = [goalAgent({ spentUsd: 40, spendCapUsd: 100 }), GOAL_API_AGENT]
  const foot = (loop: GoalLoopView, rows = goalAgentDraftsOf(agents)) =>
    goalAgentsFoot(loop, { rows, now: GOAL_NOW, isChanged: true, isMoved: false })?.text

  it('counts for the paused round already', () => {
    const loop = goalLoopPaused({ agents })
    expect(foot(loop)).toBe(
      'Counts from round 5 on. Round 5 goes on with Codex · gpt-5 if that can work, else with the first that can.',
    )
    expect(foot(goalLoopPaused({ agents }), [goalAgentDraftsOf(agents)[1]!])).toBe(
      'Counts from round 5 on. Round 5 goes on with the first that can work.',
    )
    expect(foot(goalLoopAtWork({ agents, live: { ...GOAL_LIVE, agentAt: 0 } }))).toBe(
      'Counts from round 6 on. Round 5 stays with Codex · gpt-5 as long as that can work.',
    )
  })

  it('says of an agent that came no further with it', () => {
    const away = { why: 'its sign-in is lost', failure: 'auth-expired' } as const
    const loop = { ...fault({ forAgent: true }), agents: [goalAgent({ away }), GOAL_API_AGENT] }
    const rows = goalAgentRows(goalAgentDraftsOf(loop.agents), { loop, now: GOAL_NOW })
    expect(rows[1]!.status).toEqual({ standing: 'away', text: 'Came no further with round 5' })
    expect(rows[1]!.menu.map(({ key }) => key)).not.toContain('try-again')
  })

  it('ends it with a list of which only one that came no further with it can work, and goes on with the next', () => {
    const signedOut = { why: 'its sign-in is lost', failure: 'auth-expired' } as const
    const later = { ...signedOut, failure: 'rate-limited', until: GOAL_NOW + 1 } as const
    const waiting = (away: GoalAgentView['away']) => ({
      ...fault({ forAgent: true }),
      agents: [goalAgent({ away }), GOAL_API_AGENT],
    })
    const saved = (loop: GoalLoopView, rows = goalAgentDraftsOf(loop.agents)) => ({
      foot: foot(loop, rows),
      state: withGoalAgents(loop, rows, GOAL_NOW).state,
    })
    const ends = {
      foot: 'Round 5 ends, its work kept, and the next round starts at once.',
      state: 'working',
    }
    const loop = waiting(later)
    expect(saved(loop)).toMatchObject({ state: 'needs' })
    expect(saved(loop, [goalAgentDraftsOf(loop.agents)[1]!])).toEqual(ends)
    expect(saved(waiting(signedOut))).toEqual(ends)
    const left = withGoalAgents(loop, [goalAgentDraftsOf(loop.agents)[1]!], GOAL_NOW)
    expect(left).not.toHaveProperty('waits')
    expect(left).not.toHaveProperty('live')
    const [codex] = goalAgentDraftsOf(loop.agents)
    expect(saved(loop, [codex!])).toMatchObject({ state: 'needs' })
  })
})

describe('outside the Loop tab', () => {
  it('its run says that it is paused, and how it goes on', () => {
    const line = (loop: GoalLoopView, runId = 'run-5') =>
      goalRoundPauseLine(goalAnswer(loop), runId)
    expect(line(goalLoopPaused())).toBe(
      'Round 5 is paused at Review. It goes on from there once you add budget.',
    )
    expect(line(goalLoopPaused(), 'run-4')).toBeUndefined()
    expect(line(goalLoopAtWork())).toBeUndefined()
    expect(goalRoundPauseLine(undefined, 'run-5')).toBeUndefined()
  })

  it('the nav row names it while it waits for an agent or was stopped', () => {
    const stopped = goalLoopPaused({ state: 'stopped', line: 'Stopped by you', waits: undefined })
    expect(goalLoopNavState(goalAnswer(stopped), GOAL_NOW)).toEqual({
      state: 'waiting',
      line: 'Stopped by you',
    })
  })
})
