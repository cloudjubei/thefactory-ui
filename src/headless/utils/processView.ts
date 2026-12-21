import type {
  ProcessRunStopHolder,
  ProcessDefinition,
  ProcessGroupRun,
  ProcessLedgerEntry,
  ProcessNodeRunRef,
  ProcessPlan,
  ProcessPlanStep,
  ProcessRun,
  ProcessStep,
  ProcessStepKind,
  ProcessStepOutcome,
  ProcessVerifyReview,
  ProcessWriteScope,
} from 'thefactory-tools/types'
import { costChipLabel, formatCostUSD } from './costDetails'
import { GROUP_SIGN_OFF_TEXT } from './groupSignOffConstants'
import { isHeldForGroupSignOff } from './groupSignOffHold'
import { isProcessEntryAcceptedUnchecked } from './processAcceptedUnchecked'
import { PROCESS_ACCEPTED_UNCHECKED_TONE } from './processAcceptedUncheckedConstants'
import type { ProcessAcceptedEntry } from './processAcceptedUncheckedTypes'
import { PROCESS_CIRCLING_CARD_LINE } from './processCirclingViewConstants'
import { processAgentPauseOf } from './processAgentPause'
import type { ProcessRunWithPause } from './processAgentPauseTypes'
import { processIntegrationBadge } from './processIntegration'
import { processRunManagerLine } from './processRunStop'
import { isProcessParkWaitingElsewhere, processRunWaitingLine } from './processRunWait'
import {
  PROCESS_RUN_CLOSED_AS_VIEW,
  PROCESS_RUN_PERSON_ENDING_VIEW,
  PROCESS_RUN_WORDS,
  PROCESS_SCOPE_BADGES,
  PROCESS_SCOPE_COPY,
  PROCESS_SPEND_CAP_TITLE,
  PROCESS_SPEND_TITLE,
  PROCESS_STEP_FINISHED_COPY,
  PROCESS_STEP_RECHECKED,
  PROCESS_STEP_TOOLS_LABEL,
} from './processViewConstants'
import { PROVING_AGENT_TYPES } from './verifyProofConstants'
import type {
  ProcessNodeLook,
  ProcessNodeSummary,
  ProcessRunPersonEnding,
  ProcessStepToolsView,
} from './processViewTypes'
import type { ProcessStepState } from 'thefactory-tools/types'
import {
  isProcessGateLoop,
  processRunDecision,
  processRunProgress,
  processRunStopHolder,
  processStepStates,
  processVerifyReview,
  processSignOffGateId,
  processStepToolsAndExit,
} from 'thefactory-tools/utils'

/**
 * How a process reads on screen — shared by the `web/` and `native/` peers so
 * the two cannot drift on what an outcome is called or which status colour it
 * carries.
 *
 * The status keys are the package's own semantic set (`--status-<key>-fg` /
 * `-bg`), not invented names: a colour that resolves to no token renders as
 * nothing at all, which is worse than the wrong colour because it looks
 * deliberate.
 */
export type ProcessStatusTone =
  | 'empty'
  | 'done'
  | 'running'
  | 'working'
  | 'stuck'
  | 'blocked'
  | 'queued'
  | 'on_hold'
  | 'review'

/** What each step outcome is called, and the status tone it carries. */
export const PROCESS_OUTCOME_VIEW: Record<
  ProcessStepOutcome,
  { label: string; tone: ProcessStatusTone }
> = {
  passed: { label: 'passed', tone: 'done' },
  failed: { label: 'did not pass', tone: 'stuck' },
  // Distinct from `failed` on purpose: nothing was measured, which is a reason
  // to stop and ask rather than a verdict against the work.
  unchecked: { label: 'nothing checked', tone: 'blocked' },
  // Its own label because its answer is its own: the agent is waiting on a
  // person, and nothing moves until they reply.
  waiting: { label: 'waiting on you', tone: 'queued' },
  skipped: { label: 'skipped', tone: 'empty' },
  errored: { label: 'errored', tone: 'stuck' },
}

/**
 * The tone of process work an agent is doing right now — its own sky blue, so a
 * running chip never reads as one of the green done ones beside it, nor as the
 * gold of a sign-off waiting on the person. The orange working token
 * stays the story rows' "Working" and the host's merging.
 */
export const PROCESS_LIVE_TONE: ProcessStatusTone = 'running'

/** How a whole run reads in one word. */
export const PROCESS_RUN_STATUS_VIEW: Record<
  ProcessRun['status'],
  { label: string; tone: ProcessStatusTone }
> = {
  pending: { label: PROCESS_RUN_WORDS.starting, tone: 'queued' },
  running: { label: PROCESS_RUN_WORDS.running, tone: PROCESS_LIVE_TONE },
  parked: { label: PROCESS_RUN_WORDS.needsYou, tone: 'blocked' },
  succeeded: { label: PROCESS_RUN_WORDS.done, tone: 'done' },
  failed: { label: PROCESS_RUN_WORDS.failed, tone: 'stuck' },
  cancelled: { label: PROCESS_RUN_WORDS.cancelled, tone: 'empty' },
}

