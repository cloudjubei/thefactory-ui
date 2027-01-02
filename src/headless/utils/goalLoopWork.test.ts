import { describe, expect, it } from 'vitest'
import { GOAL_LOOP_TEXT } from 'thefactory-tools/constants'
import type { GoalLoopView, GoalWorkStepView, GoalWorkView } from 'thefactory-tools/types'
import { goalLoopWork } from './goalLoopWork'
import { goalTime } from './goalLoopFormat'
import type { GoalWorkRow } from './goalLoopViewTypes'
import {
  GOAL_AGENT,
  GOAL_LIVE,
  GOAL_NOW as NOW,
  GOAL_ROUNDS,
  goalLoop,
  goalLoopAtSignOff,
  goalLoopAtWork,
  goalLoopPaused,
  goalRound,
} from './testUtils/goalLoopFakes'

const MIN = 60_000
const ago = (minutes: number): number => NOW - minutes * MIN
const usual = (lastMin: number, leastMin = lastMin, mostMin = lastMin, count = 1) => ({
  lastMs: lastMin * MIN,
  leastMs: leastMin * MIN,
  mostMs: mostMin * MIN,
  count,
})
const FIRST = { kept: 3, rounds: 8 }

const view = (loop: GoalLoopView) => goalLoopWork(loop, NOW)!
const at = (work: GoalWorkView, over: Partial<GoalLoopView> = {}) =>
  view(goalLoop({ work, signOffIn: { kept: 1, rounds: 4 }, ...over }))
const fresh = (steps: GoalWorkStepView[], over: Partial<GoalWorkView> = {}) =>
  at({ at: 'start', steps, ...over }, { rounds: [], signOffIn: FIRST })
const inRound = (
  steps: GoalWorkStepView[],
  over: Partial<GoalWorkView> = {},
  loop: Partial<GoalLoopView> = {},
) => view(goalLoopAtWork({ work: { at: 'round', round: 5, steps, ...over }, ...loop }))
const row = (rows: readonly GoalWorkRow[], name: string) => rows.find((r) => r.name === name)!

describe('before the first round', () => {
  const read: GoalWorkStepView = { name: 'read-base', state: 'next' }
  const installing = (over: Partial<GoalWorkStepView['doing']> = {}): GoalWorkStepView => ({
    name: 'install',
    state: 'now',
    startedAt: ago(1),
    doing: { part: 'install', startedAt: ago(1), limitMs: 60 * MIN, ...over },
  })

  it('installs: the limit where no earlier time is known', () => {
    expect(fresh([installing(), read])).toEqual({
      title: 'Before round 1',
      line: 'Installing the container',
      mood: 'working',
      rows: [
        {
          name: 'Install the container',
          state: 'now',
          stateLabel: 'Running',
          time: '1m',
          detail: 'Later rounds use it again.',
          usual: 'No earlier time to compare with. It stops at 60m at the latest.',
        },
        { name: 'Read the starting point', state: 'next', stateLabel: 'Not started' },
        { name: 'Round 1', state: 'next', stateLabel: 'Not started' },
      ],
      you: 'After 3 kept rounds, or 8 in all',
    })
  })

  it('installs: a bar against the last time, and how long the next step took', () => {
    const { rows } = fresh([installing({ usual: usual(2) }), { ...read, usual: usual(21) }])
    expect(rows[0]).toMatchObject({ bar: 0.5, usual: 'About 2m last time' })
    expect(rows[1]).toMatchObject({ time: 'about 21m' })
  })

  it('keeps the bar full past the last time, and says by how much', () => {
    const [first] = fresh([installing({ startedAt: ago(8), usual: usual(2) }), read]).rows
    expect(first).toMatchObject({ bar: 1, usual: 'About 2m last time. 6m longer so far.' })
  })

  it('reads the starting point, run by run', () => {
    const reading = (n: number, tests: 'counted' | 'all' | 'again') =>
      fresh([
        { name: 'install', state: 'done', startedAt: ago(11), endedAt: ago(9) },
        {
          name: 'read-base',
          state: 'now',
          startedAt: ago(9.2),
          doing: {
            part: 'read-base',
            startedAt: ago(9),
            run: { tests, n, least: 3, most: 3 },
            limitMs: 55 * MIN,
          },
        },
      ])
    expect(reading(2, 'all')).toMatchObject({
      line: 'Reading the starting point, run 2 of 3',
      rows: [
        { name: 'Install the container', state: 'done', time: '2m' },
        {
          name: 'Read the starting point',
          state: 'now',
          time: '9m',
          pill: 'run 2 of 3',
          detail: 'All tests, before anything is changed.',
          usual: 'No earlier time to compare with. It stops at 55m at the latest.',
        },
        { name: 'Round 1' },
      ],
    })
    expect(reading(1, 'counted').rows[1]!.detail).toBe(
      'The counted tests, before anything is changed.',
    )
    expect(reading(3, 'again').rows[1]!.detail).toBe(
      'Some tests once more, before anything is changed.',
    )
  })

  it('names no step while none has begun', () => {
    expect(fresh([read])).toMatchObject({
      line: 'Before round 1, getting ready',
      rows: [{ name: 'Read the starting point', state: 'next' }, { name: 'Round 1' }],
    })
    const between = fresh([
      { name: 'install', state: 'done', startedAt: ago(3), endedAt: ago(1) },
      read,
    ])
    expect(between.line).toBe('Before round 1, getting ready')
  })

  it('is before a later round too, with nothing said of changes there are', () => {
    const later = at({
      at: 'start',
      steps: [
        {
          name: 'read-base',
          state: 'now',
          doing: {
            part: 'read-base',
            startedAt: ago(3),
            run: { tests: 'all', n: 2, least: 3, most: 3 },
          },
        },
      ],
    })
    expect(later.title).toBe('Before round 5')
    expect(later.rows.map((r) => r.name)).toEqual(['Read the starting point', 'Round 5'])
    expect(later.rows[0]).toMatchObject({
      detail: 'All tests.',
      usual: 'No earlier time to compare with.',
    })
  })
})

