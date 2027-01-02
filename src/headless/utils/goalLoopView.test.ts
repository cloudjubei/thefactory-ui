import { describe, expect, it } from 'vitest'
import { GOAL_LOOP_TEXT } from 'thefactory-tools/constants'
import type { GoalLoopView, GoalRoundView } from 'thefactory-tools/types'
import { applyGoalLoopAction } from './goalLoopActions'
import { goalBudgetOf } from './goalLoopFormat'
import { GOAL_LOOP_COPY, GOAL_LOOP_TONES } from './goalLoopViewConstants'
import {
  goalEndedRounds,
  goalLoopCanStop,
  goalLoopDashboard,
  goalLoopDiffKey,
  goalLoopDiffView,
  goalLoopNavState,
  goalLoopStartView,
  goalLoopToneKey,
  goalRoundPanel,
  goalRoundRows,
  goalSignOffPanel,
  goalSignOffReady,
  goalSignOffTooLarge,
  goalTestLine,
} from './goalLoopView'
import {
  GOAL_AGENT,
  GOAL_NOW,
  GOAL_ROUNDS,
  GOAL_T0,
  goalAnswer,
  goalAt,
  goalLoop,
  goalLoopAtSignOff,
  goalLoopAtWork,
  goalRound,
} from './testUtils/goalLoopFakes'

const page = (loop: GoalLoopView, over: { stopAsked?: boolean } = {}) =>
  goalLoopDashboard(loop, { now: GOAL_NOW, look: loop.look, ...over })

const waiting = (
  kind: 'host-fault' | 'not-confirmed',
  text: string,
  over: Partial<GoalLoopView> = {},
) => goalLoop({ state: 'needs', waits: { kind, text, since: GOAL_NOW }, ...over })

describe('the header', () => {
  it('names the loop, its state, its first day and its model', () => {
    expect(page(goalLoopAtWork()).header).toMatchObject({
      name: 'What breaks?',
      tone: { label: 'Working', tone: 'running' },
      since: 'since 14 Dec',
      agent: { tag: 'CLI', tool: 'codex', model: 'gpt-5' },
      canStop: true,
      canStartAgain: false,
    })
  })

  it('tells a fault of the host apart from the other waits', () => {
    expect(goalLoopToneKey(goalLoopAtSignOff())).toBe('needs')
    expect(goalLoopToneKey(waiting('not-confirmed', 'x'))).toBe('needs')
    expect(goalLoopToneKey(waiting('host-fault', 'x'))).toBe('fault')
  })

  it.each([
    ['working', true, false],
    ['needs', true, false],
    ['budget', true, false],
    ['reached', false, false],
    ['stopped', false, true],
    ['ended', false, true],
  ] as const)('offers a %s loop Stop: %s, Start again: %s', (state, canStop, canStartAgain) => {
    expect(goalLoopCanStop({ state })).toBe(canStop)
    expect(page(goalLoop({ state })).header).toMatchObject({ canStop, canStartAgain })
    expect(GOAL_LOOP_TONES[state].label).not.toBe('')
  })

  it('asks before it stops, saying that the round in progress is kept, and asks nothing of an ended loop', () => {
    const { stop } = GOAL_LOOP_COPY
    expect(page(goalLoopAtWork(), { stopAsked: true }).header.stopAsk).toBe(stop.askWithRound)
    expect(page(goalLoopAtSignOff(), { stopAsked: true }).header.stopAsk).toBe(stop.ask)
    expect(page(goalLoopAtWork()).header).not.toHaveProperty('stopAsk')
    const over = page(goalLoop({ state: 'stopped' }), { stopAsked: true })
    expect(over.header).not.toHaveProperty('stopAsk')
  })
})

describe('since your last look', () => {
  it('counts the rounds that ended after it, oldest first, with the cost of the one at work', () => {
    expect(page(goalLoopAtWork()).since).toMatchObject({
      ago: '35 h ago',
      number: '17 → 15',
      measure: 'counted tests failing',
      rounds: '2 rounds',
      results: '1 kept, 1 void',
      costUsd: 24,
      cost: '$24.00',
      lines: [
        { n: 3, result: 'kept', tried: 'Try 3' },
        { n: 4, result: 'void', tried: 'Try 4' },
      ],
    })
  })

  it('counts the cost of a round that stands still, unfinished, as the budget does', () => {
    const { live: _live, ...still } = goalLoopAtWork()
    expect(page({ ...still, state: 'needs' }).since).toMatchObject({
      rounds: '2 rounds',
      cost: '$24.00',
    })
  })

  it('leaves out a round that ended at the very moment of the look', () => {
    const since = page(goalLoop({ look: { at: goalAt(30), value: 15 } })).since
    expect(since).toMatchObject({ rounds: '1 round', results: '1 void' })
  })

  it('says so when nothing ended since, and stands nowhere before a first look', () => {
    const none = page(goalLoop({ look: { at: goalAt(50), value: 15 } })).since
    expect(none).toMatchObject({ rounds: '0 rounds', results: '', lines: [], number: '15 → 15' })
    expect(page(goalLoop({ look: undefined }))).not.toHaveProperty('since')
  })
})