/**
 * How a run that a PERSON ended reads — a request for changes, a rejection, a
 * stop, or closing it without merging — named as their decision, with where it
 * was made and their words, instead of the "Failed" or "Stopped" a run that
 * broke or was stopped shows. `undefined` for every other run.
 */
export function processRunPersonEnding(
  run: Pick<ProcessRun, 'status' | 'plan' | 'ledger'> &
    Partial<Pick<ProcessRun, 'revivals' | 'closedAs'>>,
): ProcessRunPersonEnding | undefined {
  if (run.closedAs) return closedAsEnding(run.closedAs)
  const decision = processRunDecision(run)
  if (run.status === 'cancelled' && decision.kind === 'closed') {
    return personEnding(run, 'close-unmerged', undefined)
  }
  if (run.status !== 'failed' || decision.kind !== 'not-accepted') return undefined
  const choice = decision.choice
  if (choice !== 'request-changes' && choice !== 'reject' && choice !== 'abandon') return undefined
  return personEnding(run, choice, decision.note)
}

function closedAsEnding(closedAs: NonNullable<ProcessRun['closedAs']>): ProcessRunPersonEnding {
  const { label, tone } = PROCESS_RUN_CLOSED_AS_VIEW[closedAs.kind]
  const note = closedAs.note ? ` “${closedAs.note}”` : ''
  return { choice: 'closed-as', label, tone, line: `${label} — ${closedAs.summary}${note}` }
}

function personEnding(
  run: Pick<ProcessRun, 'plan' | 'ledger'>,
  choice: keyof typeof PROCESS_RUN_PERSON_ENDING_VIEW,
  note: string | undefined,
): ProcessRunPersonEnding {
  const decidedAt = [...run.ledger].reverse().find((e) => e.override?.choice === choice)
  const stepName = run.plan.steps.find((s) => s.id === decidedAt?.stepId)?.name
  const { label, tone } = PROCESS_RUN_PERSON_ENDING_VIEW[choice]
  const where = stepName ? ` at ${stepName}` : ''
  return {
    choice,
    label,
    tone,
    line: `${label}${where}${note ? ` — “${note}”` : '.'}`,
  }
}

/** The tone a step node shows, given where it is and how it ended. */
export function processStepTone(
  status: 'pending' | 'running' | 'done',
  outcome: ProcessStepOutcome | undefined,
): ProcessStatusTone {
  if (status === 'pending') return 'empty'
  if (status === 'running') return PROCESS_LIVE_TONE
  return outcome ? PROCESS_OUTCOME_VIEW[outcome].tone : 'empty'
}

/**
 * The tone one attempt's chip shows: the gold of "Accepted unchecked" when the
 * run carried it on past although it proved nothing, else its outcome's.
 */
export function processAttemptTone(
  entry: ProcessAcceptedEntry & Pick<ProcessLedgerEntry, 'status'>,
): ProcessStatusTone {
  if (isProcessEntryAcceptedUnchecked(entry)) return PROCESS_ACCEPTED_UNCHECKED_TONE
  return processStepTone(entry.status === 'running' ? 'running' : 'done', entry.outcome)
}

/**
 * The step chain of a RUN, from its frozen plan.
 *
 * Read live rather than carried on the launch tool result: the result holds
 * status only, so the chain costs nothing in the chat's context on every later
 * turn — and there is one source for it rather than a frozen copy that a
 * re-planned run would silently contradict.
 */
export function processRunChain(run: ProcessRun): string {
  const names = run.plan.steps.map((s) => s.name)
  return names.length > 0 ? names.join(' → ') : 'No steps'
}

/**
 * One line for a run: its status word and how far it got.
 *
 * A parked run says only that it needs the person, or is ready to sign off —
 * which decision, and the choices that answer it, live in the pipeline where
 * their context is.
 */
export function processRunChipLabel(run: ProcessRun, now: number): string {
  if (run.status === 'cancelled') return PROCESS_RUN_WORDS.cancelled
  const { completed, total } = processRunProgress(run)
  return `${processRunBadge(run, now).label} · ${completed}/${total} steps`
}

/**
 * What a run has spent against what it was allowed, or `undefined` when it was
 * never capped and nothing has been measured.
 *
 * Read from the ledger totals every surface shares — never from `spentUsd`,
 * which the driver stamps between steps and so lags whatever just finished.
 * The label is the charge alone: tokens a plan covered or no price is known for
 * are in the cost's details, never on the chip. A cap is charged dollars only,
 * because only charged dollars count against it — so a capped run whose charge
 * is unknown says so beside the cap, rather than a `$0.00` spent of it: no
 * charge known (`spent` is absent then), or a subscription's share, which a
 * plan can bill past its allowance. `title` heads the details.
 */
