import type {
  ProcessPark,
  ProcessRun,
  ProcessWaitingAsk,
  ProcessWaitingRequest,
} from 'thefactory-tools/types'
import {
  isProcessRunRepoUnchanged,
  isProcessRunAwaitingIntegration,
  processRunDecision,
  processRunSendBackGateId,
  processRunStopHolder,
  processStepStates,
  processWaitingOpenRequests,
} from 'thefactory-tools/utils'

import type { ProcessRunChatNews } from './chatChannelTypes'
import { cleanCliToolName } from './cliRunner'
import { featureRequestChatContext } from './featureRequestView'
import { GROUP_SIGN_OFF_TEXT } from './groupSignOffConstants'
import { isHeldForGroupSignOff } from './groupSignOffHold'
import { latestProcessChecks } from './processChecksView'
import { processIntegrationView } from './processIntegration'
import { isOutsideWaitPending } from './processOutsideWait'
import { isProcessRunCurrent } from './processRunCurrent'
import {
  PROCESS_RUN_ATTENTION_SECTIONS,
  PROCESS_RUN_NEED_ACCEPT_HANDED_ON,
  PROCESS_RUN_NEED_ACCEPT_REQUEST,
  PROCESS_RUN_NEED_ATTEMPT,
  PROCESS_RUN_NEED_BASE_CONFLICT,
  PROCESS_RUN_NEED_CHAT_ASKS,
  PROCESS_RUN_NEED_DECISIONS,
  PROCESS_RUN_NEED_FAILED_TIMES,
  PROCESS_RUN_NEED_NOT_MERGED,
  PROCESS_RUN_NEED_OUTSIDE_ARRIVED,
  PROCESS_RUN_NEED_PERMISSIONS,
  PROCESS_RUN_NEED_SEND_BACK_NO_NOTE,
  PROCESS_RUN_NEED_SIGN_OFF,
  PROCESS_RUN_NEED_VERBS,
} from './processRunAttentionConstants'
import type {
  ProcessRunAttentionSection,
  ProcessRunAttentionSectionId,
  ProcessRunListRow,
  ProcessRunNeedLookup,
} from './processRunAttentionTypes'
import { processRunAcceptRequest } from './processRunAcceptRequest'
import { processRunManagerLine } from './processRunStop'
import { isProcessParkWaitingElsewhere, processRunWaitingLine } from './processRunWait'
import { processRunBadge, processRunChain, processRunChipLabel } from './processView'
import { PROCESS_RUN_WORDS } from './processViewConstants'
import { ledgerCodeReview } from './storySignoff'

/**
 * Where a run sits in the Processes list's Current tab: stopped for the person
 * (`needs-you` — a question, an approval, a failure, work that was not merged,
 * changes to send back, an answer from outside the run it carries on from,
 * or an ask waiting in its own chat), at its sign-off
 * (`sign-off`), working (`running` — a stop its agent manager has included,
 * per `processRunStopHolder`), or merging approved work (`merging`). A leg held
 * for its group's one sign-off only waits: the person decides on the group,
 * and so does a run waiting on someone outside it whose answer has not come.
 * `undefined` for a run that is history with nothing waiting in its chat. Pure.
 */
export function processRunAttentionSection(
  run: ProcessRun,
  now: number,
  chatNews?: ProcessRunChatNews,
): ProcessRunAttentionSectionId | undefined {
  const asks = (chatNews?.asks ?? 0) > 0
  if (!isProcessRunCurrent(run)) return asks ? 'needs-you' : undefined
  if (run.integration?.status === 'integrating' && !isProcessRunRepoUnchanged(run)) return 'merging'
  if (run.status === 'parked') {
    if (
      isProcessParkWaitingElsewhere(run.park) ||
      isOutsideWaitPending(run.park) ||
      isHeldForGroupSignOff(run)
    ) {
      return asks ? 'needs-you' : 'waiting'
    }
    if (processRunStopHolder(run, now) === 'manager') return asks ? 'needs-you' : 'running'
    return run.park?.reason === 'gate' ? 'sign-off' : 'needs-you'
  }
  if (asks) return 'needs-you'
  if (run.status === 'running' || run.status === 'pending') return 'running'
  return 'needs-you'
}

/**
 * The one line a Processes row says under its title: what the run needs from
 * the person ("Answer: which branch to merge?", "Approve: push work branch",
 * "Decide: failed twice on Verify", "Answer: a card in its chat"), what its
 * sign-off rests on ("Checks 22/22 · review clean"), what its manager is doing
 * on its stop ("Manager: looking at “Verify”"), the step it is on, or where
 * its work is being merged. `undefined` for a run that is history. Pure.
 */