describe('the four tiles', () => {
  const tiles = (loop: GoalLoopView) =>
    Object.fromEntries(page(loop).tiles.map((tile) => [tile.key, tile]))

  it('count towards the target, the rounds and the budget', () => {
    expect(tiles(goalLoopAtWork())).toEqual({
      measure: {
        key: 'measure',
        label: 'Counted tests failing',
        value: '15',
        sub: 'from 20 at the start',
      },
      target: {
        key: 'target',
        label: 'Target',
        value: '5',
        sub: '10 to go',
        bar: expect.closeTo(1 / 3),
      },
      rounds: { key: 'rounds', label: 'Rounds', value: '4', sub: '2 kept · 1 round since' },
      budget: { key: 'budget', label: 'Budget', value: '$44.00', sub: 'of $200', bar: 0.22 },
    })
  })

  it('says that the last round was kept, and that none was', () => {
    expect(tiles(goalLoop({ rounds: GOAL_ROUNDS.slice(0, 1) })).rounds!.sub).toBe(
      '1 kept · the last one kept',
    )
    expect(tiles(goalLoop({ rounds: [goalRound(1)] })).rounds!.sub).toBe('0 kept')
  })

  it('says that a part of what was spent is an estimate', () => {
    expect(tiles(goalLoop({ estimatedUsd: 3 })).budget!.sub).toBe('of $200, a part estimated')
  })

  it('has words in place of a chart only until there is something to draw', () => {
    const fresh = page(goalLoop({ start: undefined, now: undefined, rounds: [] }))
    expect(fresh.chart.empty).toBe('The line begins with the starting point.')
    expect(page(goalLoop({ rounds: [] })).chart).not.toHaveProperty('empty')
    expect(page(goalLoop({ start: undefined })).chart).not.toHaveProperty('empty')
  })

  it('makes up no number before the first reading', () => {
    const fresh = tiles(goalLoop({ start: undefined, now: undefined, rounds: [] }))
    expect(fresh.measure).toMatchObject({ value: '—', sub: 'not read yet' })
    expect(fresh.target).toMatchObject({ sub: 'not read yet', bar: 0 })
  })

  it('fills the target’s bar at the target and past it, and never less than empty', () => {
    expect(tiles(goalLoop({ now: 5 })).target).toMatchObject({ sub: 'reached', bar: 1 })
    expect(tiles(goalLoop({ now: 3 })).target).toMatchObject({ sub: 'reached', bar: 1 })
    expect(tiles(goalLoop({ now: 22 })).target!.bar).toBe(0)
  })

  it('draws a spent budget as used up, never past its end', () => {
    const spent = tiles(goalLoop({ state: 'budget', spentUsd: 230 })).budget
    expect(spent).toMatchObject({ value: '$230.00', bar: 1, spent: true })
    expect(tiles(goalLoop({ spentUsd: 0.25 })).budget).toMatchObject({ value: '$0.25' })
  })
})

