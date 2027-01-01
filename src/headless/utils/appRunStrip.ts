import type {
  ProcessLedgerEntry,
  ProcessParkChoice,
  ProcessResumeChoice,
  ProcessRun,
  ProcessStepState,
  ProcessWaitingAsk,
  ProcessWaitingRequest,
} from 'thefactory-tools/types'
import {
  isProcessIntegrationRequired,
  isProcessOneShot,
  isReflectedPark,
  processRunParkChoices,
  processRunRevivable,
  processStepStates,
  processWaitingOpenItems,
} from 'thefactory-tools/utils'

import { parseQuestionPayload } from './agentQuestions'
import { QUESTION_ACTION_KIND } from './agentQuestionConstants'
import {
  APP_RUN_STRIP_ASK_MAX,
  APP_RUN_STRIP_COPY as COPY,
  APP_RUN_STRIP_DECLINE_NOTE,
  APP_RUN_STRIP_FAILURES,
  APP_RUN_STRIP_FEED_MAX,
  APP_RUN_STRIP_OPTIONS_MAX,
  APP_RUN_STRIP_PAUSES,
  APP_RUN_STRIP_PRESSED,
  APP_RUN_STRIP_PROGRESS_MIN,
} from './appRunStripConstants'
import type {
  AppRunStripActivity,
  AppRunStripAnswer,
  AppRunStripInput,
  AppRunStripLine,
  AppRunStripPress,
  AppRunStripStep,
  AppRunStripView,
} from './appRunStripTypes'
import { isTechnicalText, plainActivityLines, plainLine, publicSiteOf } from './plainActivity'
import { agentPauseClockTime, processAgentPauseOf } from './processAgentPause'
import type { ProcessRunWithPause } from './processAgentPauseTypes'
import { isProcessRunActive } from './processRunCurrent'
import { isProcessParkWaitingElsewhere } from './processRunWait'
import type { ProjectView } from './projectViewTypes'

type Standing = Pick<AppRunStripView, 'state' | 'title' | 'line' | 'answers' | 'reply'>

const OPEN: AppRunStripAnswer = {
  key: 'open',
  label: COPY.open,
  primary: true,
  action: { kind: 'open' },
}

/**
 * The run the strip is about, of a list that is newest first: one that waits
 * for the person, else one that works, else the newest. Dev counts one-shot
 * runs only, as its Processes tab has the others; Template has no such tab, so
 * there every run counts. Pure.
 */
export function appRunStripRun<T extends Pick<ProcessRun, 'plan' | 'parentRunId' | 'status'>>(
  runs: readonly T[],
  view: ProjectView,
): T | undefined {
  const own = runs.filter(
    (run) => !run.parentRunId && (view === 'template' || isProcessOneShot(run.plan)),
  )
  return own.find((run) => run.status === 'parked') ?? own.find(isProcessRunActive) ?? own[0]
}

function needsYou(line: string, answers: AppRunStripAnswer[], reply?: Standing['reply']): Standing {
  return { state: 'needs-you', title: COPY.needsYou, line, answers, ...(reply ? { reply } : {}) }
}

function resumeAnswer(
  choice: ProcessResumeChoice,
  label: string,
  extra: { key?: string; note?: string; primary?: boolean } = {},
): AppRunStripAnswer {
  return {
    key: extra.key ?? choice,
    label,
    ...(extra.primary ? { primary: true as const } : {}),
    action: { kind: 'resume', choice, ...(extra.note ? { note: extra.note } : {}) },
  }
}

const HOST = /^[a-z0-9]([a-z0-9.-]*[a-z0-9])?(:\d+)?$/i
const PACKAGE = /^@?[\w.-]+(\/[\w.-]+)?$/

/**
 * What a permission asks, naming exactly the site or package it is for;
 * `undefined` for one that cannot be named, which is read in the full run
 * before it is decided.
 */
function permissionLine(request: ProcessWaitingRequest | undefined): string | undefined {
  if (!request) return undefined
  if (request.actionKind === 'network-unlock') {
    return request.host && HOST.test(request.host) ? COPY.site(request.host) : undefined
  }
  if (request.actionKind === 'external-fetch') {
    const site = publicSiteOf(request.url)
    return site ? COPY.site(site) : undefined
  }
  if (request.actionKind === 'install-package') {
    const name = request.packageName
    return name && PACKAGE.test(name) ? COPY.install(name) : undefined
  }
  return undefined
}