export function processRunNeedLine(
  run: ProcessRun,
  now: number,
  chatNews?: ProcessRunChatNews,
  lookup?: ProcessRunNeedLookup,
): string | undefined {
  switch (processRunAttentionSection(run, now, chatNews)) {
    case 'needs-you':
      return needsYouLine(run, now, chatNews?.asks ?? 0, lookup)
    case 'sign-off':
      return signOffLine(run)
    case 'running':
      return processRunManagerLine(run, now) ?? runningLine(run)
    case 'merging':
      return processIntegrationView(run)?.title ?? PROCESS_RUN_WORDS.merging
    case 'waiting':
      if (isHeldForGroupSignOff(run)) return GROUP_SIGN_OFF_TEXT.heldLine
      return (
        (isOutsideWaitPending(run.park) ? run.park?.ask?.title : undefined) ??
        processRunWaitingLine(run)
      )
    default:
      return undefined
  }
}

/**
 * A row of the Processes list — see {@link ProcessRunListRow}: a stop that
 * waits on the person accepting a request opens that request's card. Pure.
 */
export function processRunListRow(
  run: ProcessRun,
  now: number,
  chatNews?: ProcessRunChatNews,
  lookup?: ProcessRunNeedLookup,
): ProcessRunListRow {
  const section = processRunAttentionSection(run, now, chatNews)
  const accept = section === 'needs-you' ? acceptOf(run, now, lookup) : undefined
  const acceptProject = accept?.projectId ?? accept?.request?.targetProjectId
  return {
    title: run.title.trim() || processRunChain(run),
    line: processRunNeedLine(run, now, chatNews, lookup) ?? processRunChipLabel(run, now),
    tone: processRunBadge(run, now).tone,
    ...(section ? { section } : {}),
    asks: section === 'needs-you',
    live: section === 'running' || section === 'merging',
    fresh: (chatNews?.unread ?? 0) > 0,
    loop: run.goalRound !== undefined,
    ...(accept && acceptProject
      ? {
          accept: {
            opens: featureRequestChatContext({
              id: accept.requestId,
              targetProjectId: acceptProject,
            }),
          },
        }
      : {}),
  }
}

/**
 * The Current tab's sections — Needs you, Sign off, Running, Merging, Waiting — each
 * with its runs in the order given; a section with none is left out, and so is
 * every run that is history. `chatNews` holds what each run's own chat holds
 * for the person, by run id. Pure.
 */
export function processRunAttentionSections<T extends ProcessRun>(
  runs: readonly T[],
  now: number,
  chatNews?: ReadonlyMap<string, ProcessRunChatNews>,
): ProcessRunAttentionSection<T>[] {
  const bySection = new Map<ProcessRunAttentionSectionId, T[]>()
  for (const run of runs) {
    const id = processRunAttentionSection(run, now, chatNews?.get(run.id))
    if (!id) continue
    bySection.set(id, [...(bySection.get(id) ?? []), run])
  }
  return PROCESS_RUN_ATTENTION_SECTIONS.flatMap((section) => {
    const sectionRuns = bySection.get(section.id)
    return sectionRuns ? [{ ...section, runs: sectionRuns }] : []
  })
}

/**
 * Whether a selected run belongs on History alone. A finished run with a card
 * open in its chat is in History and in a Current section, and stays on Current
 * where the person opened it. Pure.
 */
export function isProcessRunHistoryOnly(
  runId: string | undefined,
  history: readonly { id: string }[],
  sections: readonly { runs: readonly { id: string }[] }[],
): boolean {
  if (!history.some((run) => run.id === runId)) return false
  return !sections.some((section) => section.runs.some((run) => run.id === runId))
}

/** How many runs wait on the person — Needs you and Sign off — what the Current tab counts. Pure. */
export function processRunWaitingCount(
  runs: readonly ProcessRun[],
  now: number,
  chatNews?: ReadonlyMap<string, ProcessRunChatNews>,
): number {
  return runs.filter((run) => {
    const section = processRunAttentionSection(run, now, chatNews?.get(run.id))
    return section === 'needs-you' || section === 'sign-off'
  }).length
}

const need = (verb: keyof typeof PROCESS_RUN_NEED_VERBS, what: string): string =>
  `${PROCESS_RUN_NEED_VERBS[verb]}: ${what}`

const firstLine = (text: string): string =>
  text
    .split('\n')
    .map((line) => line.trim())
    .find((line) => line !== '') ?? ''

/** The request a stop the person holds waits on them to accept, with the request as read. */
function acceptOf(run: ProcessRun, now: number, lookup: ProcessRunNeedLookup | undefined) {
  if (processRunStopHolder(run, now) !== 'person') return undefined
  const accept = processRunAcceptRequest(run)
  if (!accept) return undefined
  const request = lookup?.request?.(accept.requestId)
  return { ...accept, ...(request ? { request } : {}) }
}

function handedOnFrom(
  takenOverFrom: string[] | undefined,
  lookup: ProcessRunNeedLookup | undefined,
): string | undefined {
  if (!takenOverFrom?.length) return undefined
  return PROCESS_RUN_NEED_ACCEPT_HANDED_ON(
    takenOverFrom.length,
    lookup?.request?.(takenOverFrom[0])?.title,
  )
}

