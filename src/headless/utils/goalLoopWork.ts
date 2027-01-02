import { GOAL_LOOP_TEXT } from 'thefactory-tools/constants'
import type {
  GoalLoopView,
  GoalRoundStepName,
  GoalRoundView,
  GoalUsualTime,
  GoalWorkAgentView,
  GoalWorkDoing,
  GoalWorkStepView,
  GoalWorkView,
} from 'thefactory-tools/types'
import { cleanCliToolName } from './cliRunner'
import { goalRoundAgentNames } from './goalLoopAgents'
import {
  goalClock,
  goalCost,
  goalDuration,
  goalDurationRange,
  goalRoundRepairs,
  goalSentence,
  goalTook,
} from './goalLoopFormat'
import {
  goalPausedRound,
  goalPausedStep,
  goalPauseReason,
  goalRoundGivenUpBy,
  goalRoundGoesOn,
} from './goalLoopPaused'
import {
  GOAL_LIVE_TOOL_WORDS,
  GOAL_LOOP_COPY,
  GOAL_LOOP_TONES,
  GOAL_ROUND_MEASURE_STEP,
  GOAL_UNDER_A_MINUTE_MS,
  GOAL_WORK_STATE_LABELS,
} from './goalLoopViewConstants'
import type {
  GoalAgentModelName,
  GoalLoopWork,
  GoalPausedRound,
  GoalWorkRow,
  GoalWorkRowState,
} from './goalLoopViewTypes'

const COPY = GOAL_LOOP_COPY.work
const { roundName, paused: PAUSED } = GOAL_LOOP_COPY
const HOUR_MS = 3_600_000

const { progress: PROGRESS, ended: ENDED } = GOAL_LOOP_TEXT
/** What stands before the number of an attempt. */
const ATTEMPT = PROGRESS.attempt(0).slice(0, -1)
/** What stands before the tests that are no longer the approved ones. */
const [TESTS_CHANGED = ''] = ENDED.goalChanged(['\n']).split('\n')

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

const lastTime = ({ lastMs }: GoalUsualTime): string =>
  lastMs < GOAL_UNDER_A_MINUTE_MS ? COPY.usual.lastUnder : COPY.usual.last(goalDuration(lastMs))

/** A time that runs, against the last one: how much of it, and by how much it is past it. */
function againstLast(sinceMs: number, usual: GoalUsualTime): RowFacts {
  const over = sinceMs - usual.lastMs
  const isOver = over >= GOAL_UNDER_A_MINUTE_MS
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
  const known = GOAL_LIVE_TOOL_WORDS.find(({ names }) => names.test(tool))
  if (!known) return { text: COPY.agent.uses(tool, on), ...(on ? { on } : {}) }
  if (!on || !known.verb) return { text: known.alone }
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
  /** Only `live` tells of the round: whether there are earlier times is not known. */
  isLiveAlone: boolean
  modelName?: GoalAgentModelName | undefined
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

const sentence = (words: string): string =>
  COPY.sentence(`${words.charAt(0).toUpperCase()}${words.slice(1)}`)

/** What the agent of a step says of itself, and which attempt it is after the first. */
function agentFacts({ work, loop }: StepContext): RowFacts {
  const { agent } = work
  const detail = loop.live?.detail ?? ''
  const isStarting = agent?.turn === undefined && detail === PROGRESS.starting
  const isAgain = detail.startsWith(ATTEMPT) && detail !== PROGRESS.attempt(1)
  return {
    ...(agent?.turn === undefined
      ? isStarting
        ? { pill: COPY.line.starting }
        : {}
      : { pill: COPY.turn(agent.turn, agent.turnLimit) }),
    ...(isAgain ? { detail: sentence(detail) } : {}),
    ...(agent?.says ? { says: agent.says } : {}),
    ...(agent?.tool ? { doing: toolWords(agent.tool) } : {}),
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
  const { live } = at.loop
  const told = at.isLiveAlone && !isAgents && live?.detail ? sentence(live.detail) : undefined
  const detail = doing ? testsDetail(doing, at) : told
  const isBetweenRuns = doing?.part.startsWith('read-') === true && !doing.run
  const compared = !usual
    ? step.name === 'Verdict' || isBetweenRuns || at.isLiveAlone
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
  const [ms, words] =
    name === GOAL_ROUND_MEASURE_STEP
      ? [usual.mostMs, COPY.next.upTo]
      : [usual.lastMs, COPY.next.about]
  return { time: ms < GOAL_UNDER_A_MINUTE_MS ? COPY.under : words(goalDuration(ms)) }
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
    return rowOf(name, 'done', isKnown ? { time: goalTook(endedAt - startedAt) } : {})
  })
}

