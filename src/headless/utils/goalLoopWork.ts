import { GOAL_LOOP_TEXT } from 'thefactory-tools/constants'
import type {
  GoalLoopView,
  GoalRoundView,
  GoalUsualTime,
  GoalWorkAgentView,
  GoalWorkDoing,
  GoalWorkStepView,
  GoalWorkView,
} from 'thefactory-tools/types'
import { cleanCliToolName } from './cliRunner'
import { goalClock, goalCost, goalDuration, goalDurationRange } from './goalLoopFormat'
import {
  GOAL_LIVE_TOOL_VERBS,
  GOAL_LOOP_COPY,
  GOAL_ROUND_MEASURE_STEP,
  GOAL_WORK_STATE_LABELS,
} from './goalLoopViewConstants'
import type { GoalLoopWork, GoalWorkRow, GoalWorkRowState } from './goalLoopViewTypes'

const COPY = GOAL_LOOP_COPY.work
const { roundName } = GOAL_LOOP_COPY
/** What still reads as less than a minute. */
const UNDER_A_MINUTE_MS = 30_000
const HOUR_MS = 3_600_000

const { progress: PROGRESS } = GOAL_LOOP_TEXT
/** What stands before the number of an attempt. */
const ATTEMPT = PROGRESS.attempt(0).slice(0, -1)

/** The steps an agent works at: nobody knows how long one needs, so they have no bar. */
const AGENT_STEPS: ReadonlySet<GoalWorkStepView['name']> = new Set(['Build', 'Review'])

type RowFacts = Omit<GoalWorkRow, 'name' | 'state' | 'stateLabel'>

const rowOf = (name: string, state: GoalWorkRowState, facts: RowFacts = {}): GoalWorkRow => ({
  name,
  state,
  stateLabel: GOAL_WORK_STATE_LABELS[state],
  ...facts,
})

const share = (part: number, whole: number): number =>
  whole > 0 ? Math.min(1, Math.max(0, part / whole)) : 1

const took = (ms: number): string => (ms < UNDER_A_MINUTE_MS ? COPY.under : goalDuration(ms))

const lastTime = ({ lastMs }: GoalUsualTime): string =>
  lastMs < UNDER_A_MINUTE_MS ? COPY.usual.lastUnder : COPY.usual.last(goalDuration(lastMs))

/** A time that runs, against the last one: how much of it, and by how much it is past it. */
function againstLast(sinceMs: number, usual: GoalUsualTime): RowFacts {
  const over = sinceMs - usual.lastMs
  const isOver = over >= UNDER_A_MINUTE_MS
  return {
    bar: share(sinceMs, usual.lastMs),
    usual: isOver ? COPY.usual.over(lastTime(usual), goalDuration(over)) : lastTime(usual),
  }
}

function agentUsual(usual: GoalUsualTime): string {
  if (usual.count === 1) return lastTime(usual)
  return COPY.usual.rounds(goalDurationRange(usual.leastMs, usual.mostMs), usual.count)
}

/** A limit as it is set: `60m`, `1h 30m`. */
const limitWords = (ms: number): string => (ms === HOUR_MS ? '60m' : goalDuration(ms))

const notKnown = (limitMs: number | undefined): string =>
  limitMs === undefined ? COPY.usual.none : COPY.usual.noneWithLimit(limitWords(limitMs))

/** What an agent does with the tool it called last: files by their names alone. */
function toolWords({ name, on }: NonNullable<GoalWorkAgentView['tool']>): GoalWorkRow['doing'] {
  const tool = cleanCliToolName(name)
  const known = GOAL_LIVE_TOOL_VERBS.find(({ names }) => names.test(tool))
  if (!known || !on) return { text: COPY.agent.uses(tool, on), ...(on ? { on } : {}) }
  const files = () =>
    on
      .split(', ')
      .map((path) => path.split('/').filter(Boolean).pop() ?? path)
      .join(', ')
  return { text: COPY.agent.does(known.verb, known.files ? files() : on), on }
}

