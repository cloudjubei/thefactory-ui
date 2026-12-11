import { useMemo, useState } from 'react'
import type {
  ProcessFullAutoTriggerCheck,
  ProcessManagerFullAutoCard,
  ProcessPlan,
  ProcessRun,
  ProcessWaitingAsk,
} from 'thefactory-tools/types'
import {
  fullAutoCards,
  fullAutoChatCardView,
  processWaitingView,
  supervisorPanelView,
  runFullAutoCards,
  type FullAutoCardView,
  type ProcessWaitingView,
  type ScopeStop,
  type SupervisorAction,
  type SupervisorRecord,
  type UseRunFullAuto,
  type UseSupervisor,
} from 'thefactory-ui/headless'

export type FullAutoCase =
  | 'plan-gate'
  | 'sign-off'
  | 'declined'
  | 'deferred'
  | 'escalated'
  | 'undone'

/** The moment every state is drawn at. */
export const FULL_AUTO_NOW = Date.UTC(2026, 11, 11, 15, 0)

const MINUTE = 60_000
const PROJECT = 'thefactory-tools'
const RUN_ID = 'run-full-auto'

export const FULL_AUTO_CASES: readonly { id: FullAutoCase; label: string; note: string }[] = [
  {
    id: 'plan-gate',
    label: 'Plan gate answered',
    note: 'Full auto answered the planner’s two questions with their ready answers, then approved the plan. Every check is clear; Undo is offered.',
  },
  {
    id: 'sign-off',
    label: 'Sign-off: re-check, then approve',
    note: 'The base moved since the checks ran, so full auto brought it in first; once the checks passed again it approved with the mode last chosen here (One commit). Two cards, newest first.',
  },
  {
    id: 'declined',
    label: 'Permission declined',
    note: 'A live check needed a token that is unset here, so every test would skip: full auto declined with a note and filed the gap. One check was judged, so its tag is dashed.',
  },
  {
    id: 'deferred',
    label: 'Blocker deferred',
    note: 'The agent was blocked on a feature that needs another project first: full auto deferred it with why. The feature stays open on its story.',
  },
  {
    id: 'escalated',
    label: 'Handed over on T2',
    note: 'The plan removes a field from a stored type: T2 Contract fired, so full auto answered nothing and the stop is yours. The fired check names what it read.',
  },
  {
    id: 'undone',
    label: 'Undone',
    note: 'The person undid an approval: the card is struck through and says full auto won’t give that answer here again; what already ran stays.',
  },
]

export const fullAutoCase = (value: string | null | undefined): FullAutoCase =>
  FULL_AUTO_CASES.find((c) => c.id === value)?.id ?? 'plan-gate'

const clean = (trigger: ProcessFullAutoTriggerCheck['trigger']): ProcessFullAutoTriggerCheck => ({
  trigger,
  fired: false,
  rule: 'clean',
  evidence: [],
})

const ALL_CLEAR: ProcessFullAutoTriggerCheck[] = [
  clean('security'),
  clean('contract'),
  clean('expectation'),
  clean('destructive'),
  clean('dependency'),
  clean('cost'),
]

const withCheck = (check: ProcessFullAutoTriggerCheck) =>
  ALL_CLEAR.map((c) => (c.trigger === check.trigger ? check : c))

const base = {
  runId: RUN_ID,
  rootRunId: RUN_ID,
  projectId: PROJECT,
}

const PLAN_GATE: SupervisorAction = {
  ...base,
  id: 'fa-plan',
  at: FULL_AUTO_NOW - 40 * MINUTE,
  kind: 'full-auto',
  what: 'Full auto answered “Export API” with Approve',
  parkedAt: FULL_AUTO_NOW - 41 * MINUTE,
  choice: 'approve',
  fullAuto: {
    stopKind: 'plan-gate',
    decision: 'act',
    answer: {
      choice: 'approve',
      label: 'Approve & start',
      questionAnswers: { q1: 'Keep the CSV columns', q2: 'Reuse the export queue' },
    },
    why: 'The plan keeps every acceptance item and adds no package; both questions had ready answers.',
    evidence: [
      'q1 → Keep the CSV columns',
      'q2 → Reuse the export queue',
      'features: 3, acceptance unchanged',
    ],
    checks: ALL_CLEAR,
    targetKey: `${RUN_ID}:plan-gate:approve`,
  },
}

