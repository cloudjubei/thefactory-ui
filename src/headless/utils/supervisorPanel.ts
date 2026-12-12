import {
  PROCESS_FULL_AUTO_TRIGGER_LABELS,
  PROCESS_INTEGRATION_MODES,
} from 'thefactory-tools/constants'
import type {
  ProcessIntegrationMode,
  ProcessManagerInterventionCard,
  ProcessRunModel,
  SupervisorFinding,
} from 'thefactory-tools/types'

import { fullAutoCards } from './fullAutoCard'
import { pickLaunchApi, pickLaunchCli, pickLaunchEffort, pickLaunchModel } from './launchAgentPick'
import { NO_LAUNCH_AGENT_PICK } from './launchAgentPickConstants'
import type { LaunchAgentPick, LaunchModelChipSlot } from './launchAgentPickTypes'
import { runModelShortLabel } from './runModelChange'
import {
  SUPERVISOR_ACTION_DID,
  SUPERVISOR_ACTION_WHY,
  SUPERVISOR_PANEL_COPY,
} from './supervisorPanelConstants'
import type {
  ScopeStop,
  SupervisorAction,
  SupervisorActionView,
  SupervisorAnswerView,
  SupervisorAskView,
  SupervisorFallbackView,
  SupervisorFindingView,
  SupervisorPanelPicks,
  SupervisorPanelView,
  SupervisorRecord,
} from './supervisorPanelTypes'

/** One action as the manager's intervention card, so it reads as "Handled" does on a run. Pure. */
function actionView(action: SupervisorAction): SupervisorActionView {
  const tool = action.tool ?? action.choice ?? SUPERVISOR_ACTION_DID[action.kind]
  const intervention: ProcessManagerInterventionCard['intervention'] = {
    id: action.id,
    at: action.at,
    runId: action.runId ?? '',
    parkedAt: action.parkedAt ?? action.at,
    signature: action.signature ?? action.id,
    tool,
    move: action.kind === 'answered' ? 'answer-park' : 'read',
    what: action.what,
    why: SUPERVISOR_ACTION_WHY[action.kind],
    ...(action.result ? { result: action.result } : {}),
    outcome: action.kind === 'refused' ? 'failed' : 'pending',
    actionKey: action.id,
    targetKey: action.signature ?? action.id,
  }
  return {
    id: action.id,
    at: action.at,
    card: { kind: 'intervention', intervention },
    standing: { intervention },
    ...(action.runId ? { runId: action.runId } : {}),
    ...(action.projectId ? { projectId: action.projectId } : {}),
  }
}

/** What was found on a stop as its cards show it: flagged when already built, why only when it says more. Pure. */
export function supervisorFindingView(
  finding: Pick<SupervisorFinding, 'kind' | 'summary' | 'why'>,
): SupervisorFindingView {
  const alreadyBuilt = finding.kind === 'already-built'
  const why = finding.why?.trim()
  return {
    alreadyBuilt,
    label: alreadyBuilt ? SUPERVISOR_PANEL_COPY.alreadyBuilt : SUPERVISOR_PANEL_COPY.found,
    summary: finding.summary,
    ...(why && why !== finding.summary.trim() ? { why } : {}),
  }
}

type ScopeStopAnswer = NonNullable<ScopeStop['forPerson']>['recommended']

/** One of a stop's answers as its ask card shows it: how an approval brings the work in kept, read loosely. Pure. */
function answerView(answer: ScopeStopAnswer, recommended: boolean): SupervisorAnswerView {
  const integration = (answer as { integration?: unknown }).integration
  return {
    choice: answer.choice,
    label: answer.label,
    ...(answer.note ? { note: answer.note } : {}),
    ...(PROCESS_INTEGRATION_MODES.includes(integration as ProcessIntegrationMode)
      ? { integration: integration as ProcessIntegrationMode }
      : {}),
    recommended,
  }
}

/** The trigger full auto handed a stop over on, by its label: the latest hand-over at that very park. */
function escalationTrigger(
  actions: readonly SupervisorAction[],
  stop: Pick<ScopeStop, 'runId' | 'parkedAt'>,
): string | undefined {
  const trigger = actions
    .filter(
      (a) =>
        a.kind === 'asked' &&
        a.runId === stop.runId &&
        a.parkedAt === stop.parkedAt &&
        a.fullAuto?.decision === 'escalate',
    )
    .sort((a, b) => b.at - a.at)[0]?.fullAuto?.trigger
  return trigger ? PROCESS_FULL_AUTO_TRIGGER_LABELS[trigger] : undefined
}

function askView(
  stop: ScopeStop,
  actions: readonly SupervisorAction[],
): SupervisorAskView | undefined {
  const asked = stop.forPerson
  if (!asked || stop.managerHandling) return undefined
  const trigger = escalationTrigger(actions, stop)
  const recommended = answerView(asked.recommended, true)
  const others = asked.options
    .filter((o) => o.choice !== asked.recommended.choice || o.label !== asked.recommended.label)
    .map((o) => answerView(o, false))
  return {
    key: `${stop.runId}:${stop.parkedAt}`,
    runId: stop.runId,
    parkedAt: stop.parkedAt,
    rootRunId: stop.rootRunId,
    scope: stop.scope,
    scopeLabel: stop.scope.kind === 'project' ? stop.scope.projectId : SUPERVISOR_PANEL_COPY.group,
    title: stop.title,
    where: stop.stepName ?? stop.reason,
    question: asked.question,
    answers: [recommended, ...others],
    toolAsks: stop.asks.length,
    ...(asked.finding ? { finding: supervisorFindingView(asked.finding) } : {}),
    ...(trigger ? { trigger } : {}),
  }
}