const partName = ({ name }: GoalWorkStepView): string =>
  name in COPY.parts ? COPY.parts[name as keyof typeof COPY.parts] : name

const withMore = (line: string, more: string | undefined): string =>
  more ? COPY.line.with(line, more) : line

/** Whether its containers are being prepared: no step has begun, and nothing says why. */
const isGettingReady = ({ steps, machine }: GoalWorkView): boolean =>
  !machine && !steps.some(({ state }) => state === 'now')

const workedOnBy = (
  round: GoalRoundView | undefined,
  modelName: GoalAgentModelName | undefined,
): { by?: string } => {
  const names = round?.earlier ? goalRoundAgentNames(round, modelName) : []
  return names.length > 1 ? { by: GOAL_LOOP_COPY.round.agentsInOrder(names) } : {}
}

const goesOnFrom = (round: GoalRoundView | undefined): { repairs?: string } => {
  const repairs = goalRoundRepairs(round)
  return repairs ? { repairs } : {}
}

/** A row that stands for something paused, whoever sends it on. */
const pausedRow = (
  name: string,
  facts: RowFacts,
  state: 'wait' | 'hold' = 'wait',
): GoalWorkRow => ({
  ...rowOf(name, state, { pill: PAUSED.pill, ...facts }),
  stateLabel: PAUSED.pill,
})

/** What stands after the present piece of work: the round that is paused, else the next one. */
function roundNext(loop: GoalLoopView): GoalWorkRow {
  const paused = goalPausedRound(loop)
  if (!paused) return rowOf(roundName(nextRound(loop)), 'next')
  const when = goalRoundGoesOn(loop, paused)
  const detail = when ? PAUSED.there(goalPausedStep(paused), when) : PAUSED.kept
  return pausedRow(roundName(paused.n), { detail })
}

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
  const title = COPY.beforeRound(n)
  const line = step?.name === 'install' ? COPY.line.install : COPY.line.start
  const more = work.machine ? COPY.line.waitsTurn : run && COPY.run(run.n, run.least, run.most)
  return {
    title,
    line: isGettingReady(work)
      ? COPY.line.with(title, COPY.line.gettingReady)
      : withMore(line, more),
    mood: 'working',
    rows: [...rowsOf(at, partName), rowOf(roundName(n), 'next')],
    ...untilSignOff(loop),
  }
}

function roundLineMore({ work, loop }: StepContext, step: GoalWorkStepView | undefined) {
  if (work.machine) return COPY.line.waitsTurn
  if (step?.doing?.run) return COPY.line.run(step.doing.run.n)
  if (!step || !AGENT_STEPS.has(step.name)) return undefined
  if (work.agent?.turn !== undefined) return COPY.line.turn(work.agent.turn)
  return loop.live?.detail === PROGRESS.starting ? COPY.line.starting : undefined
}

function roundWork(at: StepContext): GoalLoopWork {
  const { loop, work, modelName } = at
  const { live } = loop
  const n = work.round ?? live?.round ?? nextRound(loop) - 1
  const step = work.steps.find(({ state }) => state === 'now')
  const title = roundName(n)
  const line = step ? COPY.line.step(title, step.name) : title
  const round = loop.rounds.find((of) => of.n === n)
  return {
    title,
    ...goesOnFrom(round),
    ...(live?.tried ? { tried: live.tried } : {}),
    ...workedOnBy(round, modelName),
    line: withMore(line, roundLineMore(at, step)),
    mood: 'working',
    rows: rowsOf(at, partName),
    ...untilSignOff(loop, n),
    ...(live && live.costUsd > 0 ? { cost: goalCost(live.costUsd, live.estimatedUsd) } : {}),
    ...(live ? { runId: live.runId } : {}),
  }
}