function permissionStanding(ask: ProcessWaitingAsk): Standing {
  const items = ask.items
  if (items) {
    const [open] = processWaitingOpenItems(ask)
    const line = permissionLine(open?.request)
    if (!open || !line) return needsYou(COPY.permission, [OPEN])
    const { actionId } = open.request
    const at = items.indexOf(open) + 1
    return needsYou(items.length > 1 ? `${line} ${COPY.of(at, items.length)}` : line, [
      {
        key: `allow:${actionId}`,
        label: COPY.allow,
        primary: true,
        action: { kind: 'request', actionId, choice: 'allow' },
      },
      {
        key: `decline:${actionId}`,
        label: COPY.dontAllow,
        action: { kind: 'request', actionId, choice: 'decline' },
      },
    ])
  }
  const line = permissionLine(ask.request)
  if (!line) return needsYou(COPY.permission, [OPEN])
  return needsYou(line, [
    resumeAnswer('allow', COPY.allow, { primary: true }),
    resumeAnswer('decline', COPY.dontAllow, { note: APP_RUN_STRIP_DECLINE_NOTE }),
  ])
}

function askWords(ask: ProcessWaitingAsk): { words: string; options: string[] } {
  const offered = (ask.options ?? []).map((option) => option.label)
  if (ask.request?.actionKind === QUESTION_ACTION_KIND && ask.request.args) {
    const asked = parseQuestionPayload(ask.request.args)
    const options = asked.options?.map((option) => option.label) ?? offered
    return { words: [asked.question, asked.context].filter(Boolean).join(' '), options }
  }
  const needed = ask.request?.args?.needFromPerson
  if (ask.kind === 'blocker' && typeof needed === 'string' && needed.trim()) {
    return { words: needed, options: offered }
  }
  return { words: ask.detail, options: offered }
}

function questionStanding(ask: ProcessWaitingAsk, choices: readonly ProcessParkChoice[]): Standing {
  const { words, options } = askWords(ask)
  const line = words.replace(/\s+/g, ' ').trim()
  const blocker = ask.kind === 'blocker'
  const readable =
    line !== '' &&
    line.length <= APP_RUN_STRIP_ASK_MAX &&
    options.length <= APP_RUN_STRIP_OPTIONS_MAX &&
    !ask.preExistingBreak &&
    !(ask.options ?? []).some((option) => option.kind === 'release') &&
    !(blocker && isTechnicalText(line)) &&
    choices.some((offer) => offer.choice === 'more-info')
  if (!readable) return needsYou(blocker ? COPY.blocked : COPY.question, [OPEN])
  const ready = options.map((label, i) =>
    resumeAnswer('more-info', label, { key: `option:${i}`, note: label, primary: i === 0 }),
  )
  const sorted =
    blocker && choices.some((offer) => offer.choice === 'resolved')
      ? [resumeAnswer('resolved', COPY.sorted, { primary: ready.length === 0 })]
      : []
  return needsYou(line, [...ready, ...sorted], { choice: 'more-info' })
}

function stoppedStanding(why: string, answers: AppRunStripAnswer[]): Standing {
  return { state: 'stopped', title: COPY.stopped, line: `${why} ${COPY.kept}`, answers }
}

function againAnswer(choices: readonly ProcessParkChoice[], label: string): AppRunStripAnswer {
  const offer = choices.find((one) => one.choice === 'retry')
  return offer
    ? { key: 'retry', label, primary: true, action: { kind: 'retry', offer } }
    : { ...OPEN, label: COPY.look }
}

function gateStanding(run: ProcessRun, choices: readonly ProcessParkChoice[]): Standing {
  const step = run.plan.steps.find((one) => one.id === run.park?.stepId)
  const simple =
    step !== undefined &&
    step.gateKind === undefined &&
    !isProcessIntegrationRequired(run, step.id) &&
    choices.some((offer) => offer.choice === 'approve')
  if (!simple) return needsYou(COPY.gate, [OPEN])
  return needsYou(COPY.gate, [
    resumeAnswer('approve', COPY.approve, { primary: true }),
    { key: 'open', label: COPY.look, action: { kind: 'open' } },
  ])
}

function failureOf(run: ProcessRun): string {
  const ask = run.park?.ask
  const stepId = run.park?.stepId ?? run.cursor?.stepId
  const last = run.ledger.filter((entry) => entry.stepId === stepId).at(-1)
  const kind = ask?.failureKind ?? last?.agentNotStartedKind
  return (kind && APP_RUN_STRIP_FAILURES[kind]) || COPY.wentWrong
}

