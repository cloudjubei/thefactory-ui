import { GOAL_LOOP_TEXT } from 'thefactory-tools/constants'
import { getFilePatch } from 'thefactory-tools/utils'
import type {
  GoalLoopAnswer,
  GoalLoopView,
  GoalLostTest,
  GoalRoundView,
  GoalShownItem,
  GoalSummary,
} from 'thefactory-tools/types'
import {
  goalAgo,
  goalBudget,
  goalCapital,
  goalCost,
  goalDay,
  goalDuration,
  goalNumber,
  goalRoundRepairs,
  goalRoundTried,
  goalSentence,
  goalStamp,
} from './goalLoopFormat'
import { goalRoundAgentsUsed } from './goalLoopAgents'
import {
  goalFaultReason,
  goalPausedRound,
  goalPausedStep,
  goalPauseReason,
  goalRoundAfterApproval,
  goalRoundGoesOn,
} from './goalLoopPaused'
import { goalLoopChart } from './goalLoopChart'
import { goalAgentsAway, goalLoopWaitsForAgent, goalLoopWork } from './goalLoopWork'
import {
  GOAL_LOOP_BUDGET_STEPS,
  GOAL_LOOP_COPY,
  GOAL_LOOP_ROUNDS_SHOWN,
  GOAL_LOOP_TONES,
  GOAL_ROUND_MEASURE_STEP,
  GOAL_ROUND_RESULTS,
  GOAL_ROUNDS_IN_ORDER,
  GOAL_TEST_ID_SEPARATOR,
  GOAL_WORK_MOOD_TONES,
} from './goalLoopViewConstants'
import type { GitDiffSummary } from '../api/generated'
import type {
  GoalAgentModelName,
  GoalLoopBanner,
  GoalLoopDashboard,
  GoalLoopDiffRef,
  GoalLoopDiffState,
  GoalLoopDiffView,
  GoalLoopLook,
  GoalLoopNavState,
  GoalLoopSinceView,
  GoalLoopStartView,
  GoalLoopTile,
  GoalLoopToneKey,
  GoalLookLine,
  GoalRoundEvidence,
  GoalRoundPanel,
  GoalRoundResult,
  GoalRoundRows,
  GoalRoundShown,
  GoalSignOffPanel,
  GoalTestLine,
} from './goalLoopViewTypes'
import { gitDiffChangeFile } from './processRunChanges'
import { processRunModelChip } from './runModel'

const COPY = GOAL_LOOP_COPY

type GoalRoundStepState = GoalRoundView['steps'][number]['state']

/** A round that has ended. */
type EndedRound = GoalRoundView & { result: GoalRoundResult }

const isEnded = (round: GoalRoundView): round is EndedRound => round.result !== undefined

/** When a round ended or was paused; one whose end was not recorded counts as ended where it began. */
const endOf = (round: GoalRoundView): number =>
  round.endedAt ?? round.paused?.since ?? round.startedAt

/** The rounds that have ended, oldest first. Pure. */
export function goalEndedRounds(loop: Pick<GoalLoopView, 'rounds'>): EndedRound[] {
  return loop.rounds.filter(isEnded).sort((a, b) => a.n - b.n)
}

const keptOf = (rounds: readonly EndedRound[]): EndedRound[] =>
  rounds.filter((round) => round.result === 'kept')

type ListedRound = GoalRoundView & { stands: GoalRoundShown }

/** The rounds there is something to say of, oldest first: those that ended, and the one that stands still. */
function listedRounds(loop: Pick<GoalLoopView, 'rounds'>): ListedRound[] {
  const paused = goalPausedRound(loop)
  return [
    ...goalEndedRounds(loop).map((round) => ({ ...round, stands: round.result })),
    ...(paused ? [{ ...paused, stands: 'paused' as const }] : []),
  ].sort((a, b) => a.n - b.n)
}