type StepContext = {
  now: number
  work: GoalWorkView
  loop: GoalLoopView
  /** Nothing of the goal was changed yet. */
  isFirst: boolean
}

function testsDetail(doing: GoalWorkDoing, { work, isFirst }: StepContext): string | undefined {
  const { detail, tests } = COPY
  if (!doing.run) {
    if (doing.part !== 'install') return undefined
    return work.at === 'round' ? detail.installFirst : detail.installOnce
  }
  const which = tests[doing.run.tests]
  if (work.at === 'start' && isFirst) return detail.beforeAnything(which)
  if (work.at !== 'round') return detail.plain(which)
  if (doing.part === 'read-base') return detail.onKept(which)
  return doing.run.tests === 'all' ? detail.enoughGain(which) : detail.plain(which)
}

/** What the agent of a step says of itself, and which attempt it is after the first. */
function agentFacts({ work, loop }: StepContext): RowFacts {
  const { agent } = work
  if (!agent) return {}
  const detail = loop.live?.detail ?? ''
  const isStarting = agent.turn === undefined && detail === PROGRESS.starting
  const isAgain = detail.startsWith(ATTEMPT) && detail !== PROGRESS.attempt(1)
  return {
    ...(agent.turn === undefined
      ? isStarting
        ? { pill: COPY.line.starting }
        : {}
      : { pill: COPY.turn(agent.turn, agent.turnLimit) }),
    ...(isAgain
      ? { detail: COPY.attempt(`${detail.charAt(0).toUpperCase()}${detail.slice(1)}`) }
      : {}),
    ...(agent.says ? { says: agent.says } : {}),
    ...(agent.tool ? { doing: toolWords(agent.tool) } : {}),
  }
}

function machineRow(name: string, machine: NonNullable<GoalWorkView['machine']>, now: number) {
  const { waits, next, before } = COPY.machine
  const { position, since } = machine
  return rowOf(name, 'wait', {
    time: goalDuration(now - since),
    detail: position === undefined ? waits : position <= 1 ? next : before(position - 1),
  })
}

function stepAtWork(name: string, step: GoalWorkStepView, at: StepContext): GoalWorkRow {
  const { doing } = step
  const isAgents = AGENT_STEPS.has(step.name)
  const startedAt = doing?.startedAt ?? step.startedAt
  const usual = doing ? doing.usual : step.usual
  const sinceMs = startedAt === undefined ? undefined : Math.max(0, at.now - startedAt)
  const detail = doing && testsDetail(doing, at)
  const isBetweenRuns = doing?.part.startsWith('read-') === true && !doing.run
  const compared = !usual
    ? step.name === 'Verdict' || isBetweenRuns
      ? {}
      : { usual: notKnown(doing?.limitMs) }
    : isAgents || sinceMs === undefined
      ? { usual: agentUsual(usual) }
      : againstLast(sinceMs, usual)
  return rowOf(name, 'now', {
    ...(sinceMs === undefined ? {} : { time: goalDuration(sinceMs) }),
    ...(doing?.run ? { pill: COPY.run(doing.run.n, doing.run.least, doing.run.most) } : {}),
    ...(detail ? { detail } : {}),
    ...(isAgents ? agentFacts(at) : {}),
    ...compared,
  })
}

/** How long a step is about to take: a measurement can end after its first run, so its longest time. */
function nextTime({ name, usual }: GoalWorkStepView): RowFacts {
  if (!usual) return {}
  return {
    time:
      name === GOAL_ROUND_MEASURE_STEP
        ? COPY.next.upTo(goalDuration(usual.mostMs))
        : COPY.next.about(goalDuration(usual.lastMs)),
  }
}