/** The round at work where only `live` tells of it, as a backend older than its steps does. */
function workOfLive({ rounds }: GoalLoopView, live: NonNullable<GoalLoopView['live']>) {
  const { round, step, since } = live
  const steps = rounds.find(({ n }) => n === round)?.steps ?? [{ name: step }]
  const at = steps.findIndex(({ name }) => name === step)
  return {
    at: 'round',
    round,
    steps: steps.map(({ name }, i) => {
      if (i === at) return { name, state: 'now', startedAt: since }
      return { name, state: i < at ? 'done' : 'next' }
    }),
  } satisfies GoalWorkView
}

/** The kept rounds of the newest batch: what is measured together. */
function keptTogether(loop: GoalLoopView): number {
  if (loop.waits?.signOff) return loop.waits.signOff.rounds.length
  const batch = Math.max(...loop.rounds.map((round) => round.batch))
  return loop.rounds.filter((round) => round.batch === batch && round.result === 'kept').length
}

/**
 * How much of a step's last time is surely behind it. Between its start and the
 * run at work it may have waited for the machine, so that part counts for no more
 * than the other runs of such a reading took.
 */
function doneOf(
  { startedAt, doing }: GoalWorkStepView,
  usual: GoalUsualTime,
  { work, now }: StepContext,
): number {
  if (!doing?.run || startedAt === undefined) return 0
  const { run, startedAt: runAt, usual: ofRun = usual } = doing
  const restMs = Math.max(0, usual.lastMs - ofRun.lastMs)
  const beforeMs = run.n === 1 ? 0 : Math.min(restMs, Math.max(0, runAt - startedAt))
  return beforeMs + (work.machine ? 0 : Math.max(0, now - runAt))
}

/** How long until the person is asked: out of the last times of what is left, or that nobody knows. */
function timeToSignOff(at: StepContext): string {
  const { work } = at
  let leftMs = 0
  let isUnknown = work.machine !== undefined
  let isKnown = false
  for (const step of work.steps) {
    const { state, usual } = step
    if (state === 'done') continue
    if (!usual) {
      isUnknown = true
      continue
    }
    isKnown = true
    leftMs += Math.max(0, usual.lastMs - doneOf(step, usual, at))
  }
  if (!isKnown) return COPY.you.whenDone
  if (leftMs < GOAL_UNDER_A_MINUTE_MS) return isUnknown ? COPY.you.whenDone : COPY.you.soon
  return (isUnknown ? COPY.you.inAtLeast : COPY.you.inAbout)(goalDuration(leftMs))
}

function confirmWork(at: StepContext): GoalLoopWork {
  const count = keptTogether(at.loop)
  const nameOf = (step: GoalWorkStepView): string => {
    if (step.name === 'read-base') return COPY.readProject
    return step.name === 'read-change' ? COPY.readTogether(count) : partName(step)
  }
  const title = COPY.together(count)
  return {
    title,
    line: isGettingReady(at.work)
      ? COPY.line.with(title, COPY.line.gettingReady)
      : withMore(COPY.line.together(count), at.work.machine ? COPY.line.waitsTurn : undefined),
    mood: 'working',
    rows: [
      ...rowsOf(at, nameOf),
      rowOf(COPY.yourSignOff, 'next'),
      ...(goalPausedRound(at.loop) ? [roundNext(at.loop)] : []),
    ],
    you: timeToSignOff(at),
  }
}

/** The round that follows, where what is signed off does not reach the target yet. */
const roundAfter = (loop: GoalLoopView, value: number | undefined): GoalWorkRow[] =>
  value !== undefined && value <= loop.target ? [] : [roundNext(loop)]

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
        isTimed ? { time: goalTook(Math.max(...ended) - Math.min(...began)) } : {},
      ),
      rowOf(COPY.yourSignOff, 'hold', {
        time: goalDuration(now - since),
        detail: COPY.detail.since(goalClock(since, now)),
      }),
      ...roundAfter(loop, loop.waits?.signOff?.after ?? loop.now),
    ],
    you: COPY.you.now,
  }
}