function roundLine(round: GoalRoundView): string {
  const { line, repairing } = COPY.rounds
  const name = COPY.roundName(round.n)
  const repairs = goalRoundRepairs(round)
  return line(
    repairs ? repairing(name, repairs) : name,
    round.paused && !round.result ? COPY.paused.at(goalPausedStep(round)) : round.why,
  )
}

/** Where the paused round of a loop stands and that it goes on from there, or that nothing kept was lost. */
function whatIsKept(loop: GoalLoopView): string {
  const round = goalPausedRound(loop)
  if (!round) return COPY.banner.nothingLost
  return COPY.paused.stopped(COPY.roundName(round.n), goalPausedStep(round))
}

/** What a loop's pill says. Pure. */
export function goalLoopToneKey(loop: Pick<GoalLoopView, 'state' | 'waits'>): GoalLoopToneKey {
  if (goalLoopWaitsForAgent(loop)) return 'waiting'
  const isFault = loop.waits?.kind === 'host-fault' && !loop.waits.forAgent
  return loop.state === 'needs' && isFault ? 'fault' : loop.state
}

const isOver = (loop: Pick<GoalLoopView, 'state'>): boolean =>
  loop.state === 'stopped' || loop.state === 'ended'

/** Whether a loop can be stopped: until it has ended, one that waits included. Pure. */
export function goalLoopCanStop(loop: Pick<GoalLoopView, 'state'>): boolean {
  return !isOver(loop) && loop.state !== 'reached'
}

/** What stands behind the fixed words of a wait: the reason alone, without its full stop. */
function reasonOf(text: string, words: (why: string) => string): string {
  const [before = ''] = words('\n').split('\n')
  const why = text.startsWith(before) ? text.slice(before.length) : text
  return why.trim()
}

const withoutStop = (text: string): string => text.replace(/\.$/, '')

const [PARTLY_IN = ''] = GOAL_LOOP_TEXT.wait.partlyBroughtIn('\n').split('\n')

/** Whether it waits because an approved change is in the project, and only the person's checkout did not follow. */
const isPartlyIn = ({ waits }: GoalLoopView): boolean =>
  waits?.kind === 'host-fault' && waits.text.startsWith(PARTLY_IN)

/** What stopped it, twice: a round that could not be measured, or something before that. */
function faultOf(loop: GoalLoopView, why: string): Pick<GoalLoopBanner, 'title' | 'body'> {
  const { banner } = COPY
  const last = [...loop.rounds].sort((a, b) => b.n - a.n)[0]
  const measuring = last?.steps.some(
    (step) =>
      step.name === GOAL_ROUND_MEASURE_STEP && (step.state === 'bad' || step.state === 'paused'),
  )
  return {
    title: measuring ? banner.notMeasured : banner.couldNotRun,
    body: banner.faultBody(why, whatIsKept(loop)),
  }
}