export function processRunSpend(
  run: ProcessRun,
): { spent?: number; cap?: number; label: string; title: string } | undefined {
  const cap = run.budget?.spendUsdCap
  const granted = run.budgetGrants?.spendUsdCap ?? 0
  const charged = costChipLabel(run.totals)
  if (cap === undefined && charged === undefined) return undefined
  const spent = run.totals?.costUsd ?? (charged === undefined ? 0 : undefined)
  const subscriptionShare = (run.totals?.byModel ?? []).some((s) => s.billing === 'subscription')
  const money = (usd: number) => formatCostUSD(usd) ?? ''
  if (cap === undefined) {
    return {
      ...(spent !== undefined ? { spent } : {}),
      label: charged ?? '',
      title: PROCESS_SPEND_TITLE,
    }
  }
  const limit = cap + granted
  const ceiling = `${money(limit)}${granted > 0 ? ' (raised)' : ''}`
  return {
    ...(spent !== undefined ? { spent } : {}),
    cap: limit,
    label:
      spent === undefined || subscriptionShare
        ? `${charged} · cap ${ceiling}`
        : `${money(spent)} of ${ceiling}`,
    title: PROCESS_SPEND_CAP_TITLE,
  }
}

/**
 * How long a run has worked at `now`: its ledger totals, with the clock carried
 * on from when they were read while a step is running. Parked time and gates
 * are not work, so they never count. Undefined for a run read without totals.
 */
export function processRunWorkMs(run: Pick<ProcessRun, 'totals'>, now: number): number | undefined {
  const totals = run.totals
  if (!totals) return undefined
  return totals.workMs + (totals.ticking ? Math.max(0, now - totals.at) : 0)
}

/** A run's work time as a label, or undefined when the run was read without totals. */
export function processRunWorkLabel(
  run: Pick<ProcessRun, 'totals'>,
  now: number,
): string | undefined {
  const ms = processRunWorkMs(run, now)
  return ms === undefined ? undefined : formatProcessDuration(ms)
}

/**
 * How long a step has worked across EVERY attempt, live while its latest one
 * runs. A step retried three times took all three — the latest alone is what
 * made a verifier look like it ran for nine minutes when it ran for forty.
 */
export function processStepWorkMs(
  run: Pick<ProcessRun, 'totals'>,
  state: {
    step: Pick<ProcessStep, 'id'>
    latest?: Pick<ProcessLedgerEntry, 'status'>
  },
  now: number,
): number | undefined {
  const totals = run.totals
  const step = totals?.steps[state.step.id]
  if (!totals || !step) return undefined
  const live =
    totals.ticking && state.latest?.status === 'running' ? Math.max(0, now - totals.at) : 0
  return step.workMs + live
}

/** What a step's cost details are headed with: the step, and every attempt when it took several. */
export function processStepCostTitle(stepName: string, attempts: number): string {
  return attempts > 1 ? `${stepName} · all ${attempts} attempts` : stepName
}

/** What a step has been charged across every attempt, as a chip label. */
export function processStepCostLabel(
  run: Pick<ProcessRun, 'totals'>,
  stepId: string,
): string | undefined {
  return costChipLabel(run.totals?.steps[stepId])
}

/**
 * What each step kind actually does, in the words a person picking one needs.
 *
 * Shared so the two peers cannot drift on the wording. Typed against
 * `ProcessStepKind`, so adding a kind upstream is one compile error here rather
 * than two silent gaps in two clients.
 */
export const PROCESS_KIND_BLURB: Record<ProcessStepKind, string> = {
  agent: 'An agent run in an isolated copy of the project.',
  check:
    'Build, type check, lint, format and unit tests the project has, run as plain commands over what the previous step committed — no agent, no judgement.',
  capture: 'Drive the app and file screenshots as evidence.',
  judge: 'Read the evidence and the diff, and return a verdict.',
  report: 'One model pass over the ledger. No tools, no workspace.',
  gate: 'Stop and wait for a person to decide.',
  process: 'A nested process, one level down.',
  script:
    'A script drives the served product, asking a model for an answer only where it needs one. An agent steps in only to get past a snag.',
  cleanup:
    'Any process can end with it: after you approve its sign-off, removes what is on the run’s cleanup list — hand-over notes, captures, temporary files — once the work is merged. No agent.',
  action: 'The host carries out the action you chose and the step ends with its outcome. No agent.',
}

/**
 * What a step is handed and what ends it, from the SDK's per-kind metadata.
 * The names are the role's own offer, before a host withholds any. Pure.
 */
export function processStepToolsView(
  step: Pick<ProcessPlanStep, 'kind' | 'agentType' | 'agentRole' | 'documents'>,
): ProcessStepToolsView {
  const { tools, noTools, exitLabel } = processStepToolsAndExit(step)
  return {
    exitLabel,
    tools,
    ...(tools.length > 0 ? { toolsLabel: PROCESS_STEP_TOOLS_LABEL(tools.length) } : {}),
    ...(noTools ? { noTools } : {}),
  }
}

/**
 * Where a definition came from, as the list row says it: shared, the group's
 * — by the group's name when it is known — or this project's, and which copy
 * it overrides when it shadows one. Pure.
 */
export function processScopeLabel(
  definition: Pick<ProcessDefinition, 'scope' | 'shadowsGlobal' | 'shadowsGroup'>,
  groupName?: string,
): string {
  if (definition.scope === 'group') {
    const group = groupName?.trim() ? groupName.trim().toUpperCase() : PROCESS_SCOPE_BADGES.group
    return definition.shadowsGlobal ? `${group} · ${PROCESS_SCOPE_BADGES.overridesShared}` : group
  }
  if (definition.scope !== 'project') return PROCESS_SCOPE_BADGES.shared
  if (definition.shadowsGroup) return PROCESS_SCOPE_BADGES.overridesGroup
  return definition.shadowsGlobal
    ? PROCESS_SCOPE_BADGES.overridesShared
    : PROCESS_SCOPE_BADGES.project
}