const UPDATE_BASE: SupervisorAction = {
  ...base,
  id: 'fa-base',
  at: FULL_AUTO_NOW - 25 * MINUTE,
  kind: 'full-auto',
  what: 'Full auto answered “Export API” with Update base',
  parkedAt: FULL_AUTO_NOW - 26 * MINUTE,
  choice: 'update-base',
  fullAuto: {
    stopKind: 'sign-off',
    decision: 'act',
    answer: { choice: 'update-base' },
    why: 'main moved 4 commits since the checks ran: bring it in and check again before approving.',
    evidence: ['base moved: 4 commits', 'merge-tree: clean'],
    checks: ALL_CLEAR,
    targetKey: `${RUN_ID}:sign-off:update-base`,
  },
}

const APPROVE: SupervisorAction = {
  ...base,
  id: 'fa-approve',
  at: FULL_AUTO_NOW - 6 * MINUTE,
  kind: 'full-auto',
  what: 'Full auto answered “Export API” with Approve as one commit',
  parkedAt: FULL_AUTO_NOW - 7 * MINUTE,
  choice: 'approve',
  fullAuto: {
    stopKind: 'sign-off',
    decision: 'act',
    answer: { choice: 'approve', label: 'Approve as one commit', integration: 'squash' },
    why: 'Checks and review clean on the current base; One commit is the mode last chosen here.',
    evidence: ['checks: 412 passed', 'review: no findings', 'scaffolding scan: clean'],
    checks: ALL_CLEAR,
    targetKey: `${RUN_ID}:sign-off:approve`,
  },
}

const DECLINED: SupervisorAction = {
  ...base,
  id: 'fa-decline',
  at: FULL_AUTO_NOW - 12 * MINUTE,
  kind: 'full-auto',
  what: 'Full auto answered “Export API” with Decline',
  parkedAt: FULL_AUTO_NOW - 13 * MINUTE,
  choice: 'decline',
  result: 'Live export checks need EXPORT_TOKEN in CI',
  fullAuto: {
    stopKind: 'permission',
    decision: 'act',
    answer: {
      choice: 'decline',
      note: 'EXPORT_TOKEN is unset here, so every live test would skip. Prove it with the unit tests.',
    },
    why: 'The live check would prove nothing: its token is unset.',
    evidence: ['EXPORT_TOKEN: unset', 'proof plan: unit tests'],
    checks: withCheck({ ...clean('security'), judged: true }),
    targetKey: `${RUN_ID}:permission:decline`,
  },
}

const DEFERRED: SupervisorAction = {
  ...base,
  id: 'fa-defer',
  at: FULL_AUTO_NOW - 9 * MINUTE,
  kind: 'full-auto',
  what: 'Full auto answered “Export API” with Defer',
  parkedAt: FULL_AUTO_NOW - 10 * MINUTE,
  choice: 'defer',
  fullAuto: {
    stopKind: 'blocker',
    decision: 'act',
    answer: {
      choice: 'defer',
      note: 'Needs the backend export route first; left open with that reason.',
    },
    why: 'The blocker names work in another project, so the feature waits for it.',
    evidence: ['blocked on: thefactory-backend export route'],
    checks: ALL_CLEAR,
    targetKey: `${RUN_ID}:blocker:defer`,
  },
}