function bannerOf(loop: GoalLoopView): GoalLoopBanner | undefined {
  const { banner } = COPY
  const goOn = [{ kind: 'go-on' as const, label: banner.goOn }]
  if (loop.state === 'reached') {
    return {
      kind: 'reached',
      tone: 'done',
      title: banner.reached(goalNumber(loop.now)),
      body: banner.reachedBody,
      actions: [{ kind: 'new-loop', label: banner.newLoop }],
    }
  }
  if (loop.state === 'budget') {
    const paused = goalPausedRound(loop)
    const next = paused
      ? COPY.paused.stopped(
          COPY.roundName(paused.n),
          goalPausedStep(paused),
          goalRoundGoesOn(loop, paused),
        )
      : banner.nextRound
    return {
      kind: 'budget',
      tone: 'working',
      title: banner.budget,
      body: banner.budgetBody(goalCost(loop.spentUsd), goalBudget(loop.budgetUsd), next),
      actions: GOAL_LOOP_BUDGET_STEPS.map((byUsd) => ({
        kind: 'budget' as const,
        label: banner.add(goalBudget(byUsd)),
        byUsd,
      })),
    }
  }
  if (loop.state !== 'needs' || !loop.waits || goalLoopWaitsForAgent(loop)) return undefined
  if (loop.waits.forAgent) {
    return {
      kind: 'fault',
      tone: 'on_hold',
      title: banner.noAgent,
      body: banner.noAgentBody(
        goalAgentsAway(loop) || goalSentence(loop.waits.text),
        loop.agents.length,
        whatIsKept(loop),
      ),
      actions: goOn,
    }
  }
  if (isPartlyIn(loop)) {
    return {
      kind: 'fault',
      tone: 'stuck',
      title: banner.checkoutBehind,
      body: loop.waits.text,
      actions: goOn,
    }
  }
  if (loop.waits.kind === 'host-fault') {
    const why = goalFaultReason(loop, loop.waits.text)
    return {
      kind: 'fault',
      tone: 'stuck',
      ...faultOf(loop, goalSentence(goalCapital(why))),
      actions: goOn,
    }
  }
  if (loop.waits.kind === 'not-confirmed') {
    const why = reasonOf(loop.waits.text, GOAL_LOOP_TEXT.wait.notConfirmed)
    const paused = goalPausedRound(loop)
    const moved = banner.movedBody(withoutStop(why))
    return {
      kind: 'moved',
      tone: 'on_hold',
      title: banner.moved,
      body: paused ? `${moved} ${COPY.paused.endsToo(COPY.roundName(paused.n))}` : moved,
      actions: goOn,
    }
  }
  return undefined
}

function sinceOf(
  loop: GoalLoopView,
  look: GoalLoopLook | undefined,
  now: number,
): GoalLoopSinceView | undefined {
  if (!look) return undefined
  const fresh = listedRounds(loop).filter((round) => endOf(round) > look.at)
  const isFresh = ({ n }: GoalRoundView) => fresh.some((round) => round.n === n)
  const counted = [...fresh, ...loop.rounds.filter((of) => !isEnded(of) && !isFresh(of))]
  const costUsd = counted.reduce((sum, round) => sum + round.costUsd, 0)
  const estimatedUsd = counted.reduce((sum, round) => sum + (round.estimatedUsd ?? 0), 0)
  return {
    title: COPY.look.title,
    ago: goalAgo(now, look.at),
    number: COPY.look.number(goalNumber(look.value), goalNumber(loop.now)),
    measure: loop.measure.toLowerCase(),
    rounds: COPY.look.rounds(fresh.length),
    results: GOAL_ROUNDS_IN_ORDER.map((result) => ({
      result,
      count: fresh.filter((round) => round.stands === result).length,
    }))
      .filter(({ count }) => count > 0)
      .map(({ result, count }) => `${count} ${GOAL_ROUND_RESULTS[result].label.toLowerCase()}`)
      .join(', '),
    costUsd,
    cost: goalCost(costUsd, estimatedUsd),
    name: loop.name,
    lines: fresh.map((round) => ({
      n: round.n,
      result: round.stands,
      tried: goalRoundTried(round),
    })),
  }
}

/** How far the loop is from where it began to its target, 0 to 1. */
function shareDone(loop: GoalLoopView): number {
  if (loop.start === undefined || loop.now === undefined) return 0
  if (loop.now <= loop.target) return 1
  return Math.max(0, (loop.start - loop.now) / (loop.start - loop.target))
}

