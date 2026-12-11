import {
  PROCESS_FULL_AUTO_TRIGGER_LABELS,
  PROCESS_FULL_AUTO_TRIGGERS,
} from 'thefactory-tools/constants'
import type {
  ProcessFullAutoAnswer,
  ProcessFullAutoTriggerCheck,
  ProcessManagerFullAutoCard,
  ProcessResumeChoice,
  ProcessRun,
  WorkScope,
} from 'thefactory-tools/types'
import { processRunManagerSettings } from 'thefactory-tools/utils'

import {
  FULL_AUTO_COPY,
  FULL_AUTO_STOP_LABELS,
  FULL_AUTO_TRIGGER_TAG,
  FULL_AUTO_UNDO_REACHED,
} from './fullAutoCardConstants'
import type { FullAutoCardView, FullAutoCheckView } from './fullAutoCardTypes'
import { PROCESS_GROUP_MODE_LABELS } from './processGroupViewConstants'
import { PROCESS_SIGNOFF_DECISION_VIEW } from './processSignoffRecordConstants'
import type { SupervisorAction, SupervisorRecord } from './supervisorPanelTypes'

function checkView(check: ProcessFullAutoTriggerCheck): FullAutoCheckView {
  const index = PROCESS_FULL_AUTO_TRIGGERS.indexOf(check.trigger)
  return {
    trigger: check.trigger,
    tag: FULL_AUTO_TRIGGER_TAG(index),
    label: PROCESS_FULL_AUTO_TRIGGER_LABELS[check.trigger],
    fired: check.fired,
    rule: check.rule,
    evidence: [...check.evidence],
    judged: check.judged === true,
  }
}

function answerHeadline(answer: Pick<ProcessFullAutoAnswer, 'choice' | 'label' | 'integration'>) {
  const decided = PROCESS_SIGNOFF_DECISION_VIEW[answer.choice as ProcessResumeChoice]
  const said = decided?.label ?? answer.label ?? answer.choice
  return answer.integration ? `${said} · ${PROCESS_GROUP_MODE_LABELS[answer.integration]}` : said
}

function undoneDetail(reached: SupervisorAction['undoOutcome']): string {
  return reached
    ? FULL_AUTO_UNDO_REACHED[reached.outcome](reached.steps ?? [])
    : FULL_AUTO_COPY.undoneDetail
}

/**
 * One supervisor action as full auto's card shows it: an answer full auto
 * gave — what it chose, why, what it read, its checks T1 first and whether
 * it can be undone (`undoing` when the person's undo is on its way) — or a
 * stop it handed to the person, naming the trigger that fired. Nothing for
 * anything else. Pure.
 */
export function fullAutoCardView(
  action: SupervisorAction,
  undoing = false,
): FullAutoCardView | undefined {
  const record = action.fullAuto
  if (!record) return undefined
  const answered = action.kind === 'full-auto' && record.decision === 'act'
  const escalated = action.kind === 'asked' && record.decision === 'escalate'
  if (!answered && !escalated) return undefined
  const fired = record.trigger ? PROCESS_FULL_AUTO_TRIGGER_LABELS[record.trigger] : undefined
  const checks = [...record.checks]
    .sort(
      (a, b) =>
        PROCESS_FULL_AUTO_TRIGGERS.indexOf(a.trigger) -
        PROCESS_FULL_AUTO_TRIGGERS.indexOf(b.trigger),
    )
    .map(checkView)
  const undone = action.undoneAt !== undefined || undoing
  return {
    id: action.id,
    at: action.at,
    kind: answered ? 'answered' : 'escalated',
    stop: FULL_AUTO_STOP_LABELS[record.stopKind],
    headline: !answered
      ? (fired ?? record.why)
      : record.answer
        ? answerHeadline(record.answer)
        : (record.groupAnswer?.label ?? record.groupAnswer?.choice ?? record.why),
    why: record.why,
    evidence: [...record.evidence],
    checks,
    ...(fired ? { fired } : {}),
    filed: answered && action.result ? action.result.split('\n').filter(Boolean) : [],
    undo: !answered ? 'none' : undone ? 'undone' : 'available',
    ...(action.undoneAt !== undefined ? { undoneAt: action.undoneAt } : {}),
    ...(answered && undone ? { undoneDetail: undoneDetail(action.undoOutcome) } : {}),
    ...(action.runId ? { runId: action.runId } : {}),
    ...(action.rootRunId ? { rootRunId: action.rootRunId } : {}),
    ...(action.projectId ? { scope: { kind: 'project', projectId: action.projectId } } : {}),
  }
}

/** Every full-auto card of a scope's record, newest first, with the undos on their way (`undoing`, by action id) read as done. Pure. */
export function fullAutoCards(
  actions: SupervisorRecord['actions'] | undefined,
  undoing: readonly string[] = [],
): FullAutoCardView[] {
  return (actions ?? [])
    .flatMap((a) => fullAutoCardView(a, undoing.includes(a.id)) ?? [])
    .sort((a, b) => b.at - a.at)
}

/**
 * The full-auto answer a run's chat was told of (`card`, posted for the
 * top-level run `rootRunId`), as its card shows it: live off the scope's
 * record (`cards`) when it is there, so an undo anywhere shows at once; else
 * as the chat was told it, its undo still offered. Pure.
 */
export function fullAutoChatCardView(
  card: ProcessManagerFullAutoCard,
  rootRunId: string | undefined,
  cards: readonly FullAutoCardView[],
): FullAutoCardView {
  const live = cards.find((c) => c.id === card.actionId)
  if (live) return live
  return fullAutoCardView({
    id: card.actionId,
    at: card.at,
    kind: 'full-auto',
    what: card.record.why,
    runId: card.runId,
    ...(rootRunId ? { rootRunId } : {}),
    parkedAt: card.parkedAt,
    ...(card.record.answer ? { choice: card.record.answer.choice } : {}),
    fullAuto: card.record,
  })!
}

/** The cards about one run: as the top-level run, or as the run that stopped. Pure. */
export function runFullAutoCards(
  cards: readonly FullAutoCardView[],
  runId: string,
): FullAutoCardView[] {
  return cards.filter((c) => c.rootRunId === runId || c.runId === runId)
}

/**
 * Where full auto answers a run's stops and keeps what it did: the run's own
 * project or group, for a top-level run its launch put on full auto. Nothing
 * for a nested run — its top-level run's page shows them — or any other
 * autonomy. Pure.
 */
export function runFullAutoScope(
  run: (Pick<ProcessRun, 'scope'> & Partial<Pick<ProcessRun, 'input' | 'parentRunId'>>) | undefined,
): WorkScope | undefined {
  if (!run || run.parentRunId) return undefined
  return processRunManagerSettings(run).autonomy === 'fullAuto' ? run.scope : undefined
}