describe('a round at work', () => {
  const next: GoalWorkStepView[] = [
    { name: 'Checks', state: 'next', usual: usual(4, 3, 5, 5) },
    { name: 'Review', state: 'next', usual: usual(3, 2, 4, 5) },
    { name: 'Measure', state: 'next', usual: usual(8, 1, 21, 5) },
    { name: 'Verdict', state: 'next' },
  ]
  const build = (over: Partial<GoalWorkStepView> = {}): GoalWorkStepView => ({
    name: 'Build',
    state: 'now',
    startedAt: ago(12),
    usual: usual(31, 22, 41, 5),
    ...over,
  })

  it('builds: the turn, the agent’s words and its tool, and no bar', () => {
    const said = {
      name: 'Codex · gpt-5',
      turn: 18,
      turnLimit: 50,
      says: 'No caller yet.',
      tool: { name: 'Read', on: 'src/graph/callDependencies.ts' },
    }
    const shown = inRound(
      [build(), ...next],
      { agent: said },
      { signOffIn: { kept: 1, rounds: 4 } },
    )
    expect(shown).toMatchObject({
      title: 'Round 5',
      tried: 'Try 5',
      line: 'Round 5: Build, turn 18',
      mood: 'working',
      cost: '$4.00',
      runId: 'run-5',
      you: 'After 1 more kept round, or 4 more in all',
    })
    expect(shown.rows.map(({ name, time }) => [name, time])).toEqual([
      ['Build', '12m'],
      ['Checks', 'about 4m'],
      ['Review', 'about 3m'],
      ['Measure', 'up to 21m'],
      ['Verdict', undefined],
    ])
    expect(shown.rows[0]).toMatchObject({
      pill: 'turn 18, at most 50',
      says: 'No caller yet.',
      doing: { text: 'Reads callDependencies.ts', on: 'src/graph/callDependencies.ts' },
      usual: '22 to 41m in the last 5 rounds',
    })
    expect(shown.rows[0]).not.toHaveProperty('bar')
  })

  it.each([
    [{ name: 'Edit', on: 'src/a.ts' }, 'Edits a.ts'],
    [{ name: 'mcp__thefactory__readPaths', on: 'src/a.ts, src/b.ts' }, 'Reads a.ts, b.ts'],
    [{ name: 'Bash', on: 'npm test -- src/a.ts' }, 'Runs npm test -- src/a.ts'],
    [{ name: 'Grep', on: 'callers of x' }, 'Searches callers of x'],
    [{ name: 'file_change' }, 'Edits files'],
    [{ name: 'file_change', on: 'src/a.ts, src/b.ts' }, 'Edits a.ts, b.ts'],
    [{ name: 'writeExactReplaces', on: 'src/a.ts' }, 'Edits a.ts'],
    [{ name: 'MultiEdit', on: 'src/a.ts' }, 'Edits a.ts'],
    [{ name: 'deletePaths', on: 'src/a.ts' }, 'Deletes a.ts'],
    [{ name: 'getFileTree', on: 'src' }, 'Lists src'],
    [{ name: 'list_dir', on: 'src' }, 'Lists src'],
    [{ name: 'LS' }, 'Lists files'],
    [{ name: 'getFileContent', on: 'src/a.ts' }, 'Reads a.ts'],
    [{ name: 'Read' }, 'Reads files'],
    [{ name: 'gitGrep', on: 'callers of x' }, 'Searches callers of x'],
    [{ name: 'askKnowledge', on: 'who calls x' }, 'Searches who calls x'],
    [{ name: 'Glob' }, 'Searches the files'],
    [{ name: 'shell' }, 'Runs a command'],
    [{ name: 'web_search', on: 'class fields' }, 'Looks up class fields'],
    [{ name: 'WebFetch', on: 'https://example.com' }, 'Looks up https://example.com'],
    [{ name: 'webSearch' }, 'Looks something up on the web'],
    [{ name: 'updatePlan', on: 'x' }, 'Plans its steps'],
    [{ name: 'createTodo', on: 'x' }, 'Plans its steps'],
    [{ name: 'TodoWrite' }, 'Plans its steps'],
    [{ name: 'todo_list' }, 'Plans its steps'],
    [{ name: 'askOracle', on: 'why' }, 'Uses askOracle: why'],
    [{ name: 'readProject' }, 'Uses readProject'],
  ])('says what the agent does with %j', (tool, text) => {
    const { rows } = inRound([build(), ...next], { agent: { name: 'x', tool } })
    expect(rows[0]!.doing!.text).toBe(text)
  })

  it('says whose work the round goes on from, at work and paused', () => {
    const repairing = (loop: GoalLoopView): GoalLoopView => ({
      ...loop,
      rounds: loop.rounds.map((round) => (round.n === 5 ? { ...round, repairs: 2 } : round)),
    })
    const work = { at: 'round', round: 5, steps: [build(), ...next] } satisfies GoalWorkView
    expect(view(repairing(goalLoopAtWork({ work }))).repairs).toBe('repairs round 2')
    expect(view(repairing(goalLoopPaused())).repairs).toBe('repairs round 2')
    expect(view(goalLoopAtWork({ work }))).not.toHaveProperty('repairs')
  })

  it('says what is not known yet by leaving it out', () => {
    const shown = inRound(
      [
        { name: 'Build', state: 'now' },
        { name: 'Checks', state: 'next' },
      ],
      { agent: { name: 'x' } },
      { live: { ...GOAL_LIVE, costUsd: 0, tried: undefined } },
    )
    expect(shown.line).toBe('Round 5: Build')
    expect(shown.rows).toEqual([
      {
        name: 'Build',
        state: 'now',
        stateLabel: 'Running',
        usual: 'No earlier time to compare with.',
      },
      { name: 'Checks', state: 'next', stateLabel: 'Not started' },
    ])
    for (const part of ['cost', 'tried', 'you']) expect(shown).not.toHaveProperty(part)
  })

  it('says of a round told without its steps what is known: which one, its step, its cost and its process', () => {
    const { rounds } = goalLoopAtWork()
    const only = (live: Partial<typeof GOAL_LIVE>, state: 'known' | 'gone' = 'known') =>
      view(
        goalLoopAtWork({
          live: { ...GOAL_LIVE, since: ago(12), ...live },
          rounds: rounds
            .map((round) =>
              round.n === 5
                ? {
                    ...round,
                    steps: ['Build', 'Checks', 'Review', 'Measure', 'Verdict'].map(
                      (name, i, all) => {
                        const now = all.indexOf(live.step ?? 'Build')
                        return { name, state: i < now ? 'done' : i === now ? 'now' : 'off' }
                      },
                    ) as typeof round.steps,
                  }
                : round,
            )
            .filter(({ n }) => state === 'known' || n !== 5),
        }),
      )
    expect(only({})).toEqual({
      title: 'Round 5',
      tried: 'Try 5',
      line: 'Round 5: Build',
      mood: 'working',
      rows: [
        { name: 'Build', state: 'now', stateLabel: 'Running', time: '12m' },
        { name: 'Checks', state: 'next', stateLabel: 'Not started' },
        { name: 'Review', state: 'next', stateLabel: 'Not started' },
        { name: 'Measure', state: 'next', stateLabel: 'Not started' },
        { name: 'Verdict', state: 'next', stateLabel: 'Not started' },
      ],
      cost: '$4.00',
      runId: 'run-5',
    })
    expect(only({ detail: 'starting' })).toMatchObject({
      line: 'Round 5: Build, starting',
      rows: [{ pill: 'starting' }, {}, {}, {}, {}],
    })
    const measuring = only({ step: 'Measure' as 'Build', detail: 'all tests' })
    expect(measuring.line).toBe('Round 5: Measure')
    expect(measuring.rows.map(({ state }) => state)).toEqual([
      'done',
      'done',
      'done',
      'now',
      'next',
    ])
    expect(measuring.rows[3]).toMatchObject({ time: '12m', detail: 'All tests.' })
    expect(only({}, 'gone').rows).toEqual([
      { name: 'Build', state: 'now', stateLabel: 'Running', time: '12m' },
    ])
  })

  it('reads a time under a minute as one, before and after', () => {
    const { rows } = inRound([
      build({ usual: usual(0.2, 0.15, 3, 4) }),
      { ...next[0]!, usual: usual(0.2) },
      { ...next[2]!, usual: usual(0.2) },
    ])
    expect(rows.map(({ time }) => time)).toEqual(['12m', 'under 1m', 'under 1m'])
    expect(rows[0]!.usual).toBe('up to 3m in the last 4 rounds')
    const short = inRound([build({ usual: usual(0.2, 0.1, 0.3, 4) })])
    expect(short.rows[0]!.usual).toBe('under 1m in the last 4 rounds')
  })

  it('names a start, a later attempt and an estimate', () => {
    const live = (over: Partial<typeof GOAL_LIVE> & { estimatedUsd?: number }) =>
      inRound([build(), ...next], { agent: { name: 'x' } }, { live: { ...GOAL_LIVE, ...over } })
    expect(live({ detail: 'starting' })).toMatchObject({
      line: 'Round 5: Build, starting',
      rows: [{ pill: 'starting' }, {}, {}, {}, {}],
    })
    expect(live({ detail: 'attempt 2' }).rows[0]!.detail).toBe('Attempt 2.')
    expect(live({}).rows[0]).not.toHaveProperty('detail')
    expect(live({ estimatedUsd: 1.5 }).cost).toBe('about $4.00')
  })

  it('checks and reviews: a bar for the machine’s work, none for an agent’s', () => {
    const done = build({ state: 'done', endedAt: ago(2) })
    const checking = inRound([done, { ...next[0]!, state: 'now', startedAt: ago(2) }])
    expect(row(checking.rows, 'Build')).toMatchObject({ state: 'done', time: '10m' })
    expect(row(checking.rows, 'Checks')).toMatchObject({ bar: 0.5, usual: 'About 4m last time' })
    const reviewing = inRound([done, { ...next[1]!, state: 'now', startedAt: ago(2) }], {
      agent: { name: 'x', turn: 1 },
    })
    expect(row(reviewing.rows, 'Review')).toMatchObject({
      pill: 'turn 1',
      usual: '2 to 4m in the last 5 rounds',
    })
    expect(row(reviewing.rows, 'Review')).not.toHaveProperty('bar')
  })

  const measure = (doing: GoalWorkStepView['doing']) =>
    inRound([
      { name: 'Build', state: 'done' },
      { name: 'Measure', state: 'now', startedAt: ago(9), usual: usual(21), doing },
    ])

  it('measures: the clock and the bar of the run, and how many there may be', () => {
    const second = measure({
      part: 'read-change',
      startedAt: ago(8),
      run: { tests: 'all', n: 2, least: 3, most: 4 },
      usual: usual(20, 19, 22, 5),
      limitMs: 55 * MIN,
    })
    expect(second.line).toBe('Round 5: Measure, run 2')
    expect(second.rows[0]).toEqual({ name: 'Build', state: 'done', stateLabel: 'Done' })
    expect(second.rows[1]).toMatchObject({
      time: '8m',
      pill: 'run 2 of 3 or 4',
      detail: 'All tests. Run 1 found enough of a gain to go on.',
      bar: 0.4,
      usual: 'About 20m last time',
    })
    const first = measure({
      part: 'read-change',
      startedAt: ago(0.1),
      run: { tests: 'counted', n: 1, least: 1, most: 4 },
      usual: usual(0.2),
    })
    expect(first.rows[1]).toMatchObject({
      pill: 'run 1, at most 4',
      detail: 'The counted tests.',
      usual: 'Under 1m last time',
    })
  })

  it('measures: installs first, or reads the kept commit again', () => {
    expect(
      measure({ part: 'install', startedAt: ago(1), limitMs: 60 * MIN }).rows[1],
    ).toMatchObject({
      detail: 'Installs the container first.',
      usual: 'No earlier time to compare with. It stops at 60m at the latest.',
    })
    const again = measure({
      part: 'read-base',
      startedAt: ago(1),
      run: { tests: 'all', n: 2, least: 3, most: 3 },
    })
    expect(again.rows[1]!.detail).toBe('All tests, on the last kept commit.')
  })

  it('waits for the machine: since when, its place, and no bar', () => {
    const waits = (position?: number) =>
      inRound([{ name: 'Measure', state: 'now', startedAt: ago(9), usual: usual(21) }], {
        machine: { since: ago(3), ...(position ? { position } : {}) },
      })
    expect(waits(3)).toMatchObject({ line: 'Round 5: Measure, waits its turn', mood: 'working' })
    expect(waits(3).rows[0]).toEqual({
      name: 'Measure',
      state: 'wait',
      stateLabel: 'Waiting',
      time: '3m',
      detail: 'Waits its turn on this machine. 2 other jobs go first.',
    })
    expect(waits(2).rows[0]!.detail).toBe('Waits its turn on this machine. 1 other job goes first.')
    expect(waits(1).rows[0]!.detail).toBe('Waits its turn on this machine, next in line.')
    expect(waits().rows[0]!.detail).toBe('Waits its turn on this machine.')
    const before = fresh([{ name: 'read-base', state: 'next' }], { machine: { since: ago(2) } })
    expect(before.rows[0]).toMatchObject({ state: 'wait', time: '2m' })
    expect(before.line).toBe('Reading the starting point, waits its turn')
  })

  it('says when it next asks: a new batch without “more”, and the last one plainly', () => {
    const you = (kept: number, rounds: number, n = 5) =>
      inRound([build()], { round: n }, { signOffIn: { kept, rounds } }).you
    expect(you(2, 3)).toBe('After 2 more kept rounds, or 3 more in all')
    expect(you(1, 1)).toBe('After this round')
    const loop = goalLoopAtWork({
      rounds: [...GOAL_ROUNDS, goalRound(5, { batch: 3, result: undefined })],
      work: { at: 'round', round: 5, steps: [build()] },
      signOffIn: FIRST,
    })
    expect(view(loop).you).toBe('After 3 kept rounds, or 8 in all')
  })
})