/** A fallback model as the launch chip picks it: the API, or a CLI with its model and effort; nothing picked for none. Pure. */
export function supervisorFallbackPick(model: ProcessRunModel | undefined): LaunchAgentPick {
  if (!model) return NO_LAUNCH_AGENT_PICK
  if (model.runner === 'api') return pickLaunchApi(model.effort)
  if (!model.cli) return NO_LAUNCH_AGENT_PICK
  return pickLaunchCli(model.cli, undefined, model.model, model.effort)
}

/**
 * The fallback model a chip's pick expresses: the API, or a CLI with its
 * model and effort. A login is not kept, and a model without its CLI is
 * nothing. Pure.
 */
export function supervisorFallbackModel(pick: LaunchAgentPick): ProcessRunModel | undefined {
  const effort = pick.effort ? { effort: pick.effort } : {}
  if (pick.api) return { runner: 'api', ...effort }
  if (!pick.cli) return undefined
  return { runner: 'cli', cli: pick.cli, ...(pick.model ? { model: pick.model } : {}), ...effort }
}

/** The launch chip's slot for the fallback model: each pick sets the model it expresses, and one that expresses none sets nothing. */
export function supervisorFallbackSlot(
  fallback: SupervisorFallbackView,
  set: (model: ProcessRunModel) => void,
): LaunchModelChipSlot {
  const { pick } = fallback
  const send = (next: LaunchAgentPick) => {
    const model = supervisorFallbackModel(next)
    if (model) set(model)
  }
  return {
    model: pick.model,
    onPick: (model) => send(pickLaunchModel(pick, model)),
    cli: pick.cli,
    onPickCli: (cli, _credentialId, model) => send(pickLaunchCli(cli, undefined, model)),
    api: pick.api,
    onPickApi: () => send(pickLaunchApi(pick.effort)),
    effort: pick.effort,
    onPickEffort: (effort) => send(pickLaunchEffort(pick, effort)),
  }
}

function fallbackOf(
  record: SupervisorRecord | undefined,
  picked: ProcessRunModel | null | undefined,
): ProcessRunModel | undefined {
  if (picked === null) return undefined
  return picked ?? record?.fallbackModel
}

/**
 * The supervisor panel of a scope: its switch and the Overseer's fallback
 * model — the person's pick while it is on its way, else the record's — what
 * it did, newest first, as the per-run manager's "Handled" cards, each stop
 * it hands over with its answers ready, the recommended one first and the
 * trigger named when full auto handed it over, and full auto's own cards,
 * an undo on its way read as done. Pure.
 */
export function supervisorPanelView(
  record: SupervisorRecord | undefined,
  stops: readonly ScopeStop[],
  picks: SupervisorPanelPicks = {},
): SupervisorPanelView {
  const enabled = picks.enabled ?? record?.enabled ?? false
  const overseer = record?.scope.kind === 'overseer'
  const model = fallbackOf(record, overseer ? picks.fallback : undefined)
  const fallbackLine = model
    ? SUPERVISOR_PANEL_COPY.fallback(runModelShortLabel(model))
    : overseer
      ? SUPERVISOR_PANEL_COPY.noFallback
      : undefined
  return {
    enabled,
    switchLabel: SUPERVISOR_PANEL_COPY.switchLabel,
    switchDetail: enabled ? SUPERVISOR_PANEL_COPY.on : SUPERVISOR_PANEL_COPY.off,
    ...(fallbackLine ? { fallbackLine } : {}),
    ...(overseer && model ? { fallbackUses: SUPERVISOR_PANEL_COPY.fallbackUses } : {}),
    ...(overseer
      ? { fallback: { ...(model ? { model } : {}), pick: supervisorFallbackPick(model) } }
      : {}),
    actions: (record?.actions ?? [])
      .filter((a) => a.kind !== 'asked' && a.kind !== 'full-auto')
      .sort((a, b) => b.at - a.at)
      .map(actionView),
    asks: stops.flatMap((stop) => askView(stop, record?.actions ?? []) ?? []),
    fullAuto: fullAutoCards(record?.actions, picks.undoing),
  }
}

/** What was found on a run's own stop, at the park it waits at now, as the scope's supervisor hands it over. Pure. */
export function supervisorRunFinding(
  view: Pick<SupervisorPanelView, 'asks'> | undefined,
  run: { id: string; park?: { parkedAt: number } },
): SupervisorFindingView | undefined {
  const parkedAt = run.park?.parkedAt
  if (!view || parkedAt === undefined) return undefined
  return view.asks.find((a) => a.runId === run.id && a.parkedAt === parkedAt)?.finding
}