/** What a definition's page says of the copy it shadows, when it shadows one. Pure. */
export function processShadowNote(
  definition: Pick<ProcessDefinition, 'scope' | 'shadowsGlobal' | 'shadowsGroup'>,
): string | undefined {
  if (definition.scope === 'group') {
    return definition.shadowsGlobal ? PROCESS_SCOPE_COPY.groupShadowsShared : undefined
  }
  if (definition.scope !== 'project') return undefined
  if (definition.shadowsGroup) return PROCESS_SCOPE_COPY.projectShadowsGroup
  return definition.shadowsGlobal ? PROCESS_SCOPE_COPY.projectShadowsShared : undefined
}

/**
 * The removal a definition's page offers: this project's copy or the group's,
 * with the button's words. None for a shared one — a project screen never
 * edits the library. Pure.
 */
export function processRemoval(
  definition: Pick<ProcessDefinition, 'scope'>,
): { scope: ProcessWriteScope; label: string } | undefined {
  if (definition.scope === 'project') {
    return { scope: 'project', label: PROCESS_SCOPE_COPY.removeProjectCopy }
  }
  if (definition.scope === 'group') {
    return { scope: 'group', label: PROCESS_SCOPE_COPY.removeGroupCopy }
  }
  return undefined
}

/**
 * The group a project's process library reads from: its main group, by id
 * and title. `undefined` when the project is in none. Pure.
 */
export function processLibraryGroup(
  project: { mainGroupId?: string | null } | undefined,
  groups: readonly { id: string; title?: string }[],
): { id: string; name: string | undefined } | undefined {
  const id = project?.mainGroupId
  if (!id) return undefined
  const group = groups.find((one) => one.id === id)
  return { id, name: group?.title }
}

/**
 * Where a save is offered to go: this project and, when the project is in a
 * group, the group — by its name when known. Empty when there is no group,
 * so there is nothing to pick and the save goes to the project. Pure.
 */
export function processSaveTargets(
  group: { name?: string } | undefined,
): { value: ProcessWriteScope; label: string }[] {
  if (!group) return []
  return [
    { value: 'project', label: PROCESS_SCOPE_COPY.thisProject },
    { value: 'group', label: group.name?.trim() || PROCESS_SCOPE_COPY.theGroup },
  ]
}

/**
 * Where a draft is saved by default: the group for a group copy when the
 * project is in a group — editing it there edits it there — else the project.
 * Pure.
 */
export function processDefaultSaveTarget(
  draft: Pick<ProcessDefinition, 'scope'>,
  hasGroup: boolean,
): ProcessWriteScope {
  return hasGroup && draft.scope === 'group' ? 'group' : 'project'
}

/** A step's display name from its id, for a loop description. */
export function processStepName(definition: ProcessDefinition, stepId: string): string {
  return definition.steps.find((s) => s.id === stepId)?.name ?? stepId
}

/** A blank step for the editor's "add step". */
export function blankProcessStep(index: number): ProcessStep {
  return { id: `step-${index}`, name: `Step ${index}`, kind: 'agent', agentType: 'developer' }
}

/** A blank definition for the editor's "new". */
export function blankProcessDefinition(): ProcessDefinition {
  return {
    id: '',
    name: '',
    description: '',
    steps: [blankProcessStep(1)],
    loops: [],
    version: 1,
    updatedAt: 0,
  }
}

/**
 * A copy of an existing definition, ready to edit as a new one.
 *
 * The version resets: a copy has no history of its own, and carrying the
 * original's number would make the first save look like an edit to it.
 */
export function copyProcessDefinition(definition: ProcessDefinition): ProcessDefinition {
  return {
    ...structuredClone(definition),
    id: `${definition.id}-copy`,
    name: `${definition.name} (copy)`,
    version: 1,
  }
}

/**
 * Whether saving this draft would FORK a shared process into the project.
 *
 * Read from the definition being edited, not by looking its id back up: a user
 * who renames the id mid-edit is doing exactly the thing the warning explains,
 * and a lookup-based rule made the explanation vanish at that moment.
 */
export function isProcessFork(
  draft: Pick<ProcessDefinition, 'scope'>,
  target: ProcessWriteScope = 'project',
): boolean {
  return processForkNote(draft, target) !== undefined
}

/**
 * What the editor says when saving forks a copy: a shared process into the
 * project or the group, or the group's into the project. Pure.
 */
export function processForkNote(
  draft: Pick<ProcessDefinition, 'scope'>,
  target: ProcessWriteScope = 'project',
): string | undefined {
  if (draft.scope === 'global') {
    return target === 'group'
      ? PROCESS_SCOPE_COPY.forkSharedToGroup
      : PROCESS_SCOPE_COPY.forkSharedToProject
  }
  if (draft.scope === 'group' && target === 'project') return PROCESS_SCOPE_COPY.forkGroupToProject
  return undefined
}