describe('the kept rounds together', () => {
  const steps = (known: boolean): GoalWorkStepView[] => [
    { name: 'read-base', state: 'done', startedAt: ago(25), endedAt: ago(4) },
    {
      name: 'read-change',
      state: 'now',
      startedAt: ago(4),
      ...(known ? { usual: usual(20) } : {}),
      doing: {
        part: 'read-change',
        startedAt: ago(4),
        run: { tests: 'all', n: 2, least: 3, most: 4 },
        usual: usual(20),
      },
    },
    { name: 'run-checks', state: 'next', ...(known ? { usual: usual(4) } : {}) },
  ]
  const three = [1, 2, 3].map((n) => goalRound(n, { result: 'kept', batch: 1 }))

  it('says which reading, which run, and in how long the person is asked', () => {
    const shown = at({ at: 'confirm', steps: steps(true) }, { rounds: three, signOffIn: undefined })
    expect(shown).toMatchObject({
      title: '3 kept rounds together',
      line: 'Measuring the 3 kept rounds together',
      you: 'In about 20m, for the sign-off',
      rows: [
        { name: 'Read the project as it is now', state: 'done', time: '21m' },
        {
          name: 'Read it with the 3 changes',
          state: 'now',
          time: '4m',
          pill: 'run 2 of 3 or 4',
          detail: 'All tests.',
          bar: 0.2,
          usual: 'About 20m last time',
        },
        { name: 'Checks', state: 'next', time: 'about 4m' },
        { name: 'Your sign-off', state: 'next' },
      ],
    })
  })

  it('makes up no moment for the sign-off', () => {
    const you = (list: GoalWorkStepView[]) =>
      at({ at: 'confirm', steps: list }, { rounds: three }).you
    expect(you(steps(false))).toBe('When this is done, for the sign-off')
    expect(you([...steps(true), { name: 'run-compare', state: 'next' }])).toBe(
      'In 20m or more, for the sign-off',
    )
  })

  it('takes no wait for the machine for work that is done', () => {
    const reading = (
      startedAt: number,
      doing: Partial<GoalWorkStepView['doing']>,
      machine?: GoalWorkView['machine'],
    ) =>
      at(
        {
          at: 'confirm',
          ...(machine ? { machine } : {}),
          steps: [
            { name: 'read-base', state: 'done' },
            {
              name: 'read-change',
              state: 'now',
              startedAt,
              usual: usual(21),
              doing: { part: 'read-change', startedAt, ...doing },
            },
            { name: 'run-checks', state: 'next', usual: usual(4) },
          ],
        },
        { rounds: three },
      ).you
    const counted = {
      run: { tests: 'counted' as const, n: 1, least: 1, most: 4 },
      usual: usual(0.2),
    }
    const all = { run: { tests: 'all' as const, n: 2, least: 3, most: 4 }, usual: usual(20) }
    const machine = { since: ago(25), position: 3 }
    expect(reading(ago(25), counted, machine)).toBe('In 25m or more, for the sign-off')
    expect(reading(ago(25), { ...counted, startedAt: NOW })).toBe('In about 25m, for the sign-off')
    expect(reading(ago(25), {})).toBe('In about 25m, for the sign-off')
    expect(reading(ago(35), { ...all, startedAt: ago(10) })).toBe('In about 14m, for the sign-off')
    expect(reading(ago(35), { ...all, startedAt: ago(10) }, { since: ago(10) })).toBe(
      'In 24m or more, for the sign-off',
    )
    const again = { run: { tests: 'again' as const, n: 3, least: 3, most: 4 }, usual: usual(1) }
    expect(reading(ago(20), { ...again, startedAt: NOW })).toBe('In about 5m, for the sign-off')
  })

  it('names no reading while none has begun', () => {
    const next = steps(true).map(({ name }): GoalWorkStepView => ({ name, state: 'next' }))
    expect(at({ at: 'confirm', steps: next }, { rounds: three }).line).toBe(
      '3 kept rounds together, getting ready',
    )
  })

  it('counts only the open batch, and speaks of one round as one', () => {
    const one = at({ at: 'confirm', steps: steps(true) })
    expect(one.title).toBe('1 kept round again')
    expect(one.line).toBe('Measuring the kept round again')
    expect(one.rows[1]!.name).toBe('Read it with the change')
  })
})