describe('the banner', () => {
  it('stands nowhere while the loop works, waits for a sign-off or was stopped', () => {
    for (const loop of [
      goalLoopAtWork(),
      goalLoopAtSignOff(),
      goalLoop({ state: 'stopped' }),
      goalLoop({ state: 'ended' }),
    ])
      expect(page(loop)).not.toHaveProperty('banner')
  })

  it('says in the host’s own reason why a round could not be measured', () => {
    const text = GOAL_LOOP_TEXT.wait.hostFault(GOAL_LOOP_TEXT.environment.dockerAway)
    const measuring = goalRound(5, {
      result: undefined,
      paused: { cause: 'host-fault', why: GOAL_LOOP_TEXT.environment.dockerAway, since: GOAL_NOW },
      steps: [{ name: 'Measure', state: 'paused' }],
    })
    expect(
      page(waiting('host-fault', text, { rounds: [...GOAL_ROUNDS, measuring] })).banner,
    ).toEqual({
      kind: 'fault',
      tone: 'stuck',
      title: 'The last round could not be measured, twice',
      body: 'Docker is not running. Round 5 stopped at Measure and goes on from there.',
      actions: [{ kind: 'go-on', label: 'Go on' }],
    })
  })

  it('claims no measurement when the fault came before one, and keeps a reason in other words', () => {
    const building = goalRound(5, { result: undefined, steps: [{ name: 'Build', state: 'now' }] })
    const { banner } = page(waiting('host-fault', 'the disk is full', { rounds: [building] }))
    expect(banner!.title).toBe('The loop could not go on, twice')
    expect(banner!.body).toBe('The disk is full. Nothing kept was lost.')
  })

  it('claims no saved work of a round that was taken off', () => {
    const { banner } = page(waiting('host-fault', 'the test report was missing'))
    expect(banner!.title).toBe('The last round could not be measured, twice')
    expect(banner!.body).toBe('The test report was missing. Nothing kept was lost.')
  })

  it('says when the work is in the project and only the checkout did not follow', () => {
    const text = GOAL_LOOP_TEXT.wait.partlyBroughtIn('error: unable to unlink a.ts')
    const rounds = GOAL_ROUNDS.map((round) => ({ ...round, broughtIn: round.result === 'kept' }))
    const loop = waiting('host-fault', text, { rounds })
    expect(page(loop).banner).toEqual({
      kind: 'fault',
      tone: 'stuck',
      title: 'Your checkout did not follow',
      body: text,
      actions: [{ kind: 'go-on', label: 'Go on' }],
    })
    expect(goalRoundPanel(loop, 3)!.note).toBe(GOAL_LOOP_COPY.round.signedOff)
  })

  it('says why the kept changes no longer hold, and what going on does', () => {
    const text = GOAL_LOOP_TEXT.wait.notConfirmed(GOAL_LOOP_TEXT.round.damage(2))
    expect(page(waiting('not-confirmed', text)).banner).toMatchObject({
      kind: 'moved',
      tone: 'on_hold',
      title: 'The kept changes no longer hold',
      body: 'The project changed since they were measured: 2 tests that passed now fail. Going on drops these changes and starts from the project as it is now.',
      actions: [{ kind: 'go-on' }],
    })
  })

  it('asks nothing while an agent comes back by itself, and names each reason when none does', () => {
    const agents = [{ ...GOAL_AGENT, away: { why: 'its sign-in is lost' } }]
    const forAgent = (until?: number) =>
      goalLoop({
        state: 'needs',
        agents,
        waits: {
          kind: 'host-fault',
          text: 'No agent can work.',
          since: GOAL_NOW,
          forAgent: true,
          ...(until ? { until } : {}),
        },
      })
    const back = page(forAgent(GOAL_NOW + 1))
    expect(back).not.toHaveProperty('banner')
    expect(back.header.tone).toEqual({ label: 'Waiting', tone: 'queued' })
    expect(back).not.toHaveProperty('quiet')
    expect(page(forAgent()).header.tone.label).toBe('Needs you')
    expect(page(forAgent()).banner).toEqual({
      kind: 'fault',
      tone: 'on_hold',
      title: 'No agent can work',
      body: 'Codex · gpt-5: its sign-in is lost. Fix it, then press Go on. Nothing kept was lost.',
      actions: [{ kind: 'go-on', label: 'Go on' }],
    })
    const two = {
      ...forAgent(),
      agents: [...agents, { ...agents[0]!, name: 'Claude Code · opus' }],
    }
    expect(page(two).banner!.body).toBe(
      'Codex · gpt-5: its sign-in is lost. Claude Code · opus: its sign-in is lost. Fix one of them, then press Go on. Nothing kept was lost.',
    )
  })

  it('offers two amounts to a spent budget, and a new loop at the target', () => {
    expect(page(goalLoop({ state: 'budget', spentUsd: 200.4 })).banner).toMatchObject({
      body: '$200.40 of $200. The next round starts once you add budget.',
      actions: [
        { kind: 'budget', label: 'Add $250', byUsd: 250 },
        { kind: 'budget', label: 'Add $500', byUsd: 500 },
      ],
    })
    expect(page(goalLoop({ state: 'reached', now: 5 })).banner).toMatchObject({
      title: 'Target reached: 5',
      actions: [{ kind: 'new-loop', label: 'New loop' }],
    })
  })
})

describe('needs you and working now', () => {
  it('counts the changes to sign off', () => {
    expect(page(goalLoopAtSignOff()).needs).toEqual({
      title: 'Sign off 1 kept change',
      line: 'What breaks? · 17 → 15',
    })
    expect(page(goalLoopAtWork())).not.toHaveProperty('needs')
    expect(page(waiting('host-fault', 'x'))).not.toHaveProperty('needs')
  })

  it('says why an approval brought nothing in, on the page itself', () => {
    const loop = goalLoopAtSignOff()
    const text = GOAL_LOOP_TEXT.wait.overlap(['src/a.ts'])
    expect(page({ ...loop, waits: { ...loop.waits!, text } }).needs?.notice).toBe(text)
  })

  it('shows its steps, and says the same line in the header', () => {
    const steps = [{ name: 'Build', state: 'now' }] satisfies NonNullable<
      GoalLoopView['work']
    >['steps']
    const loop = goalLoopAtWork({
      work: { at: 'round', round: 5, steps, agent: { name: 'x', turn: 3 } },
    })
    expect(page(loop).work).toMatchObject({ title: 'Round 5', line: 'Round 5: Build, turn 3' })
    expect(page(loop).header.now).toEqual({ text: 'Round 5: Build, turn 3', tone: 'running' })
    expect(page(loop)).not.toHaveProperty('quiet')
    expect(page(goalLoop())).not.toHaveProperty('work')
    expect(page(goalLoop()).header).not.toHaveProperty('now')
  })

  it('says why nothing works', () => {
    const { now } = GOAL_LOOP_COPY
    expect(page(goalLoopAtSignOff()).quiet).toBe(now.afterSignOff)
    expect(page(waiting('host-fault', 'x')).quiet).toBe(now.notRunning)
    expect(page(goalLoop({ state: 'budget' })).quiet).toBe(now.notRunning)
    expect(page(goalLoop()).quiet).toBe('Nothing yet. It goes on by itself.')
    expect(page(goalLoop({ rounds: [] })).quiet).toBe(now.before)
  })
})