function bringInWork({ loop, work, now }: StepContext): GoalLoopWork {
  const time = work.since === undefined ? {} : { time: goalDuration(now - work.since) }
  return {
    title: COPY.signOff,
    line: COPY.line.bringIn,
    mood: 'working',
    rows: [
      rowOf(COPY.yourSignOff, 'done'),
      rowOf(COPY.bringIn, 'now', time),
      ...roundAfter(loop, loop.now),
    ],
    you: COPY.you.notNow,
  }
}

type AgentWait = NonNullable<GoalLoopView['waits']>

/** What holds the agents up, what the loop does then, and that in one line; `isUp` once the wait is over. */
function agentWaitWords(loop: GoalLoopView, wait: AgentWait, until: number, now: number) {
  const { agent, line } = COPY
  const at = goalClock(until, now)
  const isUp = until <= now
  const hasSeveral = loop.agents.length > 1
  const isDown = !hasSeveral && wait.failure === 'provider-error'
  const opens = wait.isTold === true && !isDown
  const name = hasSeveral ? agent.noneYet : isDown ? agent.providerDown : agent.limit
  if (isUp) {
    return opens
      ? { name, isUp, detail: agent.opensNow, line: line.goesOnNow(name) }
      : { name, isUp, detail: agent.triesNow, line: line.triesNow(name) }
  }
  if (opens) {
    const detail = hasSeveral ? agent.firstAt(at) : agent.opensAt(at)
    return { name, isUp, detail, line: line.goesOn(name, at) }
  }
  const detail = hasSeveral || isDown ? agent.triesAt(at) : agent.notSaid(at)
  return { name, isUp, detail, line: line.nextTry(name, at) }
}

type PausedFacts = {
  round: GoalPausedRound
  /** Whether the person sends it on. */
  asks: boolean
  /** What is said at the step it stands at. */
  facts: RowFacts
  line?: string
  modelName: GoalAgentModelName | undefined
}

/** A round that stands still: its steps, with the one it goes on from open. */
function pausedWork({ round, asks, facts, line, modelName }: PausedFacts): GoalLoopWork {
  const { tried, costUsd, estimatedUsd, runId, steps } = round
  const title = roundName(round.n)
  const rowAt = (name: GoalRoundStepName, state: GoalRoundView['steps'][number]['state']) => {
    if (state === 'paused') return pausedRow(name, facts, asks ? 'hold' : 'wait')
    return rowOf(name, state === 'done' ? 'done' : 'next')
  }
  return {
    title,
    ...goesOnFrom(round),
    ...(tried ? { tried } : {}),
    ...workedOnBy(round, modelName),
    line: line ?? PAUSED.line(title, goalPausedStep(round)),
    mood: asks ? 'asks' : 'waits',
    rows: steps.map(({ name, state }) => rowAt(name, state)),
    you: asks ? COPY.you.now : COPY.you.notNow,
    ...(costUsd > 0 ? { cost: goalCost(costUsd, estimatedUsd) } : {}),
    runId,
  }
}

/** The paused round of a loop that waits for the person, or goes on with it in a moment. */
function standingStill(
  loop: GoalLoopView,
  round: GoalPausedRound,
  { now, modelName }: { now: number; modelName: GoalAgentModelName | undefined },
): GoalLoopWork {
  const { waits } = loop
  const when = goalRoundGoesOn(loop, round)
  const why = waits ? [goalSentence(goalPauseReason(loop, round))] : []
  const detail =
    waits?.kind === 'not-confirmed'
      ? PAUSED.endsHere
      : [...why, when ? PAUSED.here(when) : PAUSED.kept].join(' ')
  const time = waits ? { time: goalDuration(now - round.paused.since) } : {}
  return pausedWork({ round, asks: waits !== undefined, facts: { ...time, detail }, modelName })
}

