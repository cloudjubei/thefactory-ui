import type {
  GoalRoundStepName,
  GoalRunPlace,
  GoalUsualTime,
  GoalWorkAgentView,
  GoalWorkDoing,
  GoalWorkStepView,
} from 'thefactory-tools/types'
import {
  FAKE_GOAL_AGENT_TURNS,
  FAKE_GOAL_LOOP_TEXT as TEXT,
  FAKE_GOAL_TURN_LIMIT,
  FAKE_GOAL_TURN_MS,
} from './goalLoopConstants'

type StepName = GoalWorkStepView['name']

const MIN = 60_000
const COUNTED_MS = 13_000
const ALL_MS = 20 * MIN
const READING_MS = 21 * MIN
const INSTALL_LIMIT_MS = 60 * MIN
const TESTS_LIMIT_MS = 55 * MIN

/** How long each step of the sample loop takes; one that is not here goes on. */
const TAKES_MS: Partial<Record<StepName, number>> = {
  install: 2 * MIN,
  'read-base': READING_MS,
  'read-change': READING_MS,
  'run-checks': 4 * MIN,
  Build: 31 * MIN,
  Checks: 4 * MIN,
  Review: 3 * MIN,
  Measure: READING_MS,
}

/** What the sample agent uses in a minute of a step, at list value. */
const USD_A_MINUTE: Partial<Record<StepName, number>> = { Build: 4.1 / 12, Review: 1.936 }

const usually = (last: number, least = last, most = last, count = 1): GoalUsualTime => ({
  lastMs: last * MIN,
  leastMs: least * MIN,
  mostMs: most * MIN,
  count,
})

/** How long the steps took in the rounds before, on a loop that has some. */
const USUAL_IN_ROUNDS: Partial<Record<StepName, GoalUsualTime>> = {
  Build: usually(31, 22, 41, 5),
  Checks: usually(4, 3, 5, 5),
  Review: usually(3, 2, 4, 5),
  Measure: usually(21, 1, 21, 5),
}

/** How long the loop's own work took last. */
const USUAL_OF_PARTS: Partial<Record<StepName, GoalUsualTime>> = {
  install: usually(2),
  'read-base': usually(21),
  'read-change': usually(21),
  'run-checks': usually(4),
}

const USUAL_OF_TESTS: Record<GoalRunPlace['tests'], GoalUsualTime> = {
  counted: usually(COUNTED_MS / MIN),
  all: usually(20),
  again: usually(1),
}

/** What of the earlier times is known: none of a first loop, its own reading in round 1, all of them later. */
export type FakeGoalTimes = 'none' | 'reading' | 'all'

function usualOf(name: StepName, times: FakeGoalTimes): GoalUsualTime | undefined {
  if (times === 'none') return undefined
  if (times === 'all') return USUAL_IN_ROUNDS[name] ?? USUAL_OF_PARTS[name]
  return name === 'Measure' ? USUAL_OF_PARTS['read-base'] : USUAL_OF_PARTS[name]
}

const withUsual = (usual: GoalUsualTime | undefined) => (usual ? { usual } : {})

/** Steps of which the first began at `since` and none has ended. */
export function fakeGoalSteps(
  names: readonly StepName[],
  since: number,
  times: FakeGoalTimes,
): GoalWorkStepView[] {
  return names.map((name, i) => ({
    name,
    state: i === 0 ? 'now' : 'next',
    ...(i === 0 ? { startedAt: since } : {}),
    ...withUsual(usualOf(name, times)),
  }))
}

/**
 * The steps of a round that goes on at `step` since `since`: what it used before
 * is the time its agents were at it, most of it the build's.
 */
export function fakeGoalStepsGoingOn(
  names: readonly StepName[],
  step: StepName,
  { startedAt, since, usedUsd }: { startedAt: number; since: number; usedUsd: number },
): GoalWorkStepView[] {
  const at = names.indexOf(step)
  const usdOf = (name: StepName) => ((TAKES_MS[name] ?? 0) / MIN) * (USD_A_MINUTE[name] ?? 0)
  const others = names.slice(1, at).reduce((sum, name) => sum + usdOf(name), 0)
  const buildMs = fakeGoalUsdMs(Math.max(0, usedUsd - others))
  let endedAt = startedAt
  return names.map((name, i) => {
    const usual = withUsual(usualOf(name, 'all'))
    if (i > at) return { name, state: 'next', ...usual }
    if (i === at)
      return { name, state: 'now', startedAt: i === 0 ? since - buildMs : since, ...usual }
    const begunAt = endedAt
    endedAt += i === 0 ? buildMs : (TAKES_MS[name] ?? 0)
    return { name, state: 'done', startedAt: begunAt, endedAt, ...usual }
  })
}