/** The steps of a piece of work under the names given, the one that waits for the machine marked so. */
function rowsOf(at: StepContext, nameOf: (step: GoalWorkStepView) => string): GoalWorkRow[] {
  const { steps, machine } = at.work
  const isBegun = steps.some((step) => step.state === 'now')
  const waiting = machine && steps.find((step) => step.state === (isBegun ? 'now' : 'next'))
  return steps.map((step) => {
    const name = nameOf(step)
    if (machine && step === waiting) return machineRow(name, machine, at.now)
    if (step.state === 'now') return stepAtWork(name, step, at)
    if (step.state === 'next') return rowOf(name, 'next', nextTime(step))
    const { startedAt, endedAt } = step
    const isKnown = startedAt !== undefined && endedAt !== undefined
    return rowOf(name, 'done', isKnown ? { time: took(endedAt - startedAt) } : {})
  })
}

const partName = ({ name }: GoalWorkStepView): string =>
  name in COPY.parts ? COPY.parts[name as keyof typeof COPY.parts] : name

const withMore = (line: string, more: string | undefined): string =>
  more ? COPY.line.with(line, more) : line

const roundsEnded = (loop: GoalLoopView): GoalRoundView[] =>
  loop.rounds.filter((round) => round.result).sort((a, b) => a.n - b.n)

const nextRound = (loop: GoalLoopView): number =>
  Math.max(0, ...loop.rounds.map((round) => round.n)) + 1

/** The rounds a loop has to go until it asks for a sign-off: “more” once its batch has one. */
function untilSignOff(loop: GoalLoopView, round?: number): { you?: string } {
  const { signOffIn } = loop
  if (!signOffIn) return {}
  const { kept, rounds } = signOffIn
  if (rounds <= 1) return { you: round === undefined ? COPY.you.afterNext : COPY.you.afterThis }
  const ended = roundsEnded(loop)
  const last = ended.at(-1)
  const batch = loop.rounds.find(({ n }) => n === round)?.batch ?? last?.batch
  const own = ended.filter((r) => r.batch === batch)
  const isOpen = own.length > 0 && !own.some((r) => r.broughtIn)
  return { you: isOpen ? COPY.you.afterMore(kept, rounds) : COPY.you.after(kept, rounds) }
}

function startWork(at: StepContext): GoalLoopWork {
  const { loop, work } = at
  const n = nextRound(loop)
  const step = work.steps.find(({ state }) => state === 'now')
  const run = step?.doing?.run
  const line = step?.name === 'install' ? COPY.line.install : COPY.line.start
  const more = work.machine ? COPY.line.waitsTurn : run && COPY.run(run.n, run.least, run.most)
  return {
    title: COPY.beforeRound(n),
    line: withMore(line, more),
    mood: 'working',
    rows: [...rowsOf(at, partName), rowOf(roundName(n), 'next')],
    ...untilSignOff(loop),
  }
}

function roundLineMore({ work, loop }: StepContext, step: GoalWorkStepView | undefined) {
  if (work.machine) return COPY.line.waitsTurn
  if (step?.doing?.run) return COPY.line.run(step.doing.run.n)
  if (!step || !work.agent || !AGENT_STEPS.has(step.name)) return undefined
  if (work.agent.turn !== undefined) return COPY.line.turn(work.agent.turn)
  return loop.live?.detail === PROGRESS.starting ? COPY.line.starting : undefined
}

function roundWork(at: StepContext): GoalLoopWork {
  const { loop, work } = at
  const { live } = loop
  const n = work.round ?? live?.round ?? nextRound(loop) - 1
  const step = work.steps.find(({ state }) => state === 'now')
  const title = roundName(n)
  const line = step ? COPY.line.step(title, step.name) : title
  return {
    title,
    ...(live?.tried ? { tried: live.tried } : {}),
    line: withMore(line, roundLineMore(at, step)),
    mood: 'working',
    rows: rowsOf(at, partName),
    ...untilSignOff(loop, n),
    ...(live && live.costUsd > 0 ? { cost: goalCost(live.costUsd, live.estimatedUsd) } : {}),
    ...(live ? { runId: live.runId } : {}),
  }
}