describe('the rounds’ list', () => {
  const rows = (loop: GoalLoopView, over: { only?: 'all' | 'kept'; all?: boolean } = {}) =>
    goalRoundRows(loop, { now: GOAL_NOW, look: loop.look, only: 'all', all: false, ...over })

  it('is newest first, without the round at work, and parts at the last look', () => {
    const list = rows(goalLoopAtWork())
    expect(list.rows.map((row) => row.n)).toEqual([4, 3, 2, 1])
    expect(list.rows.map((row) => row.lookAbove)).toEqual([false, false, true, false])
    expect(list).toMatchObject({ meta: '4 done · 2 kept', lookLine: 'Last look, 35 h ago' })
    expect(list).not.toHaveProperty('more')
    expect(list.rows[1]).toEqual({
      n: 3,
      result: 'kept',
      resultLabel: 'Kept',
      tried: 'Try 3',
      line: 'Round 3 · 2 fewer failing',
      when: '30 h ago',
      duration: '1h 00m',
      costUsd: 10,
      cost: '$10.00',
      lookAbove: false,
    })
  })

  it('draws no line above everything or below everything', () => {
    const newest = rows(goalLoop({ look: { at: goalAt(50), value: 15 } }))
    expect(newest.rows.some((row) => row.lookAbove)).toBe(false)
    expect(newest).not.toHaveProperty('lookLine')
    expect(rows(goalLoop({ look: { at: goalAt(1), value: 20 } }))).not.toHaveProperty('lookLine')
    expect(rows(goalLoop({ look: undefined }))).not.toHaveProperty('lookLine')
  })

  it('parts the kept rounds alone at the look too', () => {
    const list = rows(goalLoop(), { only: 'kept' })
    expect(list.rows.map((row) => [row.n, row.lookAbove])).toEqual([
      [3, false],
      [1, true],
    ])
    expect(list.meta).toBe('4 done · 2 kept')
  })

  it('shows eight and offers the rest, then fewer again', () => {
    const rounds = Array.from({ length: 9 }, (_, i) => goalRound(i + 1))
    expect(rows(goalLoop({ rounds }))).toMatchObject({ more: 'Show all 9' })
    expect(rows(goalLoop({ rounds })).rows).toHaveLength(8)
    expect(rows(goalLoop({ rounds }), { all: true })).toMatchObject({ more: 'Show fewer' })
    expect(rows(goalLoop({ rounds }), { all: true }).rows).toHaveLength(9)
    expect(rows(goalLoop({ rounds: rounds.slice(1) }))).not.toHaveProperty('more')
  })

  it('says what stands there before a round has ended, and that an amount is an estimate', () => {
    expect(rows(goalLoop({ start: undefined, rounds: [] })).empty).toBe(
      'None yet. Round 1 starts by itself once the starting point is read.',
    )
    const first = goalLoop({ rounds: [goalRound(1, { result: undefined })] })
    expect(rows(first).empty).toBe('None yet.')
    for (const state of ['stopped', 'ended', 'needs', 'budget'] as const) {
      expect(rows(goalLoop({ state, start: undefined, rounds: [] })).empty).toBe('None yet.')
    }
    expect(rows(goalLoop())).not.toHaveProperty('empty')
    const [row] = rows(goalLoop({ rounds: [goalRound(1, { estimatedUsd: 2 })] })).rows
    expect(row!.cost).toBe('about $10.00')
    expect(goalRoundPanel(goalLoop({ rounds: [goalRound(1, { estimatedUsd: 2 })] }), 1)!.cost).toBe(
      'about $10.00',
    )
  })

  it('dates a round without a recorded end where it began', () => {
    const [round] = goalEndedRounds({ rounds: [goalRound(1, { endedAt: undefined })] })
    expect(round!.n).toBe(1)
    const list = rows(goalLoop({ rounds: [goalRound(1, { endedAt: undefined })] }))
    expect(list.rows[0]).toMatchObject({ when: '2 days ago', duration: '0m' })
  })
})