/**
 * The agent run a PARKED step owns, when it has one.
 *
 * What makes "answer the question" reachable from the park banner. Shared
 * rather than written twice: which ledger entry answers the park is exactly the
 * kind of rule that gains cases, and a rule fixed in one peer and not the other
 * is the drift this module exists to prevent.
 *
 * Returns nothing unless the ref carries a `chatContextId` — that is what a host
 * navigates with, and offering the one control a park banner has when tapping it
 * would do nothing is worse than offering none.
 */
export function parkedRunRef(run: ProcessRun): ProcessNodeRunRef | undefined {
  const stepId = run.park?.stepId
  if (!stepId) return undefined
  for (let i = run.ledger.length - 1; i >= 0; i--) {
    const entry = run.ledger[i]
    if (entry.stepId === stepId && entry.runRef?.chatContextId) return entry.runRef
  }
  return undefined
}

/**
 * A node's visual state on the pipeline spine.
 *
 * Derived, not stored: it folds the run's cursor, the step's outcome and the
 * run's park point into the one word the marker needs. `parked` wins over
 * everything, because a run sitting on a decision is the thing the eye must find
 * first. `requeued` is a step a later pass went back over — a verify that failed
 * and sent the work back is NEXT again, not the red failure it no longer is.
 * `accepted` is a step the run carried on past although it was never proven —
 * its own unchecked attempt, or a nested run that succeeded over such steps.
 */
export type ProcessNodeState =
  | 'done'
  | 'accepted'
  | 'working'
  | 'failed'
  | 'parked'
  | 'queued'
  | 'skipped'
  | 'requeued'
  | 'rechecked'

/** The node state for one step, given where the run has parked (if anywhere). */
export function processNodeState(
  state: Pick<ProcessStepState, 'status' | 'outcome' | 'requeued' | 'rechecked'> & {
    step: { id: string }
    latest?: ProcessAcceptedEntry
  },
  parkedStepId: string | undefined,
): ProcessNodeState {
  if (parkedStepId !== undefined && state.step.id === parkedStepId) return 'parked'
  if (state.status === 'running') return 'working'
  if (state.requeued) return 'requeued'
  if (state.rechecked) return 'rechecked'
  if (state.status === 'pending') return 'queued'
  if (isProcessEntryAcceptedUnchecked(state.latest)) return 'accepted'
  if (state.outcome === 'failed' || state.outcome === 'errored' || state.outcome === 'unchecked')
    return 'failed'
  if (state.outcome === 'skipped') return 'skipped'
  return 'done'
}

/** The status tone a node marker carries. A parked GATE reads as review (ready
 * for you), any other park as on-hold (waiting for you) — the design's gold and
 * purple, not one "blocked" red. */
export function processNodeTone(nodeState: ProcessNodeState, isGate: boolean): ProcessStatusTone {
  switch (nodeState) {
    case 'done':
      return 'done'
    case 'accepted':
      return PROCESS_ACCEPTED_UNCHECKED_TONE
    case 'working':
      return PROCESS_LIVE_TONE
    case 'failed':
      return 'stuck'
    case 'parked':
      return isGate ? 'review' : 'on_hold'
    case 'skipped':
      return 'empty'
    default:
      return 'queued'
  }
}

/** The glyph a marker shows: a verdict where there is one, else the ordinal. */
export function processNodeGlyph(nodeState: ProcessNodeState, ordinal: number): string {
  switch (nodeState) {
    case 'done':
      return '✓'
    case 'failed':
    case 'accepted':
      return '!'
    case 'parked':
      return '?'
    default:
      return String(ordinal)
  }
}

/** How a node's marker is drawn — see {@link ProcessNodeLook}. */
export function processNodeLook(
  nodeState: ProcessNodeState,
  isGate: boolean,
  ordinal: number,
): ProcessNodeLook {
  const shape: ProcessNodeLook['shape'] =
    nodeState === 'working'
      ? 'ring'
      : nodeState === 'queued' ||
          nodeState === 'requeued' ||
          nodeState === 'skipped' ||
          nodeState === 'rechecked'
        ? 'dashed'
        : 'solid'
  return {
    tone: processNodeTone(nodeState, isGate),
    shape,
    spin: nodeState === 'working',
    glyph: processNodeGlyph(nodeState, ordinal),
  }
}

/**
 * A node's attempt badge. A requeued step names the attempt that is COMING —
 * "attempt 4 of 4 · next" — rather than the one that is over. A step that runs
 * only when work is sent back to it counts only the passes a send-back ran, not
 * the times the run passed through it.
 */
export function processNodeBadge(
  state: Pick<ProcessStepState, 'attempts' | 'requeued'> & {
    step: Pick<ProcessStep, 'id' | 'onlyWhenSentBack'>
    entries: readonly Pick<ProcessLedgerEntry, 'viaLoopId'>[]
  },
  run: IterationRun,
): string | undefined {
  const attempts = state.step.onlyWhenSentBack
    ? state.entries.filter((e) => e.viaLoopId !== undefined).length
    : state.attempts
  if (!state.requeued) return processIterationBadge(attempts, state.step.id, run)
  return `${processIterationBadge(attempts + 1, state.step.id, run)} · next`
}