/** The kept rounds of the newest batch: what is measured together. */
function keptTogether(loop: GoalLoopView): number {
  if (loop.waits?.signOff) return loop.waits.signOff.rounds.length
  const batch = Math.max(...loop.rounds.map((round) => round.batch))
  return loop.rounds.filter((round) => round.batch === batch && round.result === 'kept').length
}

/** How long until the person is asked: out of the last times of what is left, or that nobody knows. */
function timeToSignOff({ work, now }: StepContext): string {
  let leftMs = 0
  let isUnknown = false
  let isKnown = false
  for (const { state, usual, startedAt } of work.steps) {
    if (state === 'done') continue
    if (!usual) {
      isUnknown = true
      continue
    }
    isKnown = true
    const doneMs = state === 'now' && startedAt !== undefined ? now - startedAt : 0
    leftMs += Math.max(0, usual.lastMs - doneMs)
  }
  if (!isKnown) return COPY.you.whenDone
  if (leftMs < UNDER_A_MINUTE_MS) return isUnknown ? COPY.you.whenDone : COPY.you.soon
  return (isUnknown ? COPY.you.inAtLeast : COPY.you.inAbout)(goalDuration(leftMs))
}

function confirmWork(at: StepContext): GoalLoopWork {
  const count = keptTogether(at.loop)
  const nameOf = (step: GoalWorkStepView): string => {
    if (step.name === 'read-base') return COPY.readProject
    return step.name === 'read-change' ? COPY.readTogether(count) : partName(step)
  }
  return {
    title: COPY.together(count),
    line: withMore(COPY.line.together(count), at.work.machine ? COPY.line.waitsTurn : undefined),
    mood: 'working',
    rows: [...rowsOf(at, nameOf), rowOf(COPY.yourSignOff, 'next')],
    you: timeToSignOff(at),
  }
}

function signOffWork({ loop, work, now }: StepContext): GoalLoopWork {
  const count = keptTogether(loop)
  const since = work.since ?? loop.waits?.since ?? now
  const began = work.steps.flatMap(({ startedAt }) => startedAt ?? [])
  const ended = work.steps.flatMap(({ endedAt }) => endedAt ?? [])
  const isTimed = began.length > 0 && ended.length > 0
  return {
    title: COPY.signOff,
    line: COPY.line.signOff(count),
    mood: 'asks',
    rows: [
      rowOf(COPY.keptRounds(count), 'done'),
      rowOf(
        COPY.measured,
        'done',
        isTimed ? { time: took(Math.max(...ended) - Math.min(...began)) } : {},
      ),
      rowOf(COPY.yourSignOff, 'hold', {
        time: goalDuration(now - since),
        detail: COPY.detail.since(goalClock(since, now)),
      }),
      rowOf(roundName(nextRound(loop)), 'next'),
    ],
    you: COPY.you.now,
  }
}

function bringInWork({ loop, work, now }: StepContext): GoalLoopWork {
  const isLast = loop.now !== undefined && loop.now <= loop.target
  const time = work.since === undefined ? {} : { time: goalDuration(now - work.since) }
  return {
    title: COPY.signOff,
    line: COPY.line.bringIn,
    mood: 'working',
    rows: [
      rowOf(COPY.yourSignOff, 'done'),
      rowOf(COPY.bringIn, 'now', time),
      ...(isLast ? [] : [rowOf(roundName(nextRound(loop)), 'next')]),
    ],
    you: COPY.you.notNow,
  }
}

type AgentWait = NonNullable<GoalLoopView['waits']>

/** What holds the agents up, and what the loop does then. */
function agentWaitWords(loop: GoalLoopView, wait: AgentWait, until: number, now: number) {
  const { agent } = COPY
  const at = goalClock(until, now)
  if (loop.agents.length > 1) {
    return {
      name: agent.noneYet,
      detail: wait.isTold ? agent.firstAt(at) : agent.triesAt(at),
    }
  }
  if (wait.failure === 'provider-error') {
    return { name: agent.providerDown, detail: agent.triesAt(at) }
  }
  return { name: agent.limit, detail: wait.isTold ? agent.opensAt(at) : agent.notSaid(at) }
}