function tilesOf(loop: GoalLoopView): GoalLoopTile[] {
  const { tiles } = COPY
  const ended = goalEndedRounds(loop)
  const kept = keptOf(ended)
  const since = [...ended].reverse().findIndex((round) => round.result === 'kept')
  const toGo =
    loop.now === undefined
      ? tiles.notRead
      : loop.now <= loop.target
        ? tiles.there
        : tiles.toGo(goalNumber(loop.now - loop.target))
  return [
    {
      key: 'measure',
      label: loop.measure,
      value: goalNumber(loop.now),
      sub: loop.start === undefined ? tiles.notRead : tiles.from(goalNumber(loop.start)),
    },
    {
      key: 'target',
      label: tiles.target,
      value: goalNumber(loop.target),
      sub: toGo,
      bar: shareDone(loop),
    },
    {
      key: 'rounds',
      label: tiles.rounds,
      value: goalNumber(ended.length),
      sub: kept.length === 0 ? tiles.noneKept : tiles.kept(kept.length, since),
    },
    {
      key: 'budget',
      label: tiles.budget,
      value: goalCost(loop.spentUsd),
      sub: (loop.estimatedUsd ? tiles.ofEstimated : tiles.of)(goalBudget(loop.budgetUsd)),
      bar: loop.budgetUsd > 0 ? Math.min(1, loop.spentUsd / loop.budgetUsd) : 1,
      ...(loop.spentUsd >= loop.budgetUsd ? { spent: true as const } : {}),
    },
  ]
}

/** What stands in “Working now” of a loop without any steps to show. */
function quietOf(loop: GoalLoopView): string {
  if (loop.state === 'working') {
    return goalEndedRounds(loop).length === 0 ? COPY.now.before : COPY.now.between
  }
  const isSignOff = loop.state === 'needs' && loop.waits?.kind === 'sign-off'
  return isSignOff ? COPY.now.afterSignOff : COPY.now.notRunning
}

/** What the host says of a sign-off beyond that it waits: nothing was brought in, and why. */
function noticeOf({ waits }: GoalLoopView): string | undefined {
  if (!waits?.signOff || waits.text === GOAL_LOOP_TEXT.wait.signOff(waits.signOff.batch)) {
    return undefined
  }
  return waits.text || undefined
}

/** The page of a loop: everything but its rounds' list and the panels. Pure. */
export function goalLoopDashboard(
  loop: GoalLoopView,
  {
    now,
    look,
    stopAsked = false,
    modelName,
  }: {
    now: number
    look?: GoalLoopLook | undefined
    stopAsked?: boolean
    modelName?: GoalAgentModelName
  },
): GoalLoopDashboard {
  const model = modelName?.(loop.agent)
  const banner = bannerOf(loop)
  const since = sinceOf(loop, look, now)
  const { signOff } = loop.waits ?? {}
  const canStop = goalLoopCanStop(loop)
  const work = goalLoopWork(loop, now, modelName)
  const isEmpty = loop.start === undefined && loop.rounds.length === 0
  const notice = noticeOf(loop)
  return {
    id: loop.id,
    header: {
      name: loop.name,
      tone: GOAL_LOOP_TONES[goalLoopToneKey(loop)],
      kind: COPY.mainLoop,
      since: COPY.since(goalDay(loop.startedAt)),
      ...(work ? { now: { text: work.line, tone: GOAL_WORK_MOOD_TONES[work.mood] } } : {}),
      agent: { ...processRunModelChip(loop.agent), ...(model ? { model } : {}) },
      canStop,
      canStartAgain: isOver(loop),
      ...(stopAsked && canStop
        ? { stopAsk: loop.rounds.every(isEnded) ? COPY.stop.ask : COPY.stop.askWithRound }
        : {}),
    },
    ...(banner ? { banner } : {}),
    ...(since ? { since } : {}),
    tiles: tilesOf(loop),
    chart: {
      title: loop.measure,
      meta: COPY.chart.lowerIsBetter,
      data: goalLoopChart(loop, { now, look }),
      ...(isEmpty ? { empty: COPY.chart.empty } : {}),
    },
    ...(signOff
      ? {
          needs: {
            title: COPY.needs.signOff(signOff.rounds.length),
            line: COPY.needs.line(loop.name, goalNumber(signOff.before), goalNumber(signOff.after)),
            ...(notice ? { notice } : {}),
          },
        }
      : {}),
    ...(work ? { work } : { quiet: quietOf(loop) }),
    goal: {
      about: loop.about,
      rows: [
        { label: COPY.goal.measure, values: [COPY.goal.measureLine(loop.measure)] },
        { label: COPY.goal.target, values: [goalNumber(loop.target)] },
        { label: COPY.goal.budget, values: [goalBudget(loop.budgetUsd)] },
        { label: COPY.goal.limits, values: loop.limits },
      ],
      fixed: COPY.goal.fixed,
    },
  }
}