/** Where a parked run stands: `run` holds the stop itself. */
function parkedStanding(run: ProcessRun): Standing {
  const park = run.park
  if (!park || isReflectedPark(park)) return needsYou(COPY.other, [OPEN])
  const choices = processRunParkChoices(run)
  const { ask } = park
  if (park.baseConflict) return needsYou(COPY.other, [OPEN])
  switch (park.reason) {
    case 'gate':
      return gateStanding(run, choices)
    case 'step-waiting':
      if (!ask) return needsYou(COPY.other, [OPEN])
      if (ask.agentFailed) {
        return stoppedStanding(failureOf(run), [againAnswer(choices, COPY.again)])
      }
      return ask.kind === 'permission' ? permissionStanding(ask) : questionStanding(ask, choices)
    case 'step-failed':
    case 'step-errored':
    case 'step-unchecked':
    case 'loop-exhausted':
      return stoppedStanding(failureOf(run), [againAnswer(choices, COPY.again)])
    case 'time-spent':
      return needsYou(COPY.time, [againAnswer(choices, COPY.carryOn)])
    case 'turn-limit':
      return needsYou(COPY.turns, [againAnswer(choices, COPY.carryOn)])
    case 'budget-spent':
    case 'spend-limit':
      return needsYou(COPY.spending, [OPEN])
    default:
      return needsYou(COPY.other, [OPEN])
  }
}

function waitingLine(run: ProcessRun, current: ProcessStepState | undefined): string | undefined {
  const outside = run.park?.ask?.outside
  if (outside && !outside.arrived) {
    const awaits = plainLine(outside.awaits)
    return awaits ? COPY.waitingFor(awaits) : COPY.waitingElsewhere
  }
  if (run.status === 'parked' && isProcessParkWaitingElsewhere(run.park)) {
    return COPY.waitingElsewhere
  }
  if (current?.networkWait) return COPY.waitingNetwork
  if (run.status === 'pending') return COPY.waitingTurn
  return undefined
}

function standingOf(
  run: ProcessRunWithPause,
  holder: ProcessRunWithPause,
  current: ProcessStepState | undefined,
  feed: readonly AppRunStripLine[],
): Standing {
  if (run.status === 'succeeded') {
    const last = run.ledger.filter((entry) => entry.outcome === 'passed').at(-1)
    return {
      state: 'finished',
      title: COPY.ready(run.title.trim().replace(/[.!:]+$/, '')),
      line: plainLine(last?.summary) ?? COPY.everythingDone,
      answers: [],
    }
  }
  if (run.status === 'cancelled') {
    const again: AppRunStripAnswer = {
      key: 'revive',
      label: COPY.again,
      primary: true,
      action: { kind: 'revive' },
    }
    return {
      state: 'stopped',
      title: COPY.stoppedByYou,
      line: COPY.kept,
      answers: processRunRevivable(run) ? [again] : [],
    }
  }
  if (run.status === 'failed') {
    return { state: 'stopped', title: COPY.stopped, line: COPY.notDone, answers: [] }
  }
  const pause = processAgentPauseOf(run)
  if (pause) {
    const action = pause.canResume && pause.actions.includes('resume') ? 'resume' : 'retry'
    return stoppedStanding(APP_RUN_STRIP_PAUSES[pause.cause] ?? COPY.wentWrong, [
      { key: 'pause', label: COPY.again, primary: true, action: { kind: 'pause', action } },
    ])
  }
  const title = current?.step.name ?? COPY.starting
  const waiting = waitingLine(holder, current)
  if (waiting) return { state: 'waiting', title, line: waiting, answers: [] }
  if (run.status === 'parked') return parkedStanding(holder)
  return {
    state: 'working',
    title,
    line: feed[0]?.text ?? COPY.workingOn(title),
    answers: [],
  }
}

/** The plan's rows: the steps one step expanded into are one row. */
function rowsOf(states: readonly ProcessStepState[]): ProcessStepState[][] {
  const rows: ProcessStepState[][] = []
  for (const state of states) {
    if (state.step.enabled === false) continue
    const last = rows.at(-1)
    const fanOut = state.step.fanOut
    if (fanOut && last?.[0]?.step.fanOut === fanOut) last.push(state)
    else rows.push([state])
  }
  return rows
}

const settled = (state: ProcessStepState) =>
  state.status === 'done' && !state.requeued && !state.current

function stepsOf(run: ProcessRun, states: readonly ProcessStepState[]): AppRunStripStep[] {
  const ended = run.status === 'succeeded'
  return rowsOf(states)
    .filter((row) => !ended || row.some((state) => state.latest))
    .map((row) => ({
      id: row[0]!.step.id,
      name: row[0]!.step.name,
      state:
        ended || row.every(settled)
          ? ('done' as const)
          : row.some((state) => state.current || state.status === 'running')
            ? ('now' as const)
            : ('next' as const),
    }))
}