/** The loop with no agent to work: until one can again, or until the person puts one right. */
function withoutAgent(loop: GoalLoopView, wait: AgentWait, now: number): GoalLoopWork {
  const { agent, line, you } = COPY
  const last = roundsEnded(loop).at(-1)
  const n = nextRound(loop)
  const lastRow =
    last?.result === 'void'
      ? [
          rowOf(roundName(last.n), 'void', {
            time: goalDuration((last.endedAt ?? last.startedAt) - last.startedAt),
            detail: COPY.detail.voidRound,
          }),
        ]
      : []
  const around = (row: GoalWorkRow) => [...lastRow, row, rowOf(roundName(n), 'next')]
  const title = loop.rounds.length > 0 ? COPY.between : COPY.beforeRound(n)
  const waitedMs = Math.max(0, now - wait.since)
  const { until, isTold } = wait
  if (until === undefined) {
    const whys = goalAgentsAway(loop)
    const facts = { time: goalDuration(waitedMs), ...(whys ? { detail: whys } : {}) }
    return {
      title,
      line: agent.none,
      mood: 'asks',
      rows: around(rowOf(agent.none, 'hold', facts)),
      you: you.now,
    }
  }
  const { name, detail } = agentWaitWords(loop, wait, until, now)
  const wholeMs = until - wait.since
  const at = goalClock(until, now)
  return {
    title,
    line: isTold ? line.goesOn(name, at) : line.nextTry(name, at),
    mood: 'waits',
    rows: around(
      rowOf(
        name,
        'wait',
        isTold
          ? {
              time: agent.left(goalDuration(until - now)),
              detail,
              bar: share(waitedMs, wholeMs),
              usual: agent.share(goalDuration(waitedMs), goalDuration(wholeMs)),
            }
          : { time: goalDuration(waitedMs), detail },
      ),
    ),
    you: you.notNow,
  }
}

/** Why each agent that cannot work is away, by its name; empty when nothing says so. Pure. */
export function goalAgentsAway(loop: Pick<GoalLoopView, 'agents'>): string {
  return loop.agents
    .flatMap(({ name, away }) => (away ? [COPY.agent.reason(name, away.why)] : []))
    .join(' ')
}

/** Whether a loop waits for an agent and goes on by itself: nothing is asked of the person. Pure. */
export function goalLoopWaitsForAgent({ state, waits }: Pick<GoalLoopView, 'state' | 'waits'>) {
  return state === 'needs' && waits?.forAgent === true && waits.until !== undefined
}

/**
 * What a loop does at this moment, step by step, out of its own answer: what
 * that does not hold is left out, never guessed. Absent where the loop has no
 * steps to show: it needs something else of the person, reached its target, or
 * is between two pieces of work. Pure.
 */
export function goalLoopWork(loop: GoalLoopView, now: number): GoalLoopWork | undefined {
  const { state, waits, work, line } = loop
  if (state === 'stopped' || state === 'ended') {
    const why = line ?? GOAL_LOOP_COPY.stop.line
    return {
      title: COPY.nothingRuns,
      line: why,
      mood: 'waits',
      rows: [rowOf(why, 'wait', { detail: COPY.detail.keptStays })],
      you: COPY.you.startAgain,
    }
  }
  if (state === 'needs' && waits?.forAgent) return withoutAgent(loop, waits, now)
  if (!work) return undefined
  const at: StepContext = { now, work, loop, isFirst: loop.rounds.length === 0 }
  switch (work.at) {
    case 'start':
      return startWork(at)
    case 'round':
      return roundWork(at)
    case 'confirm':
      return confirmWork(at)
    case 'sign-off':
      return signOffWork(at)
    case 'bring-in':
      return bringInWork(at)
  }
}
