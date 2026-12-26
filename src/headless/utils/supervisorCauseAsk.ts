import { processManagerDurationWords } from 'thefactory-tools/utils'

import { stopFindingOfManager } from './stopFinding'
import {
  SUPERVISOR_ANSWERS_ON_THE_RUN,
  SUPERVISOR_CAUSE_COPY,
  SUPERVISOR_CAUSE_WAIT_CHOICE,
} from './supervisorCauseAskConstants'
import type {
  RunCauseGroupView,
  ScopeCauseAsk,
  ScopeStopsRead,
  SupervisorCauseAnswerView,
  SupervisorCauseAskView,
  SupervisorCauseFaultView,
  SupervisorCauseInvestigationView,
  SupervisorCauseRunView,
} from './supervisorCauseAskTypes'
import { SUPERVISOR_PANEL_COPY } from './supervisorPanelConstants'
import type { ScopeStop, SupervisorAnswerView, SupervisorAskView } from './supervisorPanelTypes'

const usd = (value: number): string => `$${value.toFixed(2)}`

function scopeLabelOf(stop: Pick<ScopeStop, 'scope'>): string {
  return stop.scope.kind === 'project' ? stop.scope.projectId : SUPERVISOR_PANEL_COPY.group
}

function faultOf(
  cause: ScopeCauseAsk,
  lead: Pick<ScopeStop, 'scope'>,
): SupervisorCauseFaultView | undefined {
  if (!cause.fault) return undefined
  return {
    text: cause.fault.text,
    seen: cause.fault.seen,
    line:
      lead.scope.kind === 'group'
        ? SUPERVISOR_CAUSE_COPY.filedGroup
        : SUPERVISOR_CAUSE_COPY.filedProject,
  }
}

function stopAsk(
  stop: ScopeStop,
  question: string,
  answers: SupervisorAnswerView[],
): SupervisorAskView {
  return {
    key: `${stop.runId}:${stop.parkedAt}`,
    runId: stop.runId,
    parkedAt: stop.parkedAt,
    rootRunId: stop.rootRunId,
    scope: stop.scope,
    scopeLabel: scopeLabelOf(stop),
    title: stop.title,
    where: stop.stepName ?? stop.reason,
    question,
    answers,
    toolAsks: stop.asks.length,
  }
}

/**
 * The causes a scope's stops share, each asked as one card: how many runs, the
 * scope and the cause, the known fault it is filed as — in the project's or
 * the group's memory — the manager's look into it with what it spent and its
 * limit, the lead's question, finding and answers once it asked, else its
 * stop's own with waiting for the manager the pick while it looks, each
 * worded for all of them, and the runs waiting, lead first, each with its own
 * ask to answer it alone. A cause whose lead is not among the stops is left
 * out. Pure.
 */
export function supervisorCauseAsks(
  causes: readonly ScopeCauseAsk[],
  stops: readonly ScopeStop[],
  asks: readonly SupervisorAskView[],
): SupervisorCauseAskView[] {
  const byRun = new Map(stops.map((s) => [s.runId, s]))
  return causes.flatMap((cause) => {
    const lead = byRun.get(cause.leadRunId)
    if (!lead) return []
    const members = cause.runIds.flatMap((id) => byRun.get(id) ?? [])
    const asked = asks.find((a) => a.runId === lead.runId)
    const question = asked?.question ?? lead.detail
    const base: SupervisorAnswerView[] =
      asked?.answers ??
      cause.answers.map((a, i) => ({
        choice: a.choice,
        label: a.label,
        recommended: i === 0,
        pickBy: 'host' as const,
      }))
    const looking = !asked && cause.investigation?.state === 'looking'
    const n = members.length
    const all: SupervisorCauseAnswerView[] = base.map((a) => ({
      label: SUPERVISOR_CAUSE_COPY.forAll(a.label, n),
      one: looking ? { ...a, recommended: false } : a,
    }))
    const wait: SupervisorCauseAnswerView = {
      label: SUPERVISOR_CAUSE_COPY.wait,
      one: {
        choice: SUPERVISOR_CAUSE_WAIT_CHOICE,
        label: SUPERVISOR_CAUSE_COPY.wait,
        note: SUPERVISOR_CAUSE_COPY.waitDetail,
        recommended: true,
        pickBy: 'manager',
      },
      waits: true,
    }
    const runs: SupervisorCauseRunView[] = members.map((stop) => ({
      runId: stop.runId,
      rootRunId: stop.rootRunId,
      title: stop.title,
      where: stop.stepName ?? stop.reason,
      lead: stop.runId === lead.runId,
      scope: stop.scope,
      ask: stopAsk(stop, question, base),
    }))
    const fault = faultOf(cause, lead)
    const finding =
      asked?.finding ??
      (lead.managerFinding ? stopFindingOfManager(lead.managerFinding) : undefined)
    return [
      {
        key: cause.key,
        title: SUPERVISOR_CAUSE_COPY.title(n),
        sub: SUPERVISOR_CAUSE_COPY.sub(scopeLabelOf(lead), cause.detail),
        count: n,
        ...(fault ? { fault } : {}),
        ...(cause.investigation
          ? {
              investigation: {
                ...cause.investigation,
                spentUsd: cause.spentUsd,
                ...(cause.budgetUsd !== undefined ? { budgetUsd: cause.budgetUsd } : {}),
              },
            }
          : {}),
        question,
        ...(finding ? { finding } : {}),
        answers: looking ? [wait, ...all] : all,
        runs,
      },
    ]
  })
}