describe('a round that goes on from the work of another', () => {
  const near = goalRound(2, { after: 15, why: '1 test that passed now fails' })
  const loop = goalLoop({
    rounds: [goalRound(1), near, goalRound(3, { repairs: 2, result: 'kept', why: '5 fewer' })],
  })

  it('says so in its row, between its number and how it ended', () => {
    const { rows } = goalRoundRows(loop, { now: GOAL_NOW, only: 'all', all: false })
    expect(rows.map(({ line }) => line)).toEqual([
      'Round 3 · repairs round 2 · 5 fewer',
      'Round 2 · 1 test that passed now fails',
      'Round 1 · no gain',
    ])
  })

  it('leads to that round once it is open, and no other round does', () => {
    expect(goalRoundPanel(loop, 3)!.repairs).toEqual({ lead: 'repairs', name: 'round 2', n: 2 })
    expect(goalRoundPanel(loop, 2)).not.toHaveProperty('repairs')
  })

  it('is named in the round it repairs: that one was taken off, but is tried again', () => {
    expect(goalRoundPanel(loop, 2)!.note).toBe('Taken off again. Round 3 goes on from its work.')
    expect(goalRoundPanel(loop, 1)!.note).toBe(GOAL_LOOP_COPY.round.takenOff)
    const twice = goalLoop({ rounds: [...loop.rounds, goalRound(4, { repairs: 2 })] })
    expect(goalRoundPanel(twice, 2)!.note).toBe('Taken off again. Round 4 goes on from its work.')
  })

  it('does not say that work is never tried again while a round may still go on from it', () => {
    const passing = (count: number) => Array.from({ length: count }, (_, at) => `t › ${at}`)
    const broken = (n: number, repaired: number, over: Partial<GoalRoundView> = {}) =>
      goalRound(n, {
        ...{ cause: 'damage', commit: `c${n}`, repaired: passing(repaired) },
        lost: [{ id: 'g › one', now: 'failed' }],
        ...over,
      })
    const noteOf = (n: number, ...rounds: GoalRoundView[]) =>
      goalRoundPanel(goalLoop({ rounds }), n)!.note
    expect(noteOf(1, broken(1, 4))).toBe('Taken off again. A later round may go on from its work.')
    expect(noteOf(1, broken(1, 4, { passedOver: 'too little of it is left' }))).toBe(
      'Taken off again. No round goes on from its work: too little of it is left.',
    )
    expect(noteOf(1, broken(1, 1))).toBe(GOAL_LOOP_COPY.round.takenOff)
    expect(noteOf(1, broken(1, 4, { cause: 'review' }))).toBe(GOAL_LOOP_COPY.round.takenOff)
    expect(noteOf(2, broken(1, 4), broken(2, 3, { repairs: 1 }))).toBe(
      GOAL_LOOP_COPY.round.takenOff,
    )
  })
})