describe('the sign-off', () => {
  const steps: GoalWorkStepView[] = [
    { name: 'read-base', state: 'done', startedAt: ago(341), endedAt: ago(320) },
    { name: 'run-checks', state: 'done', startedAt: ago(304), endedAt: ago(300) },
  ]
  const signOff = (over: Partial<GoalWorkView> = {}) =>
    view(goalLoopAtSignOff({ work: { at: 'sign-off', since: ago(290), steps, ...over } }))

  it('waits for the person, and nothing runs', () => {
    expect(signOff()).toEqual({
      title: 'Sign-off',
      line: 'Your sign-off, 1 kept change',
      mood: 'asks',
      rows: [
        { name: '1 kept round', state: 'done', stateLabel: 'Done' },
        { name: 'Measured together', state: 'done', stateLabel: 'Done', time: '41m' },
        {
          name: 'Your sign-off',
          state: 'hold',
          stateLabel: 'Needs you',
          time: '4h 50m',
          detail: `Waiting since ${goalTime(ago(290))}. Nothing runs until you answer.`,
        },
        { name: 'Round 5', state: 'next', stateLabel: 'Not started' },
      ],
      you: 'Now',
    })
  })

  it('names the day of a wait that began on another one, and no length it does not know', () => {
    const long = signOff({ since: ago(3 * 24 * 60), steps: [{ name: 'read-base', state: 'done' }] })
    expect(long.rows[2]!.detail).toMatch(/^Waiting since 13 Dec, /)
    expect(long.rows[1]).not.toHaveProperty('time')
  })

  it('names no next round where approving ends the loop', () => {
    const last = (target: number) =>
      view(
        goalLoopAtSignOff({ target, work: { at: 'sign-off', since: ago(290), steps } }),
      ).rows.map(({ name }) => name)
    expect(last(15)).toEqual(['1 kept round', 'Measured together', 'Your sign-off'])
    expect(last(14)).toHaveLength(4)
  })

  it('brings in what was approved', () => {
    expect(
      at({ at: 'bring-in', since: ago(1), steps: [] }, { signOffIn: undefined }),
    ).toMatchObject({
      title: 'Sign-off',
      line: 'Bringing in what you approved',
      mood: 'working',
      you: 'Not now',
      rows: [
        { name: 'Your sign-off', state: 'done' },
        { name: 'Bring in what you approved', state: 'now', time: '1m' },
        { name: 'Round 5', state: 'next' },
      ],
    })
  })
})