/** The rounds' list, newest first, the paused one with them, and the last look between the rounds it parts. Pure. */
export function goalRoundRows(
  loop: GoalLoopView,
  {
    now,
    look,
    only,
    all,
  }: { now: number; look?: GoalLoopLook | undefined; only: 'all' | 'kept'; all: boolean },
): GoalRoundRows {
  const ended = goalEndedRounds(loop)
  const kept = keptOf(ended)
  const rounds = listedRounds(loop)
  const listed = rounds.filter(({ stands }) => only === 'all' || stands === 'kept').reverse()
  const paused = rounds.length - ended.length
  const done = COPY.rounds.done(ended.length, kept.length)
  const shown = all ? listed : listed.slice(0, GOAL_LOOP_ROUNDS_SHOWN)
  const isBeforeFirst = loop.state === 'working' && loop.rounds.length === 0
  const firstSeen = look ? shown.findIndex((round) => endOf(round) <= look.at) : -1
  return {
    meta: paused > 0 ? COPY.rounds.donePaused(done, paused) : done,
    rows: shown.map((round, at) => ({
      n: round.n,
      result: round.stands,
      resultLabel: GOAL_ROUND_RESULTS[round.stands].label,
      tried: goalRoundTried(round),
      line: roundLine(round),
      when: goalAgo(now, endOf(round)),
      duration: goalDuration(endOf(round) - round.startedAt),
      costUsd: round.costUsd,
      cost: goalCost(round.costUsd, round.estimatedUsd),
      lookAbove: at > 0 && at === firstSeen,
    })),
    ...(listed.length > GOAL_LOOP_ROUNDS_SHOWN
      ? { more: all ? COPY.rounds.showFewer : COPY.rounds.showAll(listed.length) }
      : {}),
    ...(rounds.length > 0
      ? {}
      : { empty: isBeforeFirst ? COPY.rounds.noneBefore : COPY.rounds.none }),
    ...(look && firstSeen > 0 ? { lookLine: COPY.look.line(goalAgo(now, look.at)) } : {}),
  }
}

/** A test's name and file, out of its id. Pure. */
export function goalTestLine(id: string, now?: GoalLostTest['now']): GoalTestLine {
  const at = id.indexOf(GOAL_TEST_ID_SEPARATOR)
  return {
    id,
    ...(at < 0
      ? { name: id }
      : { name: id.slice(at + GOAL_TEST_ID_SEPARATOR.length), file: id.slice(0, at) }),
    ...(now && now !== 'failed' ? { note: now } : {}),
  }
}

const testsOf = (
  title: (count: number) => string,
  tests: GoalTestLine[],
): { title: string; tests: GoalTestLine[] } | undefined =>
  tests.length > 0 ? { title: title(tests.length), tests } : undefined

function lookLine({ text, path, line }: GoalShownItem, round?: number): GoalLookLine {
  return {
    text,
    ...(path && !text.includes(path)
      ? { where: line === undefined ? path : `${path}:${line}` }
      : {}),
    ...(round === undefined ? {} : { round }),
  }
}