describe('a round opened', () => {
  it('shows its number, its evidence and its neighbours', () => {
    expect(goalRoundPanel(goalLoopAtWork(), 1)).toMatchObject({
      kind: 'round',
      title: 'Round 1',
      resultLabel: 'Kept',
      tone: 'done',
      meta: 'What breaks? · 14 Dec, 20:00',
      number: '20 → 17',
      first: { title: 'Nothing unusual to look at first', lines: [] },
      repaired: {
        title: '3 tests repaired',
        tests: [{ name: 'names a caller', file: 'test/a.test.ts' }, { name: 'b' }, { name: 'c' }],
      },
      review: { title: 'The reviewer says', text: 'General.' },
      diff: { from: 'a0', commit: 'c1' },
      note: 'Signed off and in the project.',
      later: 2,
    })
    expect(goalRoundPanel(goalLoopAtWork(), 1)).not.toHaveProperty('earlier')
    expect(goalRoundPanel(goalLoopAtWork(), 4)).not.toHaveProperty('later')
  })

  it('shows no evidence for a round that was not measured, and where it stopped', () => {
    const panel = goalRoundPanel(goalLoop(), 4)!
    expect(panel).toMatchObject({ number: 'Not measured', tone: 'stuck', resultLabel: 'Void' })
    expect(panel.steps.map((step) => step.label)).toEqual([
      'Build',
      'Checks',
      'Review',
      'Measure · failed',
      'Verdict · not reached',
    ])
    for (const part of ['first', 'repaired', 'lost', 'review', 'diff'])
      expect(panel).not.toHaveProperty(part)
  })

  it('is called by its number while it never said what it tried', () => {
    const rounds = [goalRound(1, { result: 'void', tried: '', why: 'its agent did not start' })]
    const loop = goalLoop({ rounds, look: { at: GOAL_T0, value: 20 } })
    expect(goalRoundPanel(loop, 1)!.tried).toBe('Round 1')
    expect(page(loop).since!.lines[0]!.tried).toBe('Round 1')
    expect(page(loop).chart.data.points[0]!.tried).toBe('Round 1')
    const list = goalRoundRows(loop, { now: GOAL_NOW, only: 'all', all: false })
    expect(list.rows[0]!.tried).toBe('Round 1')
  })

  it('names the file and line of what to look at first, unless its text does', () => {
    const shownFirst = [
      { kind: 'expected-value', path: 'src/a.ts', line: 7, text: 'Holds a value: b.ts' },
      { kind: 'limit', path: 'src/a.ts', text: 'A limit changed: 1 → 2' },
      { kind: 'documentation', path: 'docs/a.md', line: 3, text: 'Changed: docs/a.md' },
      { kind: 'not-listed', text: 'names could not be listed' },
    ] satisfies GoalLoopView['rounds'][number]['shownFirst']
    const panel = goalRoundPanel(goalLoop({ rounds: [goalRound(1, { shownFirst })] }), 1)!
    expect(panel.first!.lines).toEqual([
      { text: 'Holds a value: b.ts', where: 'src/a.ts:7' },
      { text: 'A limit changed: 1 → 2', where: 'src/a.ts' },
      { text: 'Changed: docs/a.md' },
      { text: 'names could not be listed' },
    ])
  })

  it('names the tests it broke, and which of them are gone', () => {
    const rounds = [
      goalRound(1, {
        lost: [
          { id: 'a', now: 'failed' },
          { id: 'b', now: 'missing' },
        ],
      }),
    ]
    const panel = goalRoundPanel(goalLoop({ rounds }), 1)!
    expect(panel.lost).toEqual({
      title: '2 tests broken',
      tests: [
        { id: 'a', name: 'a' },
        { id: 'b', name: 'b', note: 'missing' },
      ],
    })
    expect(panel.note).toBe(GOAL_LOOP_COPY.round.takenOff)
  })

  it('says a kept round is in the project once its batch was brought in, whatever the loop does now', () => {
    const { signedOff, keptOnly } = GOAL_LOOP_COPY.round
    const broughtIn = GOAL_ROUNDS.map((round) => ({ ...round, broughtIn: round.n === 3 }))
    const stopped = goalLoop({ state: 'stopped', line: GOAL_LOOP_TEXT.ended.stopped })
    const ended = goalLoop({ state: 'ended', line: GOAL_LOOP_TEXT.ended.specChanged })
    const { rounds: atWork } = goalLoopAtWork()
    for (const loop of [goalLoopAtSignOff(), goalLoopAtWork(), stopped, ended]) {
      expect(goalRoundPanel(loop, 3)!.note).toBe(keptOnly)
      const rounds = [...broughtIn, ...(loop.live ? atWork.slice(-1) : [])]
      expect(goalRoundPanel({ ...loop, rounds }, 3)!.note).toBe(signedOff)
    }
  })

  it('says so right after an approval, and claims no missing sign-off while one may be coming in', () => {
    const note = (loop: GoalLoopView) => goalRoundPanel(loop, 3)!.note
    const { signedOff, kept, keptOnly } = GOAL_LOOP_COPY.round
    const approved = applyGoalLoopAction(
      goalLoopAtSignOff(),
      { kind: 'sign-off', loopId: 'loop-1', choice: 'approve', commit: 'whole1' },
      GOAL_NOW,
    )
    expect(approved.state).toBe('working')
    expect(note(approved)).toBe(signedOff)
    expect(note(goalLoop())).toBe(kept)
    expect(note(waiting('host-fault', 'x'))).toBe(kept)
    expect(note(waiting('host-fault', 'x', { rounds: goalLoopAtWork().rounds }))).toBe(keptOnly)
    expect(note(goalLoop({ work: { at: 'confirm', steps: [] } }))).toBe(keptOnly)
    expect(note(goalLoop({ work: { at: 'bring-in', steps: [] } }))).toBe(kept)
  })

  it('opens neither a round at work nor one that is not there', () => {
    expect(goalRoundPanel(goalLoopAtWork(), 5)).toBeUndefined()
    expect(goalRoundPanel(goalLoop(), 9)).toBeUndefined()
  })
})