const ESCALATED: SupervisorAction = {
  ...base,
  id: 'fa-escalated',
  at: FULL_AUTO_NOW - 3 * MINUTE,
  kind: 'asked',
  what: '“Export API” needs you',
  parkedAt: FULL_AUTO_NOW - 4 * MINUTE,
  fullAuto: {
    stopKind: 'plan-gate',
    decision: 'escalate',
    trigger: 'contract',
    why: 'The plan removes a field from a stored type, so it is yours.',
    evidence: [],
    checks: withCheck({
      trigger: 'contract',
      fired: true,
      rule: 'persisted-type-narrowed',
      evidence: ['ExportJob.format removed (src/exportTypes.ts)'],
    }),
    targetKey: `${RUN_ID}:plan-gate:approve`,
  },
}

const GROUP_RETRY: SupervisorAction = {
  id: 'fa-group-retry',
  at: FULL_AUTO_NOW - 9 * MINUTE,
  kind: 'full-auto',
  what: 'Full auto answered “Export across projects” with Run this leg again',
  runId: 'group-export',
  rootRunId: 'group-export',
  parkedAt: FULL_AUTO_NOW - 10 * MINUTE,
  fullAuto: {
    stopKind: 'other',
    decision: 'act',
    groupAnswer: { choice: 'retry-leg', label: 'Run this leg again' },
    why: 'The backend leg could not start; it runs once more, as no trigger fired.',
    evidence: [],
    checks: ALL_CLEAR,
    targetKey: 'full-auto:group-export/leg-backend:other:retry-leg',
  },
}

const ACTIONS: Record<FullAutoCase, SupervisorAction[]> = {
  'plan-gate': [PLAN_GATE],
  'sign-off': [UPDATE_BASE, APPROVE],
  declined: [DECLINED],
  deferred: [DEFERRED],
  escalated: [ESCALATED],
  undone: [{ ...APPROVE, undoneAt: FULL_AUTO_NOW - 2 * MINUTE }],
}

const ESCALATED_STOP = {
  runId: RUN_ID,
  rootRunId: RUN_ID,
  parkedAt: FULL_AUTO_NOW - 4 * MINUTE,
  reason: 'step-waiting',
  stepId: 'plan-gate',
  stepName: 'Plan gate',
  detail: 'The plan removes ExportJob.format.',
  signature: 'fake-escalated',
  managerHandling: false,
  scope: { kind: 'project', projectId: PROJECT },
  projectId: PROJECT,
  title: 'Export API',
  forPerson: {
    question: 'Full auto stopped on T2 Contract: the plan removes ExportJob.format. Approve it?',
    recommended: { choice: 'request-changes', label: 'Keep the field' },
    options: [
      { choice: 'request-changes', label: 'Keep the field' },
      { choice: 'approve', label: 'Approve & start' },
    ],
  },
  asks: [],
  manager: { handling: false, escalated: true },
} as unknown as ScopeStop

/** A full-auto run's record in its project, in the case's state. */
export function fullAutoRecord(which: FullAutoCase | 'all'): SupervisorRecord {
  const actions =
    which === 'all'
      ? [PLAN_GATE, UPDATE_BASE, DECLINED, GROUP_RETRY, DEFERRED, APPROVE, ESCALATED]
      : ACTIONS[which]
  return {
    scope: { kind: 'project', projectId: PROJECT },
    enabled: false,
    agent: false,
    actions,
  }
}

/** The stops full auto handed over, as the case leaves them. */
export const fullAutoStops = (which: FullAutoCase | 'all'): ScopeStop[] =>
  which === 'escalated' || which === 'all' ? [ESCALATED_STOP] : []

const PLAN: ProcessPlan = {
  definitionId: 'feature-default',
  definitionScope: 'global',
  definitionVersion: 4,
  name: 'Feature',
  frozenAt: 0,
  steps: [
    { id: 'implement', name: 'Implement', kind: 'agent', agentType: 'developer' },
    { id: 'checks', name: 'Checks', kind: 'check' },
    { id: 'report', name: 'Report', kind: 'report' },
  ],
  loops: [],
}