/** The loop with no agent to work: until one can again, or until the person puts one right. */
function withoutAgent(
  loop: GoalLoopView,
  wait: AgentWait,
  { now, modelName }: { now: number; modelName: GoalAgentModelName | undefined },
): GoalLoopWork {
  const { agent, you } = COPY
  const n = nextRound(loop)
  const round = goalPausedRound(loop)
  const title = loop.rounds.length > 0 ? COPY.between : COPY.beforeRound(n)
  const shown = (name: string, line: string, asks: boolean, facts: RowFacts): GoalLoopWork => {
    if (round) {
      const detail = facts.detail ? agent.while(name, facts.detail) : goalSentence(name)
      return pausedWork({ round, asks, line, modelName, facts: { ...facts, detail } })
    }
    return {
      title,
      line,
      mood: asks ? 'asks' : 'waits',
      rows: [rowOf(name, asks ? 'hold' : 'wait', facts), rowOf(roundName(n), 'next')],
      you: asks ? you.now : you.notNow,
    }
  }
  const waitedMs = Math.max(0, now - wait.since)
  const { until, isTold } = wait
  if (until === undefined) {
    const whys = goalAgentsAway(loop)
    const facts = { time: goalDuration(waitedMs), ...(whys ? { detail: whys } : {}) }
    return shown(agent.none, agent.none, true, facts)
  }
  const { name, detail, line, isUp } = agentWaitWords(loop, wait, until, now)
  const wholeMs = Math.max(0, until - wait.since)
  const facts = isTold
    ? {
        ...(isUp ? {} : { time: agent.left(goalTook(until - now)) }),
        detail,
        bar: share(waitedMs, wholeMs),
        usual: agent.share(goalDuration(Math.min(waitedMs, wholeMs)), goalDuration(wholeMs)),
      }
    : { time: goalDuration(waitedMs), detail }
  return shown(name, line, false, facts)
}

/** Why a loop is over, in a few words, and the rest of it beneath: the tests that changed can be many. */
function whyOver(line: string): { why: string; detail: string } {
  const { detail, testsChanged } = COPY
  return line.startsWith(TESTS_CHANGED)
    ? { why: testsChanged, detail: detail.testsChanged(line.slice(TESTS_CHANGED.length)) }
    : { why: line, detail: detail.keptStays }
}

/** Why each agent that cannot work does not, by its name; empty when nothing says so. Pure. */
export function goalAgentsAway(loop: Pick<GoalLoopView, 'state' | 'waits' | 'agents'>): string {
  return loop.agents
    .flatMap((agent) => {
      const round = goalRoundGivenUpBy(loop, agent)
      const why = round === undefined ? agent.away?.why : GOAL_LOOP_TEXT.agent.gaveUp(round)
      return why ? [COPY.agent.reason(agent.name, why)] : []
    })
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
 * is between two pieces of work. A round that stands still is shown at its step,
 * whatever it waits for. Pure.
 */
export function goalLoopWork(
  loop: GoalLoopView,
  now: number,
  modelName?: GoalAgentModelName,
): GoalLoopWork | undefined {
  const { state, waits, work, live, line } = loop
  const paused = goalPausedRound(loop)
  if (state === 'stopped' || state === 'ended') {
    const { why, detail } = whyOver(line ?? GOAL_LOOP_COPY.stop.line)
    return {
      title: COPY.nothingRuns,
      line: why,
      mood: 'waits',
      rows: [
        { ...rowOf(why, 'wait', { detail }), stateLabel: GOAL_LOOP_TONES.stopped.label },
        ...(paused ? [roundNext(loop)] : []),
      ],
      you: COPY.you.startAgain,
    }
  }
  if (state === 'needs' && waits?.forAgent) return withoutAgent(loop, waits, { now, modelName })
  const told = work ?? (state === 'working' && live ? workOfLive(loop, live) : undefined)
  if (!told) {
    if (!paused || state === 'reached') return undefined
    return standingStill(loop, paused, { now, modelName })
  }
  const isFirst = loop.rounds.length === 0
  const at: StepContext = { now, work: told, loop, isFirst, isLiveAlone: !work, modelName }
  switch (told.at) {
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