function needsYouLine(
  run: ProcessRun,
  now: number,
  chatAsks: number,
  lookup: ProcessRunNeedLookup | undefined,
): string {
  const stoppedForYou = run.status === 'parked' && processRunStopHolder(run, now) === 'person'
  if (chatAsks > 0 && !stoppedForYou) return need('answer', PROCESS_RUN_NEED_CHAT_ASKS(chatAsks))
  if (isProcessRunAwaitingIntegration(run)) return need('retry', notMergedWhat(run))
  if (processRunSendBackGateId(run) !== undefined) {
    const decision = processRunDecision(run)
    const note = decision.kind === 'not-accepted' ? decision.note?.trim() : undefined
    return need('sendBack', note ? `“${note}”` : PROCESS_RUN_NEED_SEND_BACK_NO_NOTE)
  }
  const park = run.park
  if (!park) return PROCESS_RUN_WORDS.needsYou
  const accept = acceptOf(run, now, lookup)
  if (accept) {
    const projectId = accept.projectId ?? accept.request?.targetProjectId
    const project = projectId ? (lookup?.projectTitle?.(projectId) ?? projectId) : undefined
    const what = PROCESS_RUN_NEED_ACCEPT_REQUEST(accept.request?.title, project)
    const from = handedOnFrom(accept.request?.takenOverFrom, lookup)
    return need('accept', from ? `${what} ${from}` : what)
  }
  if (park.ask) return askLine(park.ask)
  if (park.baseConflict)
    return need('decide', PROCESS_RUN_NEED_BASE_CONFLICT(park.baseConflict.baseRef))
  return need('decide', decisionWhat(run, park))
}

function notMergedWhat(run: ProcessRun): string {
  if (run.workBranch?.shadow) return PROCESS_RUN_NEED_NOT_MERGED.shadow
  if (run.integration?.mode === 'pull-request') return PROCESS_RUN_NEED_NOT_MERGED.pullRequest
  return PROCESS_RUN_NEED_NOT_MERGED.git(run.workBranch?.baseRef ?? '')
}

function askLine(ask: ProcessWaitingAsk): string {
  const arrived = ask.outside?.arrived
  if (arrived) return PROCESS_RUN_NEED_OUTSIDE_ARRIVED(arrived.title, arrived.carryOnLabel)
  if (ask.kind === 'question') {
    const asked = ask.request?.args?.question
    return need(
      'answer',
      typeof asked === 'string' && asked.trim() ? asked.trim() : firstLine(ask.detail),
    )
  }
  if (ask.kind === 'blocker') return need('unblock', firstLine(ask.detail))
  const requests = processWaitingOpenRequests(ask)
  if (requests.length === 0) return need('approve', firstLine(ask.title))
  return need('approve', requests.map(permissionWords).join(' · '))
}

function permissionWords(request: ProcessWaitingRequest): string {
  const permission = PROCESS_RUN_NEED_PERMISSIONS[request.actionKind]
  if (permission) return permission(request)
  return toolWords(request.toolName ?? request.actionKind)
}

function toolWords(tool: string): string {
  return cleanCliToolName(tool)
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[-_]+/g, ' ')
    .toLowerCase()
}

function decisionWhat(run: ProcessRun, park: ProcessPark): string {
  const state = processStepStates(run).find((s) => s.step.id === park.stepId)
  const step = state?.step.name ?? park.stepId ?? ''
  if (park.reason === 'step-failed' && state && state.attempts > 1) {
    return PROCESS_RUN_NEED_FAILED_TIMES(state.attempts, step)
  }
  const said = PROCESS_RUN_NEED_DECISIONS[park.reason as keyof typeof PROCESS_RUN_NEED_DECISIONS]
  return said ? said(step) : park.message
}

function signOffLine(run: ProcessRun): string {
  const checks = latestProcessChecks(run)?.checks.filter((c) => c.status !== 'skipped')
  const checksPart = checks?.length
    ? PROCESS_RUN_NEED_SIGN_OFF.checks(
        checks.filter((c) => c.status === 'passed').length,
        checks.length,
      )
    : undefined
  const review = latestReview(run)
  const reviewPart = review ? PROCESS_RUN_NEED_SIGN_OFF.review[review] : undefined
  if (!checksPart && !reviewPart) return PROCESS_RUN_NEED_SIGN_OFF.ready
  if (!checksPart) return capitalise(reviewPart ?? '')
  return reviewPart ? `${checksPart} · ${reviewPart}` : checksPart
}

function latestReview(run: ProcessRun): keyof typeof PROCESS_RUN_NEED_SIGN_OFF.review | undefined {
  const judges = new Set(run.plan.steps.filter((s) => s.kind === 'judge').map((s) => s.id))
  for (let i = run.ledger.length - 1; i >= 0; i--) {
    const entry = run.ledger[i]
    if (!judges.has(entry.stepId) || entry.status === 'running') continue
    const review = ledgerCodeReview(entry)
    if (review) return review.verdict
  }
  return undefined
}

const capitalise = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1)

function runningLine(run: ProcessRun): string {
  const current = processStepStates(run).find((s) => s.current)
  if (!current) return PROCESS_RUN_WORDS.starting
  return current.attempts > 1
    ? `${current.step.name} · ${PROCESS_RUN_NEED_ATTEMPT(current.attempts)}`
    : current.step.name
}