describe('no agent to work', () => {
  const waits = (
    over: Partial<NonNullable<GoalLoopView['waits']>>,
    loop: Partial<GoalLoopView> = {},
  ) =>
    view(
      goalLoop({
        state: 'needs',
        waits: {
          kind: 'host-fault',
          text: 'No agent can work right now.',
          since: ago(18),
          forAgent: true,
          ...over,
        },
        ...loop,
      }),
    )
  const until = NOW + 70 * MIN

  it('says when a limit opens, where the agent named the moment', () => {
    const time = goalTime(until)
    expect(waits({ until, isTold: true, failure: 'quota-exceeded' })).toEqual({
      title: 'Between rounds',
      line: `Agent’s limit reached, goes on at ${time}`,
      mood: 'waits',
      rows: [
        {
          name: 'Agent’s limit reached',
          state: 'wait',
          stateLabel: 'Waiting',
          time: '1h 10m left',
          detail: `It opens again at ${time}. The loop goes on by itself.`,
          bar: 18 / 88,
          usual: '18m of 1h 28m',
        },
        { name: 'Round 5', state: 'next', stateLabel: 'Not started' },
      ],
      you: 'Not now',
    })
  })

  it('calls a next try a next try', () => {
    const time = goalTime(until)
    const shown = waits({ until, failure: 'rate-limited' }, { rounds: GOAL_ROUNDS.slice(0, 3) })
    expect(shown.line).toBe(`Agent’s limit reached, next try at ${time}`)
    expect(shown.rows[0]).toEqual({
      name: 'Agent’s limit reached',
      state: 'wait',
      stateLabel: 'Waiting',
      time: '18m',
      detail: `The agent did not say when it opens again. The loop tries again at ${time}.`,
    })
    expect(waits({ until, failure: 'provider-error' }).rows[0]).toMatchObject({
      name: 'Agent’s provider is down',
      detail: `The loop tries again at ${time}.`,
    })
  })

  it('goes on in a moment once the time is up, never past the whole wait', () => {
    const past = waits({
      since: ago(200),
      until: ago(120),
      isTold: true,
      failure: 'quota-exceeded',
    })
    expect(past.line).toBe('Agent’s limit reached, goes on in a moment')
    expect(past.rows[0]).toEqual({
      name: 'Agent’s limit reached',
      state: 'wait',
      stateLabel: 'Waiting',
      detail: 'The time is up. The loop goes on by itself in a moment.',
      bar: 1,
      usual: '1h 20m of 1h 20m',
    })
    const tries = waits({ since: ago(20), until: NOW, failure: 'rate-limited' })
    expect(tries.line).toBe('Agent’s limit reached, tries again in a moment')
    expect(tries.rows[0]).toEqual({
      name: 'Agent’s limit reached',
      state: 'wait',
      stateLabel: 'Waiting',
      time: '20m',
      detail: 'The loop tries again in a moment.',
    })
    const soon = waits({ until: NOW + 0.2 * MIN, isTold: true, failure: 'quota-exceeded' })
    expect(soon.rows[0]!.time).toBe('under 1m left')
  })

  it('speaks for all of several agents', () => {
    const agents = [GOAL_AGENT, { ...GOAL_AGENT, name: 'Claude Code · opus' }]
    const shown = waits({ until, isTold: true, failure: 'quota-exceeded' }, { agents })
    expect(shown.rows[0]).toMatchObject({
      name: 'No agent can work yet',
      detail: `The first agent can work again at ${goalTime(until)}. The loop goes on by itself.`,
    })
  })

  it('asks the person when none comes back by itself, with each one’s reason', () => {
    const agents = [
      { ...GOAL_AGENT, away: { why: 'its sign-in is lost', failure: 'auth-expired' as const } },
    ]
    const shown = waits({}, { agents })
    expect(shown).toMatchObject({ line: 'No agent can work', mood: 'asks', you: 'Now' })
    expect(shown.rows[0]).toEqual({
      name: 'No agent can work',
      state: 'hold',
      stateLabel: 'Needs you',
      time: '18m',
      detail: 'Codex · gpt-5: its sign-in is lost.',
    })
  })
})