describe('the sign-off opened', () => {
  it('holds what is decided on, in one panel', () => {
    expect(goalSignOffPanel(goalLoopAtSignOff())).toMatchObject({
      title: 'Sign off 1 kept change',
      headline: '17 → 15 counted tests failing',
      checks: [
        'Measured again together, on the project as it is now: 15',
        'Nothing that worked before fails now',
        'Only allowed files changed',
        'Type check',
      ],
      first: { lines: [{ text: 'Documentation changed: docs/a.md', round: 3 }] },
      rounds: [{ n: 3, rowLine: 'Round 3 · 2 fewer failing · 1 thing to look at' }],
      whole: { diff: { from: 'dev1', commit: 'whole1' } },
      compared: { text: 'One map changed.' },
      ignored: { title: '1 test not compared', tests: [{ name: 'is fast' }] },
      limits: ['Not proof on unseen code.'],
      commit: 'whole1',
      diffs: [
        { from: 'c1', commit: 'c3' },
        { from: 'dev1', commit: 'whole1' },
      ],
    })
  })

  it('names no round for something only the whole change shows, and lists what was not kept', () => {
    const loop = goalLoopAtSignOff()
    loop.waits!.signOff = {
      ...loop.waits!.signOff!,
      dropped: [2],
      shownFirst: [{ kind: 'limit', path: 'src/a.ts', text: 'A limit changed: 1 → 2' }],
      unstable: ['a', 'b'],
    }
    const panel = goalSignOffPanel(loop)!
    expect(panel.first!.lines).toEqual([{ text: 'A limit changed: 1 → 2', where: 'src/a.ts' }])
    expect(panel.notKept).toEqual({ title: '1 round not kept', lines: ['Try 2: no gain'] })
    expect(panel.unstable!.title).toBe('2 tests passed only sometimes')
  })

  it('leaves out every part with nothing in it, a check that did not pass included', () => {
    const loop = goalLoopAtSignOff()
    const pack = loop.waits!.signOff!
    const { compared: _compared, ...confirmation } = pack.confirmation
    loop.waits!.signOff = {
      ...pack,
      shownFirst: [],
      ignored: [],
      confirmation: {
        ...confirmation,
        checks: [{ id: 'x', label: 'Lint', passed: false, summary: '' }],
      },
    }
    const panel = goalSignOffPanel(loop)!
    for (const part of ['first', 'compared', 'unstable', 'notKept', 'ignored', 'notice'])
      expect(panel).not.toHaveProperty(part)
    expect(panel.checks).not.toContain('Lint')
  })

  it('says it when the host brought nothing in, and stays silent on its ordinary words', () => {
    const blocked = goalLoopAtSignOff()
    const text = GOAL_LOOP_TEXT.wait.overlap(['src/a.ts'])
    blocked.waits = { ...blocked.waits!, text }
    expect(goalSignOffPanel(blocked)!.notice).toBe(text)
    expect(goalSignOffPanel(goalLoopAtSignOff())).not.toHaveProperty('notice')
  })

  it('is there only while one waits', () => {
    expect(goalSignOffPanel(goalLoopAtWork())).toBeUndefined()
    expect(goalSignOffPanel(waiting('not-confirmed', 'x'))).toBeUndefined()
  })

  it('is ready only once every change has been read', () => {
    const panel = goalSignOffPanel(goalLoopAtSignOff())!
    const [round, whole] = panel.diffs.map(goalLoopDiffKey) as [string, string]
    const diff = { baseRef: '', headRef: '', files: [], insertions: 0, deletions: 0 }
    const read = { state: 'read', diff } as const
    expect(goalSignOffReady(panel, {})).toBe(false)
    expect(goalSignOffReady(panel, { [round]: read })).toBe(false)
    expect(goalSignOffReady(panel, { [round]: read, [whole]: { state: 'reading' } })).toBe(false)
    expect(
      goalSignOffReady(panel, { [round]: read, [whole]: { state: 'failed', error: 'x' } }),
    ).toBe(false)
    expect(goalSignOffReady(panel, { [round]: read, [whole]: read })).toBe(true)
  })
})

describe('what a sign-off leaves out', () => {
  const file = (path: string, over = {}) =>
    ({ path, status: 'M', additions: 1, deletions: 0, ...over }) as const
  const read = (...files: ReturnType<typeof file>[]) =>
    ({
      state: 'read',
      diff: { baseRef: '', headRef: '', files, insertions: 0, deletions: 0 },
    }) as const

  it('names each file too large to show once, and nothing while all of them are shown', () => {
    const panel = goalSignOffPanel(goalLoopAtSignOff())!
    const [round, whole] = panel.diffs.map(goalLoopDiffKey) as [string, string]
    const big = file('big.json', { patchSuppressed: 'size' })
    expect(goalSignOffTooLarge(panel, {})).toBeUndefined()
    expect(goalSignOffTooLarge(panel, { [round]: read(file('a.ts')) })).toBeUndefined()
    expect(goalSignOffTooLarge(panel, { [round]: read(big), [whole]: read(big) })).toBe(
      '1 file is too large to show: big.json',
    )
    const more = read(big, file('b.txt', { patchSuppressed: 'size' }))
    expect(goalSignOffTooLarge(panel, { [round]: read(big), [whole]: more })).toBe(
      '2 files are too large to show: big.json, b.txt',
    )
  })
})