function evidenceOf(round: GoalRoundView, modelName?: GoalAgentModelName): GoalRoundEvidence {
  const agents = goalRoundAgentsUsed(round, modelName)
  const base = {
    n: round.n,
    tried: goalRoundTried(round),
    line: roundLine(round),
    ...(agents ? { agents } : {}),
  }
  const isPaused = !round.result
  if (round.after === undefined && !isPaused) return base
  const lines = round.shownFirst.map((item) => lookLine(item))
  const title = lines.length > 0 ? COPY.round.lookFirst : COPY.round.nothingFirst
  const repaired = testsOf(
    COPY.round.repaired,
    round.repaired.map((id) => goalTestLine(id)),
  )
  const lost = testsOf(
    COPY.round.broken,
    round.lost.map((test) => goalTestLine(test.id, test.now)),
  )
  return {
    ...base,
    ...(isPaused && lines.length === 0 ? {} : { first: { title, lines } }),
    ...(repaired ? { repaired } : {}),
    ...(lost ? { lost } : {}),
    ...(round.review ? { review: { title: COPY.round.reviewer, text: round.review.text } } : {}),
    ...(round.commit ? { diff: { from: round.from, commit: round.commit } } : {}),
  }
}

/**
 * Whether an approved batch may be on its way into the project: what the loop
 * is at says so, except between two pieces of work and where the host holds it
 * up. The answer does not tell those from a batch not yet confirmed.
 */
const mayBeComingIn = ({ rounds, state, waits, work }: GoalLoopView): boolean => {
  if (work) return work.at === 'bring-in'
  const isHeldUp = waits?.kind === 'host-fault' && !waits.forAgent
  const isOwnFault = rounds.some(
    ({ result, paused }) => !result && (!paused || paused.cause === 'host-fault'),
  )
  return !isOwnFault && (state === 'working' || isHeldUp)
}

/** By how much a round that was dropped for what it broke had repaired more than that; 0 for any other. */
const gainOf = ({ result, cause, commit, repaired, lost }: GoalRoundView): number =>
  result === 'dropped' && cause === 'damage' && commit
    ? Math.max(0, repaired.length - lost.length)
    : 0

/** What becomes of the work of a round that was taken off. */
function takenOffNote({ rounds }: GoalLoopView, round: GoalRoundView): string {
  const { repairedBy, mayBeRepaired, passedOver, takenOff } = COPY.round
  const repair = rounds.filter(({ repairs }) => repairs === round.n).pop()
  if (repair) return repairedBy(COPY.roundName(repair.n))
  const before = rounds.find(({ n }) => n === round.repairs)
  if (gainOf(round) <= (before ? gainOf(before) : 0)) return takenOff
  return round.passedOver ? passedOver(round.passedOver) : mayBeRepaired
}

/** How a round goes on that stands still, or whether one that ended was taken off, is gone on from, or is in the project. */
function noteOf(loop: GoalLoopView, round: GoalRoundView): string {
  const { round: words, paused: ofPaused } = COPY
  const paused = goalPausedRound({ rounds: [round] })
  if (paused) {
    if (loop.waits?.kind === 'not-confirmed') return ofPaused.endsHere
    const when = goalRoundGoesOn(loop, paused)
    return when ? ofPaused.note(goalPausedStep(paused), when) : ofPaused.kept
  }
  if (round.result === 'void' && round.cause === 'rejected') return ofPaused.ended
  if (round.result !== 'kept') return takenOffNote(loop, round)
  if (round.broughtIn) return words.signedOff
  return mayBeComingIn(loop) ? words.kept : words.keptOnly
}

/** What stands after the name of a round's step, where there is something to say of it. */
function stepNote({ stands, cause }: ListedRound, state: GoalRoundStepState): string | undefined {
  const { round: words } = COPY
  if (state === 'paused') return words.paused
  if (state === 'off') return stands === 'paused' ? words.toCome : words.notReached
  if (state !== 'bad') return undefined
  return cause === 'rejected' ? words.notFinished : words.failed
}