/** The kept rounds measured together, all of it done by `endedAt`. */
export function fakeGoalStepsMeasuredBy(endedAt: number): GoalWorkStepView[] {
  const done = (name: StepName, from: number, to: number): GoalWorkStepView => ({
    name,
    state: 'done',
    startedAt: endedAt - from * MIN,
    endedAt: endedAt - to * MIN,
    ...withUsual(USUAL_OF_PARTS[name]),
  })
  return [done('read-base', 41, 20), done('read-change', 20, 4), done('run-checks', 4, 0)]
}

/** The run a reading is at, this long after it began. */
function runAt(isChange: boolean, startedAt: number, now: number) {
  const place = (tests: GoalRunPlace['tests'], n: number, least: number, sinceMs: number) => ({
    run: { tests, n, least: isChange ? least : 3, most: isChange ? 4 : 3 },
    startedAt: startedAt + sinceMs,
  })
  const ms = now - startedAt
  if (ms < COUNTED_MS) return place('counted', 1, 1, 0)
  if (ms < COUNTED_MS + ALL_MS) return place('all', 2, 3, COUNTED_MS)
  return place('again', 3, 3, COUNTED_MS + ALL_MS)
}

function doingOf(
  { name, startedAt = 0 }: GoalWorkStepView,
  now: number,
  times: FakeGoalTimes,
): GoalWorkDoing | undefined {
  if (name === 'install') {
    const usual = withUsual(usualOf(name, times))
    return { part: name, startedAt, ...usual, limitMs: INSTALL_LIMIT_MS }
  }
  if (name === 'run-checks') return { part: name, startedAt, ...withUsual(usualOf(name, times)) }
  if (name !== 'read-base' && name !== 'read-change' && name !== 'Measure') return undefined
  const part = name === 'read-base' ? name : 'read-change'
  const at = runAt(part === 'read-change', startedAt, now)
  const usual = times === 'none' ? undefined : USUAL_OF_TESTS[at.run.tests]
  return { part, ...at, ...withUsual(usual), limitMs: TESTS_LIMIT_MS }
}

/** Steps as they stand at `now`: each takes its usual time, and the last one goes on until it has one. `endedAt` once all are done. */
export function fakeGoalStepsAt(
  steps: readonly GoalWorkStepView[],
  now: number,
  times: FakeGoalTimes,
): { steps: GoalWorkStepView[]; endedAt?: number } {
  const next = steps.map(({ doing: _doing, ...step }): GoalWorkStepView => step)
  for (const [i, step] of next.entries()) {
    if (step.state !== 'now') continue
    const takesMs = TAKES_MS[step.name]
    const endedAt = (step.startedAt ?? now) + (takesMs ?? Infinity)
    if (endedAt > now) {
      const doing = doingOf(step, now, times)
      next[i] = { ...step, ...(doing ? { doing } : {}) }
      return { steps: next }
    }
    next[i] = { ...step, state: 'done', endedAt }
    const after = next[i + 1]
    if (!after) return { steps: next, endedAt }
    next[i + 1] = { ...after, state: 'now', startedAt: endedAt }
  }
  return { steps: next }
}

/** What the agent of a step tells of itself, by how long it is at it. */
export function fakeGoalAgentAt(
  name: string,
  step: GoalWorkStepView | undefined,
  now: number,
): GoalWorkAgentView | undefined {
  if (step?.name !== 'Build' && step?.name !== 'Review') return undefined
  const turn = Math.floor((now - (step.startedAt ?? now)) / FAKE_GOAL_TURN_MS)
  const said = turn > 0 ? FAKE_GOAL_AGENT_TURNS[turn % FAKE_GOAL_AGENT_TURNS.length] : undefined
  return { name, ...(said ? { turn, ...said } : {}), turnLimit: FAKE_GOAL_TURN_LIMIT }
}

/** How long an agent builds for an amount. */
export const fakeGoalUsdMs = (usd: number): number => (usd / (USD_A_MINUTE.Build ?? 1)) * MIN

/** What the steps used up to `now`, to the cent. */
export function fakeGoalStepsUsd(steps: readonly GoalWorkStepView[], now: number): number {
  const usd = steps.reduce((sum, { name, startedAt, endedAt = now }) => {
    const minutes = startedAt === undefined ? 0 : Math.max(0, endedAt - startedAt) / MIN
    return sum + minutes * (USD_A_MINUTE[name] ?? 0)
  }, 0)
  return Math.round(usd * 100) / 100
}

/** The present step's own words, as the round at work carries them. */
export function fakeGoalStepDetail(step: GoalWorkStepView, now: number): string {
  if (step.name === 'Checks') return ''
  if (step.doing?.run) return TEXT.tests[step.doing.run.tests]
  const isStarting = now - (step.startedAt ?? now) < FAKE_GOAL_TURN_MS
  return isStarting ? TEXT.starting : TEXT.attempt(1)
}

/** The steps of a round as its own view draws them. */
export function fakeGoalRoundStepsOf(steps: readonly GoalWorkStepView[]) {
  return steps.map(({ name, state }) => ({
    name: name as GoalRoundStepName,
    state: state === 'next' ? ('off' as const) : state,
  }))
}