/** Whether an answer only opens the run, where it is given: it has nothing to undo. Pure. */
export function supervisorAnswerOpensRun({
  choice,
}: Pick<SupervisorAnswerView, 'choice'>): boolean {
  return SUPERVISOR_ANSWERS_ON_THE_RUN.includes(choice)
}

/** A cause asked for only some of its runs: its count and its answers are theirs. Pure. */
export function supervisorCauseFor(
  cause: SupervisorCauseAskView,
  runs: readonly SupervisorCauseRunView[],
): SupervisorCauseAskView {
  const n = runs.length
  if (n === cause.runs.length) return cause
  return {
    ...cause,
    title: SUPERVISOR_CAUSE_COPY.title(n),
    count: n,
    answers: cause.answers.map((answer) =>
      answer.waits
        ? answer
        : { ...answer, label: SUPERVISOR_CAUSE_COPY.forAll(answer.one.label, n) },
    ),
    runs: [...runs],
  }
}

/** The manager's look into a cause in a line, live at `now`: how long, and spent of its limit; once found, how long it took and spent. Pure. */
export function supervisorCauseInvestigationLine(
  view: SupervisorCauseInvestigationView,
  now: number,
): string {
  const copy = SUPERVISOR_CAUSE_COPY
  const took = processManagerDurationWords(Math.max(0, (view.endedAt ?? now) - view.startedAt))
  if (view.state === 'found') return `${copy.found} · ${took} · ${usd(view.spentUsd)}`
  const spent =
    view.budgetUsd !== undefined
      ? copy.spentOf(usd(view.spentUsd), usd(view.budgetUsd))
      : usd(view.spentUsd)
  return `${copy.looking} · ${took} · ${spent}`
}

/** A run's cause as its page asks it, read off its scope's stops: how many runs wait on it, the fault, and the other stops. Pure. */
export function runCauseGroupView(
  read: ScopeStopsRead | undefined,
  runId: string,
): RunCauseGroupView | undefined {
  const cause = read?.causes.find((c) => c.runIds.includes(runId))
  if (!read || !cause) return undefined
  const stops = read.stops.filter((s) => cause.runIds.includes(s.runId))
  const own = stops.find((s) => s.runId === runId)
  const fault = own ? faultOf(cause, own) : undefined
  return {
    key: cause.key,
    count: cause.runIds.length,
    waitingLine: SUPERVISOR_CAUSE_COPY.waitingWith(cause.runIds.length - 1),
    ...(fault ? { fault } : {}),
    others: cause.runIds
      .filter((id) => id !== runId)
      .flatMap((id) => {
        const s = stops.find((x) => x.runId === id)
        return s ? [{ runId: s.runId, parkedAt: s.parkedAt, title: s.title, scope: s.scope }] : []
      }),
  }
}