/** One round, opened: it ended, or stands still. Absent for one that is not there or at work. Pure. */
export function goalRoundPanel(
  loop: GoalLoopView,
  n: number,
  modelName?: GoalAgentModelName,
): GoalRoundPanel | undefined {
  const listed = listedRounds(loop)
  const at = listed.findIndex((round) => round.n === n)
  const round = listed[at]
  if (!round) return undefined
  const view = GOAL_ROUND_RESULTS[round.stands]
  const { round: words } = COPY
  const earlier = listed[at - 1]
  const later = listed[at + 1]
  const paused = goalPausedRound({ rounds: [round] })
  return {
    kind: 'round',
    ...evidenceOf(round, modelName),
    title: COPY.roundName(round.n),
    result: round.stands,
    resultLabel: view.label,
    tone: view.tone,
    meta: `${loop.name} · ${goalStamp(endOf(round))}`,
    ...(round.repairs === undefined
      ? {}
      : {
          repairs: {
            lead: COPY.repairs.lead,
            name: COPY.repairs.name(round.repairs),
            n: round.repairs,
          },
        }),
    measure: loop.measure,
    number:
      round.after === undefined
        ? paused
          ? words.notMeasuredYet
          : words.notMeasured
        : COPY.look.number(goalNumber(round.before), goalNumber(round.after)),
    why: paused ? goalPauseReason(loop, paused) : round.why,
    steps: round.steps.map(({ name, state }) => {
      const note = stepNote(round, state)
      return { name, state, label: note ? `${name} · ${note}` : name }
    }),
    duration: goalDuration(endOf(round) - round.startedAt),
    costUsd: round.costUsd,
    cost: goalCost(round.costUsd, round.estimatedUsd),
    note: noteOf(loop, round),
    ...(earlier ? { earlier: earlier.n } : {}),
    ...(later ? { later: later.n } : {}),
  }
}

/** Two changes are one when both ends are. Pure. */
export function goalLoopDiffKey({ from, commit }: GoalLoopDiffRef): string {
  return `${from}..${commit}`
}

/** A change as it is read: its size, then each file, one without a patch with why. Pure. */
export function goalLoopDiffView(diff: GitDiffSummary): GoalLoopDiffView {
  return {
    files: COPY.round.files(diff.files.length),
    added: `+${diff.insertions}`,
    removed: `−${diff.deletions}`,
    changes: diff.files.map((file) => {
      const patch = file.patch || getFilePatch(diff.patch, file.path)
      return {
        ...gitDiffChangeFile({ ...file, ...(patch ? { patch } : {}) }),
        additions: file.additions,
        deletions: file.deletions,
      }
    }),
  }
}