/**
 * The line under a node. For a requeued step its last result is history, said
 * as such and drawn muted, so it cannot read as the current verdict.
 */
export function processNodeSummary(
  state: Pick<ProcessStepState, 'attempts' | 'requeued' | 'outcome' | 'rechecked'> & {
    latest?: Pick<ProcessLedgerEntry, 'summary'>
  },
): ProcessNodeSummary | undefined {
  if (state.rechecked && !state.requeued) {
    return { text: PROCESS_STEP_RECHECKED(state.rechecked.checkedSha), muted: true }
  }
  const summary = state.latest?.summary?.trim()
  if (!summary) return undefined
  if (!state.requeued) return { text: summary, muted: false }
  const failed =
    state.outcome === 'failed' || state.outcome === 'errored' || state.outcome === 'unchecked'
  return {
    text: failed
      ? `Attempt ${state.attempts} did not pass: ${summary}`
      : `Attempt ${state.attempts}: ${summary}`,
    muted: true,
  }
}

/** ms → "6m 12s" / "1m 04s" / "44s" / "1h 03m", the way the design writes them. */
export function formatProcessDuration(ms: number): string {
  const total = Math.max(0, Math.round(ms / 1000))
  if (total < 60) return `${total}s`
  const m = Math.floor(total / 60)
  const s = total % 60
  if (m < 60) return `${m}m ${String(s).padStart(2, '0')}s`
  const h = Math.floor(m / 60)
  return `${h}h ${String(m % 60).padStart(2, '0')}m`
}

type IterationRun = {
  plan: {
    steps: readonly Pick<ProcessStep, 'id' | 'kind' | 'onlyWhenSentBack'>[]
    loops: ProcessPlan['loops']
  }
} & Pick<ProcessRun, 'iterationGrants'>

/**
 * The "attempt N of M" badge for a node — shown ONLY once a loop has actually
 * fired (more than one attempt), because a "1 of 3" on every step is noise that
 * hides the one node that really did retry. M is how many times the step can
 * run: once, plus every pass each loop that goes back over it can still send
 * the work back for — the extra attempts the user granted included, as the
 * driver counts them. A feature reviewed before it is verified is sent back by
 * both, so its implement step can run more often than either loop allows alone.
 * A step that runs only when work is sent back to it has no pass of its own. A
 * step a person can send work back over at a gate has no cap: a person's
 * request for changes is never counted against a loop limit. Nor is a person
 * running a parked step again, so once those attempts take the step past the
 * cap the badge names the attempt alone.
 */
export function processIterationBadge(
  attempts: number,
  stepId: string,
  run: IterationRun,
): string | undefined {
  if (attempts <= 1) return undefined
  const order = run.plan.steps.map((s) => s.id)
  const at = order.indexOf(stepId)
  const own = run.plan.steps[at]?.onlyWhenSentBack ? 0 : 1
  let retries: number | undefined
  let uncapped = false
  for (const loop of run.plan.loops) {
    const from = order.indexOf(loop.from)
    const to = order.indexOf(loop.to)
    if (at === -1 || from === -1 || to === -1 || at < to || at > from) continue
    if (isProcessGateLoop(run.plan, loop)) uncapped = true
    retries = (retries ?? 0) + loop.maxIterations - 1 + (run.iterationGrants?.[loop.id] ?? 0)
  }
  const cap = retries === undefined || uncapped ? undefined : retries + own
  return cap === undefined || attempts > cap
    ? `attempt ${attempts}`
    : `attempt ${attempts} of ${cap}`
}

/**
 * The steps whose loops have sent the work back, named in plan order — what a
 * nested pipeline's retry banner says. A feature is sent back by its code review
 * as well as its verify, so the banner cannot assume which. Undefined until a
 * loop has fired.
 */