/** The top-level run full auto answers on: launched with the manager on full auto. */
export function fullAutoRun(over: Partial<ProcessRun> = {}): ProcessRun {
  return {
    id: RUN_ID,
    projectId: PROJECT,
    scope: { kind: 'project', projectId: PROJECT },
    title: 'Export API',
    featureId: 'feature-export-api',
    status: 'running',
    input: {
      runner: 'cli',
      cliRunner: { cli: 'claude-code', model: 'claude-opus-5-5' },
      manager: {
        limits: { turns: 6, spendUsd: 10, wallClockMs: 2 * 60 * MINUTE, questions: 3 },
        autonomy: 'fullAuto',
      },
    },
    plan: PLAN,
    loopCounts: {},
    ledger: [],
    startedAt: FULL_AUTO_NOW - 90 * MINUTE,
    updatedAt: FULL_AUTO_NOW,
    ...over,
  } as ProcessRun
}

/** What the run hook gives the Manager tab in the case's state, Undo changing it in the page. */
export function useFullAutoRun(which: FullAutoCase): UseRunFullAuto {
  const [undone, setUndone] = useState<readonly string[]>([])
  return useMemo(() => {
    const view = supervisorPanelView(fullAutoRecord(which), [], { undoing: undone })
    return {
      cards: runFullAutoCards(view.fullAuto, RUN_ID),
      undo: (id: string) => setUndone((now) => [...now, id]),
    }
  }, [which, undone])
}

/** The supervisor drawer's hook on a full-auto project: every case's cards, Undo changing them in the page. */
export function useFullAutoSupervisor(): UseSupervisor {
  const [undone, setUndone] = useState<readonly string[]>([])
  return {
    view: supervisorPanelView(fullAutoRecord('all'), fullAutoStops('all'), { undoing: undone }),
    loading: false,
    setEnabled: () => {},
    setFallbackModel: () => {},
    toggle: () => {},
    refresh: () => {},
    undo: (id: string) => setUndone((now) => [...now, id]),
  }
}

export type AskCase = 'decline' | 'decline-note' | 'defer' | 'defer-note'

export const ASK_CASES: readonly { id: AskCase; label: string; note: string }[] = [
  {
    id: 'decline',
    label: 'Permission: Decline offered',
    note: 'A permission ask offers Decline beside Allow: the agent is refused and the same step carries on without it.',
  },
  {
    id: 'decline-note',
    label: 'Decline: why',
    note: 'Decline takes the person’s words: “Why decline?”, and Decline stays held back until there are some.',
  },
  {
    id: 'defer',
    label: 'Blocker: Defer offered',
    note: 'A blocker on a feature run offers Defer before Stop: the feature stays open for later and the run carries on.',
  },
  {
    id: 'defer-note',
    label: 'Defer: why',
    note: 'Defer takes the person’s words: “Why leave it for later?”, held back until there are some.',
  },
]

export const askCase = (value: string | null | undefined): AskCase =>
  ASK_CASES.find((c) => c.id === value)?.id ?? 'decline'

const PERMISSION: ProcessWaitingAsk = {
  kind: 'permission',
  agent: 'developer',
  title: 'Run the live export check',
  detail: 'The live check calls the export service with EXPORT_TOKEN.',
  request: {
    actionId: 'act-live',
    actionKind: 'network-unlock',
    toolName: 'runLiveCheck',
    host: 'export.example.test',
  },
} as ProcessWaitingAsk

const BLOCKER: ProcessWaitingAsk = {
  kind: 'blocker',
  agent: 'developer',
  title: 'The backend has no export route yet',
  detail: 'This feature calls POST /exports, which thefactory-backend does not have.',
} as ProcessWaitingAsk