function progressOf(run: ProcessRun, steps: readonly AppRunStripStep[]): number {
  if (run.status === 'succeeded') return 1
  const done = steps.filter((step) => step.state === 'done').length
  const now = steps.some((step) => step.state === 'now') ? 0.5 : 0
  return Math.max(APP_RUN_STRIP_PROGRESS_MIN, (done + now) / Math.max(1, steps.length))
}

type Happened = { id: string; at: number; text: string }

function entryLines(entry: ProcessLedgerEntry, name: string): Happened[] {
  const lines: Happened[] = [
    {
      id: `${entry.id}:start`,
      at: entry.startedAt,
      text: entry.continues ? `Carried on: ${name}` : `Started: ${name}`,
    },
  ]
  if (entry.status !== 'done' || entry.endedAt === undefined) return lines
  const end = (text: string) => lines.push({ id: `${entry.id}:end`, at: entry.endedAt!, text })
  if (entry.outcome === 'waiting' && !entry.ask?.agentFailed) end(`${name} needed you`)
  else if (entry.outcome === 'passed') {
    const said = plainLine(entry.summary)
    end(said ? `${name} finished: ${said}` : `${name} finished`)
  } else if (entry.outcome !== 'skipped') end(`${name} stopped`)
  return lines
}

function activityLines({ entryId, messages }: AppRunStripActivity): Happened[] {
  return messages.flatMap((message, i) => {
    const at = Date.parse(message.startedAt ?? message.completedAt ?? '')
    if (Number.isNaN(at)) return []
    return plainActivityLines(message).map((text, n) => ({ id: `${entryId}:${i}:${n}`, at, text }))
  })
}

/** What happened on a run, newest first: its steps, and what their agents said and read. Pure. */
export function appRunStripFeed(
  run: ProcessRun,
  activity: readonly AppRunStripActivity[] = [],
): AppRunStripLine[] {
  const names = new Map(run.plan.steps.map((step) => [step.id, step.name]))
  const happened = [
    ...run.ledger.flatMap((entry) => {
      const name = names.get(entry.stepId)
      return name ? entryLines(entry, name) : []
    }),
    ...activity.flatMap(activityLines),
  ]
  return happened
    .map((line, order) => ({ ...line, order }))
    .sort((a, b) => a.at - b.at || a.order - b.order)
    .filter((line, i, all) => line.text !== all[i - 1]?.text)
    .reverse()
    .slice(0, APP_RUN_STRIP_FEED_MAX)
    .map(({ id, at, text }) => ({ id, at, time: agentPauseClockTime(at), text }))
}

function stopKeyOf(run: ProcessRunWithPause, holder: ProcessRun): string {
  return JSON.stringify([
    run.id,
    run.status,
    holder.id,
    holder.status,
    holder.park?.parkedAt,
    holder.park?.ask ? processWaitingOpenItems(holder.park.ask).map((i) => i.request.actionId) : [],
    processAgentPauseOf(run)?.entryId,
  ])
}

/**
 * The strip above a project's app for one one-shot run: where it stands in
 * plain words, what is happening, its steps, what happened so far, and what
 * the person can press. A stop mirrored from a nested run is answered on that
 * run (`nested`). A permission is offered to allow only when the strip can
 * name exactly what it is for; anything that needs more than buttons opens the
 * full run. Pure.
 */
export function appRunStripView({ run, nested, activity }: AppRunStripInput): AppRunStripView {
  const mirrored = run.status === 'parked' ? run.park?.childRunId : undefined
  const holder = mirrored && nested?.id === mirrored && nested.park ? nested : run
  const states = processStepStates(run)
  const current =
    states.find((state) => state.current && state.status !== 'done') ??
    states.find((state) => state.status === 'running') ??
    states.find((state) => state.current)
  const feed = appRunStripFeed(run, activity)
  const steps = stepsOf(run, states)
  const active = isProcessRunActive(run)
  return {
    runId: run.id,
    ...standingOf(run, holder, current, feed),
    progress: progressOf(run, steps),
    steps,
    feed,
    canStop: active,
    canDismiss: !active,
    stopKey: stopKeyOf(run, holder),
  }
}

/** The strip the moment something is pressed, ahead of the answer; as it is once the run moved on. Pure. */
export function appRunStripPressed(
  view: AppRunStripView,
  press: AppRunStripPress | undefined,
): AppRunStripView {
  if (!press || press.stopKey !== view.stopKey) return view
  const { reply: _reply, ...rest } = view
  const now = view.steps.find((step) => step.state === 'now')
  return {
    ...rest,
    state: press.kind === 'stop' ? 'stopped' : 'working',
    title: press.kind === 'stop' ? COPY.stoppedByYou : (now?.name ?? COPY.starting),
    line: APP_RUN_STRIP_PRESSED[press.kind],
    answers: [],
    canStop: false,
    canDismiss: false,
  }
}