/** The sign-off that waits, opened. Absent when none does. Pure. */
export function goalSignOffPanel(
  loop: GoalLoopView,
  modelName?: GoalAgentModelName,
): GoalSignOffPanel | undefined {
  const { waits } = loop
  const pack = waits?.signOff
  if (!waits || !pack) return undefined
  const { signOff } = COPY
  const roundOf = (n: number) => loop.rounds.find((round) => round.n === n)
  const kept = pack.rounds.flatMap((n) => roundOf(n) ?? [])
  const notKept = pack.dropped.flatMap((n) => roundOf(n) ?? [])
  const first = pack.shownFirst.map((item) => {
    const round = kept.find((r) =>
      r.shownFirst.some(
        (own) => own.text === item.text && own.path === item.path && own.line === item.line,
      ),
    )
    return lookLine(item, round?.n)
  })
  const whole = { from: pack.confirmation.devSha, commit: pack.confirmation.commit }
  const rounds = kept.map((round) => {
    const things = round.shownFirst.length
    const line = roundLine(round)
    return {
      ...evidenceOf(round, modelName),
      rowLine: things > 0 ? `${line} · ${signOff.lookAt(things)}` : line,
    }
  })
  const unstable = testsOf(
    signOff.unstable,
    pack.unstable.map((id) => goalTestLine(id)),
  )
  const ignored = testsOf(
    signOff.ignored,
    pack.ignored.map((id) => goalTestLine(id)),
  )
  const notice = noticeOf(loop)
  const paused = goalPausedRound(loop)
  return {
    kind: 'sign-off',
    title: signOff.title(kept.length),
    name: loop.name,
    headline: signOff.headline(
      goalNumber(pack.before),
      goalNumber(pack.after),
      loop.measure.toLowerCase(),
    ),
    ...(notice ? { notice } : {}),
    ...(paused
      ? {
          paused: {
            title: COPY.paused.line(COPY.roundName(paused.n), goalPausedStep(paused)),
            text: signOff.paused(goalRoundAfterApproval(loop, paused)),
            ifRejected: signOff.pausedRejected(COPY.roundName(paused.n)),
          },
        }
      : {}),
    checks: [
      signOff.measuredAgain(goalNumber(pack.after)),
      signOff.nothingBroken,
      signOff.onlyAllowed,
      ...pack.confirmation.checks.filter((check) => check.passed).map((check) => check.label),
    ],
    ...(first.length > 0 ? { first: { title: COPY.round.lookFirst, lines: first } } : {}),
    rounds,
    whole: { title: signOff.whole, diff: whole },
    ...(pack.confirmation.compared
      ? { compared: { title: signOff.compared, text: pack.confirmation.compared } }
      : {}),
    ...(unstable ? { unstable } : {}),
    ...(notKept.length > 0
      ? {
          notKept: {
            title: signOff.notKept(notKept.length),
            lines: notKept.map((round) => signOff.notKeptLine(goalRoundTried(round), round.why)),
          },
        }
      : {}),
    ...(ignored ? { ignored } : {}),
    limits: pack.limits,
    commit: pack.confirmation.commit,
    diffs: [...rounds.flatMap((round) => round.diff ?? []), whole],
  }
}

/** Whether everything a sign-off is decided on has been read: Approve is off until then. Pure. */
export function goalSignOffReady(
  panel: Pick<GoalSignOffPanel, 'diffs'>,
  diffs: Readonly<Record<string, GoalLoopDiffState>>,
): boolean {
  return panel.diffs.every((ref) => diffs[goalLoopDiffKey(ref)]?.state === 'read')
}

/** The files of a sign-off's changes that are too large to be shown, said once each. Pure. */
export function goalSignOffTooLarge(
  panel: Pick<GoalSignOffPanel, 'diffs'>,
  diffs: Readonly<Record<string, GoalLoopDiffState>>,
): string | undefined {
  const paths = panel.diffs.flatMap((ref) => {
    const held = diffs[goalLoopDiffKey(ref)]
    if (held?.state !== 'read') return []
    return held.diff.files.filter((file) => file.patchSuppressed === 'size').map(({ path }) => path)
  })
  return paths.length > 0 ? COPY.signOff.tooLarge([...new Set(paths)]) : undefined
}

/** The goals a start offers; the first one is chosen until the person picks. Pure. */
export function goalLoopStartView(
  goals: readonly GoalSummary[],
  { chosen, busy }: { chosen?: string | undefined; busy: boolean },
): GoalLoopStartView {
  const pick = goals.some((goal) => goal.id === chosen) ? chosen : goals[0]?.id
  return { goals: goals.map((goal) => ({ ...goal, chosen: goal.id === pick })), busy }
}

/** What the Loop tab's nav row shows of a project's loop, and the one line it does it in. Pure. */
export function goalLoopNavState(
  answer: GoalLoopAnswer | undefined,
  now: number,
): GoalLoopNavState {
  const loop = answer?.loop
  if (!loop) return undefined
  const isStill = goalLoopWaitsForAgent(loop) || loop.state === 'stopped'
  const state = isStill ? 'waiting' : loop.state
  if (state !== 'needs' && state !== 'working' && state !== 'waiting') return undefined
  const line = goalLoopWork(loop, now)?.line
  return {
    state,
    ...(line ? { line } : {}),
    ...(loop.live ? { runId: loop.live.runId } : {}),
  }
}