export function processLoopSenders(
  run: {
    plan: { steps: readonly Pick<ProcessStep, 'id' | 'name'>[]; loops: ProcessPlan['loops'] }
  } & Partial<Pick<ProcessRun, 'loopCounts'>>,
): string | undefined {
  const fired = new Set(
    run.plan.loops.filter((l) => (run.loopCounts?.[l.id] ?? 0) > 0).map((l) => l.from),
  )
  const names = run.plan.steps.filter((s) => fired.has(s.id)).map((s) => s.name)
  if (names.length === 0) return undefined
  return names.length === 1
    ? names[0]
    : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`
}

/**
 * The run's headline badge — refined for a park, which the plain status view
 * cannot be: a stop its agent manager has (`processRunStopHolder`) is "Manager
 * on it" in the running tone, a run stopped on the sign-off GATE is "Sign off"
 * (review), one stopped on a question or a failure is "Needs you" (on-hold),
 * as is one whose step's agent paused (`processAgentPauseOf`). A nested run passes `stopHolder` as its top-level run reads it
 * (`processRunStopHolderOf`). A leg held for its group's one sign-off reads
 * so, unless its `group`, when at hand, signs it off on its own run
 * (`isHeldForGroupSignOff`). Every other status reads straight from
 * {@link PROCESS_RUN_STATUS_VIEW}.
 */
export function processRunBadge(
  run: ProcessRun | ProcessRunWithPause,
  now: number,
  stopHolder: ProcessRunStopHolder | undefined = processRunStopHolder(run, now),
  group?: Pick<ProcessGroupRun, 'legs'>,
): { label: string; tone: ProcessStatusTone } {
  const integration = processIntegrationBadge(run)
  if (integration) return integration
  if (processAgentPauseOf(run)) return { label: PROCESS_RUN_WORDS.needsYou, tone: 'on_hold' }
  if (run.status === 'parked') {
    if (isHeldForGroupSignOff(run, group)) {
      return { label: GROUP_SIGN_OFF_TEXT.heldBadge, tone: 'queued' }
    }
    if (isProcessParkWaitingElsewhere(run.park)) {
      return { label: PROCESS_RUN_WORDS.waiting, tone: 'queued' }
    }
    if (stopHolder === 'manager') {
      return { label: PROCESS_RUN_WORDS.managerOnIt, tone: PROCESS_LIVE_TONE }
    }
    return run.park?.reason === 'gate'
      ? { label: PROCESS_RUN_WORDS.signOff, tone: 'review' }
      : { label: PROCESS_RUN_WORDS.needsYou, tone: 'on_hold' }
  }
  const ending = processRunPersonEnding(run)
  if (ending) return { label: ending.label, tone: ending.tone }
  return PROCESS_RUN_STATUS_VIEW[run.status]
}

/** The chat card, in the three states the design gives it — reports, never
 * decides. Its only action stays "Open the pipeline". */
export interface ProcessRunCardView {
  title: string
  badge: { label: string; tone: ProcessStatusTone }
  sub: string
  /** A second line drawn as a tinted strip — a pending decision, or a finished
   * summary. Absent while simply running. */
  body?: { text: string; tone: ProcessStatusTone }
  cta: string
}

/**
 * The card a launched run leaves in the chat, arranged for one render.
 *
 * Running shows the step it is on; parked says a decision is pending and points
 * into the run (never answers it here); finished leaves an honest summary so
 * "did it work?" is a normal next message. The counts come from the run itself,
 * so the card can never claim more than happened.
 */
export function processRunCardView(run: ProcessRun, now: number): ProcessRunCardView {
  const { completed, total } = processRunProgress(run)
  const current = processStepStates(run).find((s) => s.current)
  const badge = processRunBadge(run, now)
  const cta = 'Open the pipeline'
  const title = processRunChain(run)
  if (run.status === 'parked') {
    return {
      title,
      badge,
      sub: current ? current.step.name : `${completed}/${total} steps`,
      body: {
        text:
          processRunManagerLine(run, now) ??
          (run.park?.circling ? PROCESS_CIRCLING_CARD_LINE : undefined) ??
          (isHeldForGroupSignOff(run) ? GROUP_SIGN_OFF_TEXT.heldLine : undefined) ??
          (isProcessParkWaitingElsewhere(run.park) ? processRunWaitingLine(run) : undefined) ??
          (run.park?.reason === 'gate'
            ? 'Ready to sign off — decide in the run'
            : '1 decision pending — answer it in the run'),
        tone: badge.tone,
      },
      cta,
    }
  }
  if (run.status === 'succeeded') {
    return {
      title,
      badge,
      sub: `${completed} of ${total} steps`,
      body: { text: `${PROCESS_RUN_WORDS.done} · ${completed} of ${total} steps`, tone: 'done' },
      cta,
    }
  }
  if (run.status === 'failed' || run.status === 'cancelled') {
    const ending = processRunPersonEnding(run)
    return {
      title,
      badge,
      sub: `${completed}/${total} steps`,
      ...(ending ? { body: { text: ending.line, tone: ending.tone } } : {}),
      cta,
    }
  }
  return {
    title,
    badge,
    sub: current ? current.step.name : `${completed}/${total} steps`,
    cta,
  }
}

/**
 * Whether a step's attempts are separate agent runs, each with its own chat.
 *
 * Only then do per-attempt chips open anything different. A developer's fix
 * loop RESUMES one chat, so its three attempts are one conversation — chips for
 * it would all open the same place. A verifier runs fresh every time, so each
 * attempt is its own chat worth opening. Attempts that have not attached a chat
 * yet are left out rather than counted as different.
 */
export function hasIsolatedAttempts(
  entries: readonly Pick<ProcessLedgerEntry, 'runRef'>[],
): boolean {
  const chats = entries
    .map((e) => e.runRef?.chatContextId)
    .filter((c): c is string => c !== undefined)
  return chats.length >= 2 && new Set(chats).size === chats.length
}

/** A verify attempt's headline, toned the way the sign-off tones a section. */
export type VerifyReviewStatus = { tone: 'done' | 'review' | 'stuck'; label: string }

/** What a verify attempt came to, in the sign-off's words. */
export function verifyReviewStatus(
  entry: Pick<ProcessLedgerEntry, 'status' | 'outcome'>,
): VerifyReviewStatus {
  if (entry.status === 'running') return { tone: 'review', label: 'Verifying…' }
  switch (entry.outcome) {
    case 'passed':
      return { tone: 'done', label: 'Verify passed' }
    case 'failed':
      return { tone: 'stuck', label: 'Verify failed' }
    case 'errored':
      return { tone: 'stuck', label: 'Verify errored' }
    case 'waiting':
      return { tone: 'review', label: 'Waiting on you' }
    case 'skipped':
      return { tone: 'review', label: 'Skipped' }
    default:
      return { tone: 'review', label: 'Not proven' }
  }
}

/** A leaf opened from the pipeline: the run it owns, what to call it, and its ledger entry. */
export type ProcessOpenLeaf = {
  ref: ProcessNodeRunRef
  title: string
  /** The attempt it came from — lets its verify proof be re-read live as the run moves. */
  entryId?: string
}

/**
 * The leaf for one attempt of a step, or `undefined` when it has no run to open.
 * Numbered only when the step ran more than once.
 */
export function processAttemptLeaf(
  entry: ProcessLedgerEntry | undefined,
  stepName: string,
  attempt?: { index: number; total: number },
): ProcessOpenLeaf | undefined {
  if (!entry?.runRef) return undefined
  return {
    ref: entry.runRef,
    title: attempt && attempt.total > 1 ? `${stepName} · attempt ${attempt.index}` : stepName,
    entryId: entry.id,
  }
}

/** A verify leaf's proof, read from the run as it is NOW — not as it was when opened. */
export function processLeafReview(
  run: Pick<ProcessRun, 'ledger' | 'plan'>,
  leaf: Pick<ProcessOpenLeaf, 'entryId'>,
): { scope: ProcessVerifyReview; entry: ProcessLedgerEntry } | undefined {
  if (leaf.entryId === undefined) return undefined
  const entry = run.ledger.find((e) => e.id === leaf.entryId)
  if (!entry) return undefined
  const scope = processVerifyReview(run, entry)
  return scope ? { scope, entry } : undefined
}

/**
 * Whether a leaf opens: a verify attempt always does (its proof renders in
 * place), any other only when there is a chat to open and a way to show it.
 */
export function isProcessLeafOpenable(
  run: Pick<ProcessRun, 'ledger' | 'plan'>,
  leaf: ProcessOpenLeaf | undefined,
  canOpenTranscript: boolean,
): leaf is ProcessOpenLeaf {
  if (!leaf) return false
  if (processLeafReview(run, leaf)) return true
  return canOpenTranscript && leaf.ref.chatContextId !== undefined
}

/**
 * The newest attempt of a step that has something to open. A retry that never
 * attached a run (the reviewer could not start) must not make the step's earlier,
 * real attempt unreachable behind a dead "open".
 */
export function latestOpenableAttempt(
  run: Pick<ProcessRun, 'ledger' | 'plan'>,
  entries: readonly ProcessLedgerEntry[],
  stepName: string,
  canOpenTranscript: boolean,
): ProcessOpenLeaf | undefined {
  for (let i = entries.length - 1; i >= 0; i--) {
    const leaf = processAttemptLeaf(entries[i], stepName, { index: i + 1, total: entries.length })
    if (isProcessLeafOpenable(run, leaf, canOpenTranscript)) return leaf
  }
  return undefined
}

/**
 * The agent role that ran a step of `run`, found by the agent run's chat (a CLI
 * run is a sibling of the step's own run, sharing its chat) or its run id.
 * `undefined` when the run is not one of the process's steps or the step runs
 * no agent. Pure.
 */
export function processStepAgentTypeOfRun(
  run: Pick<ProcessRun, 'plan' | 'ledger'>,
  agentRun: { runId: string; chatContextId?: string },
): string | undefined {
  const entry = run.ledger.find(
    (e) =>
      e.runRef &&
      (e.runRef.runId === agentRun.runId ||
        (agentRun.chatContextId !== undefined &&
          e.runRef.chatContextId === agentRun.chatContextId)),
  )
  const step = entry ? run.plan.steps.find((s) => s.id === entry.stepId) : undefined
  return step?.kind === 'agent' ? (step.agentType ?? 'developer') : undefined
}

/**
 * How a finished process step's own view reads: a step that changed files and
 * proves its own work (a developer-verifier) shows its proof; one that only
 * changed files hands them to the verifier; anything else just finished. Pure.
 */
export function processStepFinishedView(input: { changedFiles: boolean; role?: string }): {
  kind: keyof typeof PROCESS_STEP_FINISHED_COPY
  title: string
  detail: string
} {
  const kind = !input.changedFiles
    ? 'finished'
    : input.role !== undefined && PROVING_AGENT_TYPES.includes(input.role)
      ? 'selfProven'
      : 'handoff'
  return { kind, ...PROCESS_STEP_FINISHED_COPY[kind] }
}

/**
 * Whether a story run is stopped at its sign-off — the screen leads with the
 * decision: its own stop (not one mirrored from a run below it), at the gate
 * that signs the work off — never a design approval. Pure.
 */
export function isProcessRunAtSignOff(run: Pick<ProcessRun, 'status' | 'park' | 'plan'>): boolean {
  return (
    run.status === 'parked' &&
    run.park?.reason === 'gate' &&
    run.park.childRunId === undefined &&
    processSignOffGateId(run.plan) === run.park.stepId
  )
}