describe('nothing to show steps of', () => {
  it('says who stopped it, and how it goes on', () => {
    expect(view(goalLoop({ state: 'stopped', line: 'Stopped by you' }))).toEqual({
      title: 'Nothing runs',
      line: 'Stopped by you',
      mood: 'waits',
      rows: [
        {
          name: 'Stopped by you',
          state: 'wait',
          stateLabel: 'Stopped',
          detail: 'Everything kept stays.',
        },
      ],
      you: 'To start it again',
    })
  })

  it('says shortly that the tests changed, and which ones beneath', () => {
    const line = GOAL_LOOP_TEXT.ended.goalChanged(['test/a.test.ts', 'test/b.test.ts'])
    expect(view(goalLoop({ state: 'ended', line }))).toMatchObject({
      line: 'Stopped: its tests changed',
      rows: [
        {
          name: 'Stopped: its tests changed',
          stateLabel: 'Stopped',
          detail:
            'No longer the tests you approved: test/a.test.ts, test/b.test.ts. Everything kept stays.',
        },
      ],
    })
    const other = GOAL_LOOP_TEXT.ended.noKeep(3)
    expect(view(goalLoop({ state: 'ended', line: other })).line).toBe(other)
  })

  it.each([
    ['a moment between two pieces of work', goalLoop()],
    ['a spent budget', goalLoop({ state: 'budget' })],
    ['a reached target', goalLoop({ state: 'reached' })],
    ['a fault', goalLoop({ state: 'needs', waits: { kind: 'host-fault', text: 'x', since: NOW } })],
  ])('leaves %s to the card’s own words', (_what, loop) => {
    expect(goalLoopWork(loop, NOW)).toBeUndefined()
  })
})