describe('the start card and the nav row', () => {
  it('chooses the first goal until the person picks one that is there', () => {
    const { goals } = goalAnswer()
    const chosen = (id?: string) =>
      goalLoopStartView(goals, { chosen: id, busy: false })
        .goals.filter((goal) => goal.chosen)
        .map((goal) => goal.id)
    expect(chosen()).toEqual(['goal-1'])
    expect(chosen('goal-2')).toEqual(['goal-2'])
    expect(chosen('gone')).toEqual(['goal-1'])
    expect(goalLoopStartView([], { busy: true })).toEqual({ goals: [], busy: true })
  })

  it('says in one line what the loop does, and tells a wait from a question', () => {
    const nav = (loop: GoalLoopView) => goalLoopNavState(goalAnswer(loop), GOAL_NOW)
    const at = goalLoopAtWork({ work: { at: 'round', round: 5, steps: [] } })
    expect(nav(at)).toEqual({ state: 'working', line: 'Round 5', runId: 'run-5' })
    expect(nav(goalLoop())).toEqual({ state: 'working' })
    expect(nav(goalLoop({ state: 'stopped', line: 'Stopped by you' }))).toEqual({
      state: 'waiting',
      line: 'Stopped by you',
    })
    const waits = { kind: 'host-fault', text: 'x', since: GOAL_NOW, forAgent: true } as const
    const away = goalLoop({ state: 'needs', waits: { ...waits, until: GOAL_NOW + 1 } })
    expect(nav(away)?.state).toBe('waiting')
    expect(nav(goalLoop({ state: 'needs', waits }))).toMatchObject({ state: 'needs' })
    expect(nav(goalLoop({ state: 'reached' }))).toBeUndefined()
  })

  it.each([
    ['', undefined],
    ['0', undefined],
    ['250', 250],
    ['$1,250', 1250],
    [' 1,000 ', 1000],
    ['1,250,000.5', 1250000.5],
    ['99.50', 99.5],
    ['99.', 99],
    ['0.00', undefined],
    ['99.505', undefined],
    ['99,50', 99.5],
    ['250,5', 250.5],
    ['1,250,50', 1250.5],
    ['99,', 99],
    ['1.250,50', undefined],
    [',50', undefined],
    ['1250,500', undefined],
    ['1.2.3', undefined],
    ['1e3', undefined],
    ['-5', undefined],
    ['abc', undefined],
  ])('reads a budget typed as “%s” as %s', (text, usd) => expect(goalBudgetOf(text)).toBe(usd))

  it('marks a loop that needs the person or works, and nothing else', () => {
    const state = (loop?: GoalLoopView) => goalLoopNavState(goalAnswer(loop), GOAL_NOW)?.state
    expect(state(goalLoopAtSignOff())).toBe('needs')
    expect(state(goalLoopAtWork())).toBe('working')
    for (const over of ['budget', 'reached', 'ended'] as const)
      expect(goalLoopNavState(goalAnswer(goalLoop({ state: over })), GOAL_NOW)).toBeUndefined()
    expect(goalLoopNavState(goalAnswer(), GOAL_NOW)).toBeUndefined()
    expect(goalLoopNavState(undefined, GOAL_NOW)).toBeUndefined()
  })
})

describe('a change', () => {
  const patchOf = (path: string) =>
    `diff --git a/${path} b/${path}\n--- a/${path}\n+++ b/${path}\n@@ -1 +1 @@\n-a\n+b\n`

  it('is read file by file out of one patch, a file’s own patch first', () => {
    const own = patchOf('src/own.ts').replace('+b\n', '+its own\n')
    const view = goalLoopDiffView({
      baseRef: 'a',
      headRef: 'b',
      insertions: 41,
      deletions: 6,
      patch: ['src/a.ts', 'src/b.ts', 'src/own.ts'].map(patchOf).join(''),
      files: [
        { path: 'src/b.ts', status: 'M', additions: 40, deletions: 6 },
        { path: 'src/own.ts', status: 'A', additions: 1, deletions: 0, patch: own },
      ],
    })
    expect(view).toMatchObject({ files: '2 files', added: '+41', removed: '−6' })
    expect(view.changes[0]).toMatchObject({ path: 'src/b.ts', additions: 40, deletions: 6 })
    expect(view.changes[0]!.patch).toContain('+++ b/src/b.ts')
    expect(view.changes[0]!.patch).not.toContain('src/a.ts')
    expect(view.changes[1]).toMatchObject({ status: 'A', patch: own })
  })

  it('says why a file has no patch', () => {
    const { changes, files } = goalLoopDiffView({
      baseRef: 'a',
      headRef: 'b',
      insertions: 9000,
      deletions: 0,
      files: [
        { path: 'big.json', status: 'M', additions: 9000, deletions: 0, patchSuppressed: 'size' },
      ],
    })
    expect(files).toBe('1 file')
    expect(changes[0]).toMatchObject({ note: 'Diff was suppressed because of file size.' })
    expect(changes[0]!.patch).toBeUndefined()
  })
})

describe('the words', () => {
  it('splits a test’s id at its first separator only', () => {
    expect(goalTestLine('a.ts › b › c')).toEqual({
      id: 'a.ts › b › c',
      name: 'b › c',
      file: 'a.ts',
    })
  })

  it('never say land, landed or landing', () => {
    const said: string[] = []
    const walk = (value: unknown): void => {
      if (typeof value === 'function') said.push(String(value))
      else if (value && typeof value === 'object') Object.values(value).forEach(walk)
      else said.push(String(value))
    }
    walk(GOAL_LOOP_COPY)
    expect(said.length).toBeGreaterThan(60)
    expect(said.filter((text) => /\bland(s|ed|ing)?\b/i.test(text))).toEqual([])
  })

  it('keeps the page’s data the loop’s own', () => {
    expect(page(goalLoop()).goal.rows).toEqual([
      { label: 'Measure', values: ['Counted tests failing, lower is better'] },
      { label: 'Target', values: ['5'] },
      { label: 'Budget', values: ['$200'] },
      { label: 'Limits', values: ['Stops after 3 rounds without a keep'] },
    ])
    expect(GOAL_T0).toBeLessThan(GOAL_NOW)
  })
})