/** The waiting card a case draws: a permission ask, or a feature run's blocker, choices as the run offers them. */
export function askWaitingView(which: AskCase): ProcessWaitingView {
  const ask = which === 'decline' || which === 'decline-note' ? PERMISSION : BLOCKER
  const run = fullAutoRun({
    status: 'parked',
    ledger: [
      {
        id: 'implement-1',
        stepId: 'implement',
        iteration: 1,
        status: 'running',
        startedAt: FULL_AUTO_NOW - 20 * MINUTE,
      },
    ],
    park: {
      reason: 'step-waiting',
      stepId: 'implement',
      message: ask.title,
      parkedAt: FULL_AUTO_NOW - 5 * MINUTE,
      ask,
    },
  } as Partial<ProcessRun>)
  return processWaitingView(run)!
}

/** The choice whose note composer a case opens with. */
export const askNoteFor = (which: AskCase): 'decline' | 'defer' | undefined =>
  which === 'decline-note' ? 'decline' : which === 'defer-note' ? 'defer' : undefined

export type RunChatFullAutoCase = 'told' | 'reparked' | 'ran' | 'merged'

export const RUN_CHAT_FULL_AUTO_CASES: readonly {
  id: RunChatFullAutoCase
  label: string
  note: string
}[] = [
  {
    id: 'told',
    label: 'In the run’s chat',
    note: 'Full auto approved the plan: the run’s own chat shows the same card as the Manager tab, with its checks and Undo.',
  },
  {
    id: 'reparked',
    label: 'Undone: the stop is back',
    note: 'Nothing ran past the plan gate yet, so Undo put the stop back: the card says it waits for you again.',
  },
  {
    id: 'ran',
    label: 'Undone after work ran',
    note: 'The run had already moved on: the card names the steps that ran, which stay.',
  },
  {
    id: 'merged',
    label: 'Undone after the merge',
    note: 'The sign-off was approved and merged: the merge stays, and the card says a merge is not undone here.',
  },
]

export const runChatFullAutoCase = (value: string | null | undefined): RunChatFullAutoCase =>
  RUN_CHAT_FULL_AUTO_CASES.find((c) => c.id === value)?.id ?? 'told'

const RUN_CHAT_ACTIONS: Record<RunChatFullAutoCase, SupervisorAction> = {
  told: PLAN_GATE,
  reparked: {
    ...PLAN_GATE,
    undoneAt: FULL_AUTO_NOW - MINUTE,
    undoOutcome: { outcome: 'reparked' },
  },
  ran: {
    ...PLAN_GATE,
    undoneAt: FULL_AUTO_NOW - MINUTE,
    undoOutcome: { outcome: 'ran', steps: ['implement', 'checks'] },
  },
  merged: { ...APPROVE, undoneAt: FULL_AUTO_NOW - MINUTE, undoOutcome: { outcome: 'merged' } },
}

/** The card the run's chat was told of in the case, as the backend writes it. */
export function runChatFullAutoCard(which: RunChatFullAutoCase): ProcessManagerFullAutoCard {
  const action = RUN_CHAT_ACTIONS[which]
  return {
    kind: 'full-auto',
    actionId: action.id,
    runId: action.runId!,
    parkedAt: action.parkedAt!,
    at: action.at,
    record: action.fullAuto!,
  }
}

/** The card a run's chat shows in the case: as told while unread, else live off the record; Undo changing it in the page. */
export function useRunChatFullAutoCase(which: RunChatFullAutoCase): {
  view: FullAutoCardView
  undo: (id: string) => void
} {
  const [undone, setUndone] = useState<readonly string[]>([])
  return useMemo(() => {
    const record = { ...fullAutoRecord('plan-gate'), actions: [RUN_CHAT_ACTIONS[which]] }
    const cards =
      which === 'told' && undone.length === 0 ? [] : fullAutoCards(record.actions, undone)
    return {
      view: fullAutoChatCardView(runChatFullAutoCard(which), RUN_ID, cards),
      undo: (id: string) => setUndone((now) => [...now, id]),
    }
  }, [which, undone])
}
