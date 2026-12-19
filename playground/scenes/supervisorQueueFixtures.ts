import { useMemo, useState } from 'react'
import { DEFAULT_PROCESS_MANAGER_SETTINGS } from 'thefactory-tools/constants'
import type {
  ProcessManagerAutonomy,
  ProcessManagerFinding,
  ProcessProposal,
  ProcessRunModel,
  WorkQueueCandidate,
  WorkQueueEntry,
  WorkQueueEntryState,
  WorkQueueRead,
} from 'thefactory-tools/types'
import {
  withQueueEntryAdded,
  withQueueEntryMoved,
  withQueueEntryRemoved,
  workQueueEntryKey,
} from 'thefactory-tools/utils'
import {
  launchManagerModelOf,
  launchManagerView,
  scopeManagerFallbackLabel,
  storyLaunchGrant,
  storyReadinessView,
  supervisorPanelView,
  withWorkQueueEntries,
  workQueueAddable,
  workQueueMoveIndex,
  workQueueView,
  type LaunchModelChipSlot,
  type PendingToolGrant,
  type ScopeStop,
  type StoryReadinessView,
  type SupervisorRecord,
  type LaunchAgentPick,
  type LaunchManagerLimitsTyped,
  type UseScopeManagerDefaults,
  type UseSupervisor,
  type SupervisorDrawerTab,
  type UseWorkQueue,
  type WorkQueueSlots,
} from 'thefactory-ui/headless'
import type { GetStoryResponse, ModelInfo } from '../../src/headless/api'
import { FAKE_PROCESS_RUN_STATISTICS } from '../../src/fakeBackend/fixtures/processRuns'
import { FAKE_DATA_STORY_ID, fakeDataLaunchProposal } from './fakeDataInProductFixtures'
import type { FixtureRoutes } from './onFixtures'

const PROJECT = 'thefactory-tools'
const GROUP = 'thefactory'
const AT = Date.UTC(2026, 10, 23, 9, 0)
const MINUTE = 60_000

const story = (storyId: string, planning?: false): WorkQueueEntry => ({
  kind: 'story',
  projectId: PROJECT,
  storyId,
  ...(planning === false ? { planning } : {}),
})

const ENTRIES: readonly WorkQueueEntry[] = [
  story('queue-panel'),
  story('supervisor-panel'),
  story('plan-first'),
  { kind: 'groupStory', groupId: GROUP, groupStoryId: 'run-throughs' },
  story('readiness-badge', false),
  story('slots-route'),
]

const TITLES: Readonly<Record<string, string>> = {
  'story:thefactory-tools/queue-panel': 'Queue panel for a project, a group and the Overseer',
  'story:thefactory-tools/supervisor-panel': 'Supervisor panel: on/off, what it did, what it asks',
  'story:thefactory-tools/plan-first': 'Plan first on launches',
  'groupStory:thefactory/run-throughs': 'Run-throughs on every project',
  'story:thefactory-tools/readiness-badge': 'Readiness badge on stories',
  'story:thefactory-tools/slots-route': 'Run slots route',
  'story:thefactory-tools/video-digest': 'Video digest, round 2',
  'story:thefactory-tools/tool-slips': 'Tool-call slips page',
  'story:thefactory-tools/later-search': 'Search across group notes',
  'story:thefactory-tools/later-export': 'Export a run’s evidence',
  'story:thefactory-tools/later-themes': 'Theme picker in settings',
  'story:thefactory-tools/later-digest': 'Weekly digest email',
  'story:thefactory-tools/later-shortcuts': 'Keyboard shortcuts sheet',
  'story:thefactory-tools/later-archive': 'Archive old chats',
}

const STATES: Record<string, WorkQueueEntryState> = {
  'story:thefactory-tools/queue-panel': { running: true },
  'story:thefactory-tools/supervisor-panel': { ready: true },
  'story:thefactory-tools/plan-first': { ready: false },
  'groupStory:thefactory/run-throughs': { waitingOn: ['Remote browser', 'Tester role'] },
  'story:thefactory-tools/readiness-badge': { ready: false },
  'story:thefactory-tools/slots-route': { done: true },
}

/** The project or group each queued entry is in, as the read names it. */
const WHERES: Readonly<Record<string, string>> = Object.fromEntries(
  ENTRIES.map((entry) => [
    workQueueEntryKey(entry),
    entry.kind === 'story' ? 'TheFactory tools' : 'TheFactory',
  ]),
)

/** Where the queue panel is shown. */
export type QueueCase = 'empty' | 'mixed' | 'cap-reached'

export const QUEUE_CASES: readonly { id: QueueCase; label: string; note: string }[] = [
  {
    id: 'empty',
    label: 'Empty',
    note: 'Nothing queued: one line says so, and the cap in use still shows. Add offers the project’s stories.',
  },
  {
    id: 'mixed',
    label: 'Every state',
    note: 'Running, next, waiting for a slot, waiting on blockers, not ready with planning off, and done; 9 of 10 working, so one starts next and the other waits for a slot.',
  },
  {
    id: 'cap-reached',
    label: 'Cap reached',
    note: '10 of 10 working and one run waiting for a slot: nothing starts, and every startable entry waits for a slot.',
  },
]

export const queueCase = (value: string | null | undefined): QueueCase =>
  QUEUE_CASES.find((c) => c.id === value)?.id ?? 'mixed'

const SLOTS: Readonly<Record<QueueCase, WorkQueueSlots>> = {
  empty: { cap: 10, working: 3, waiting: [] },
  mixed: { cap: 10, working: 9, waiting: [] },
  'cap-reached': {
    cap: 10,
    working: 10,
    waiting: [
      { runId: 'run-late', projectId: PROJECT, title: 'Tool-call slips page', position: 1 },
    ],
  },
}

/** The unfinished work the queue's read offers to add, none of it queued. */
const QUEUE_CANDIDATES: WorkQueueCandidate[] = [
  {
    entry: story('video-digest'),
    title: TITLES['story:thefactory-tools/video-digest']!,
    where: 'TheFactory tools',
  },
  {
    entry: story('tool-slips'),
    title: TITLES['story:thefactory-tools/tool-slips']!,
    where: 'TheFactory tools',
  },
]

/**
 * The queue panel's hook on the board: the case's queue as read — states,
 * titles and the work it may add — and its slots, changed in the page as the
 * real hook changes it on the routes: moves, adds and removes show at once,
 * and nothing goes to a server.
 */
export function useBoardWorkQueue(
  which: QueueCase,
  { added = [] }: { added?: readonly WorkQueueEntry[] } = {},
): UseWorkQueue {
  const [queue, setQueue] = useState<WorkQueueRead>(() =>
    withWorkQueueEntries(
      {
        scope: { kind: 'project', projectId: PROJECT },
        entries: which === 'empty' ? [] : [...ENTRIES],
        states: STATES,
        titles: TITLES,
        wheres: WHERES,
        candidates: QUEUE_CANDIDATES,
      },
      [...(which === 'empty' ? [] : ENTRIES), ...added],
    ),
  )
  const view = useMemo(() => workQueueView(queue, { slots: SLOTS[which] }), [queue, which])
  const candidates = useMemo(() => workQueueAddable(queue), [queue])
  const change = (next: (entries: WorkQueueEntry[]) => WorkQueueEntry[]) =>
    setQueue((q) => withWorkQueueEntries(q, next(q.entries)))
  const move = (entry: WorkQueueEntry, index: number) =>
    change((entries) => withQueueEntryMoved(entries, entry, index))
  const step = (entry: WorkQueueEntry, by: 1 | -1) =>
    change((entries) => {
      const to = workQueueMoveIndex(entries, entry, by)
      return to === undefined ? entries : withQueueEntryMoved(entries, entry, to)
    })
  return {
    view,
    candidates,
    loading: false,
    moveUp: (entry) => step(entry, -1),
    moveDown: (entry) => step(entry, 1),
    move,
    add: (entry, index) =>
      change((entries) =>
        entries.some((e) => workQueueEntryKey(e) === workQueueEntryKey(entry))
          ? entries
          : withQueueEntryAdded(entries, entry, index),
      ),
    remove: (entry) => change((entries) => withQueueEntryRemoved(entries, entry)),
    refresh: () => {},
  }
}

const ACTIONS: SupervisorRecord['actions'] = [
  {
    id: 'act-retry',
    at: AT - 52 * MINUTE,
    kind: 'answered',
    what: 'Retried Checks on “Plan first on launches”',
    runId: 'run-plan-first',
    projectId: PROJECT,
    choice: 'retry',
    result: 'Checks passed on the retry: the failure was the flaky watcher test.',
  },
  {
    id: 'act-model',
    at: AT - 40 * MINUTE,
    kind: 'answered',
    what: 'Moved “Run-throughs” to claude-sonnet-4-5 after a credit stop',
    runId: 'run-run-throughs',
    projectId: PROJECT,
    tool: 'setRunModel',
    result: 'The run carried on on the fallback model.',
  },
  {
    id: 'act-moot',
    at: AT - 31 * MINUTE,
    kind: 'closed-ask',
    what: 'Closed the ask about the stale base on “Queue panel”',
    runId: 'run-queue-panel',
    projectId: PROJECT,
    result: 'Already handled: the base was brought in by the run’s own retry.',
  },
  {
    id: 'act-start',
    at: AT - 12 * MINUTE,
    kind: 'started',
    what: 'Started “Supervisor panel: on/off, what it did, what it asks”',
    projectId: PROJECT,
  },
  {
    id: 'act-refused',
    at: AT - 4 * MINUTE,
    kind: 'refused',
    what: 'Could not start “Readiness badge on stories”',
    projectId: PROJECT,
    result: 'Not ready, and planning is off for it.',
  },
]

/** The planner's question about the images work it flagged already built. */
export const IMAGES_QUESTION = 'Prove it at head, or close the story as done?'

/** What the plan at the images story's gate shows already built, read off it with no agent. */
export const IMAGES_FINDING = {
  summary: 'Shipped on dev in 4f2a1c0: src/cliAgentRunner/cliImages.ts sends images to each CLI.',
  why: [
    'The planner flagged it already built:',
    '- feat2: Shipped on dev in 4f2a1c0: src/cliAgentRunner/cliImages.ts sends images to each CLI.',
    '- The story: docs/CLI_IMAGES.md describes it.',
    '',
    `The planner asks: ${IMAGES_QUESTION}`,
    '- Prove at head — A verifier proves it on the base; nothing is built again.',
    '- Close as done — The story is marked done with the evidence.',
  ].join('\n'),
  choice: 'approve' as const,
  question: {
    id: 'q1',
    question: IMAGES_QUESTION,
    answers: ['Prove at head', 'Close as done'],
    picked: 'Prove at head',
  },
  at: AT - MINUTE,
}

/** What the run's manager found on a sign-off, as its turn recorded it. */
export const SIGN_OFF_FINDING: ProcessManagerFinding = {
  kind: 'ask',
  question: 'The proof file is a test seam. Send it back to move it into the test?',
  readyAnswer: 'Send it back',
  options: ['Send it back', 'Approve as it is'],
  recommendation:
    'src/proof/fakeTimeline.ts is imported only by the verifier’s proof script; the shipped screens never read it. Moving it under test/ keeps the proof and ships nothing fake.',
  evidence: [
    { kind: 'file', ref: 'src/proof/fakeTimeline.ts' },
    { kind: 'step', ref: 'verify', label: 'Verify, attempt 1' },
  ],
  at: AT - MINUTE,
}

const STOP_BASE = {
  rootRunId: 'run-queue-panel',
  signature: 'sig',
  managerHandling: false,
  scope: { kind: 'project', projectId: PROJECT },
  projectId: PROJECT,
  manager: { on: true, handling: false, escalated: false },
}

const STOPS: ScopeStop[] = [
  {
    ...STOP_BASE,
    runId: 'run-queue-panel',
    parkedAt: AT - 6 * MINUTE,
    reason: 'step-failed',
    stepId: 'checks',
    stepName: 'Checks',
    detail: 'main fails its own checks.',
    title: TITLES['story:thefactory-tools/queue-panel']!,
    managerAsked: true,
    managerFinding: {
      kind: 'ask',
      question: 'main fails its own checks before this run’s change. Fix main first, or carry on?',
      readyAnswer: 'Fix main first',
      options: ['Fix main first', 'Carry on'],
      recommendation: 'The same two tests fail on main at 3ebadba8: carrying on hides the break.',
      evidence: [
        { kind: 'commit', ref: '3ebadba8', label: 'main @ 3ebadba8' },
        { kind: 'step', ref: 'checks', label: 'Checks, attempt 2' },
      ],
      at: AT - 5 * MINUTE,
    },
    forPerson: {
      question: 'main fails its own checks before this run’s change. Fix main first, or carry on?',
      recommended: {
        choice: 'retry',
        label: 'Fix main first',
        note: 'A base-fix run, then this run re-checks',
      },
      recommendedBy: 'host',
      options: [
        {
          choice: 'retry',
          label: 'Fix main first',
          note: 'A base-fix run, then this run re-checks',
        },
        { choice: 'continue', label: 'Carry on', note: 'Accept the break as known' },
      ],
    },
    asks: [],
  },
  {
    ...STOP_BASE,
    runId: 'run-signoff',
    rootRunId: 'run-signoff',
    parkedAt: AT - 2 * MINUTE,
    reason: 'gate',
    stepId: 'sign-off',
    stepName: 'Sign-off',
    detail: 'The sign-off diff adds a proof file.',
    title: 'Video digest, round 2',
    forPerson: {
      question: 'The diff adds src/proof/fakeTimeline.ts, a proof file. Send it back to drop it?',
      recommended: {
        choice: 'request-changes',
        label: 'Request changes',
        note: 'Drop the proof file',
      },
      recommendedBy: 'host',
      options: [
        { choice: 'approve', label: 'Approve as one commit', integration: 'squash' },
        { choice: 'approve', label: 'Approve and merge', integration: 'merge' },
        { choice: 'approve', label: 'Approve as a pull request', integration: 'pull-request' },
        { choice: 'request-changes', label: 'Request changes', note: 'Drop the proof file' },
        { choice: 'reject', label: 'Reject' },
      ],
    },
    asks: [{ actionId: 'ask-1', kind: 'tool', toolName: 'writeFile' }],
  },
  {
    ...STOP_BASE,
    runId: 'run-images',
    rootRunId: 'run-images',
    parkedAt: AT - MINUTE,
    reason: 'gate',
    stepId: 'plan-gate',
    stepName: 'Plan gate',
    detail: 'The plan waits for you.',
    title: 'A CLI agent turn can carry images',
    forPerson: {
      question: `The planner asks: “${IMAGES_QUESTION}” — Prove at head · Close as done. Answer it on the plan; approving goes with “Prove at head”.`,
      recommended: { choice: 'approve', label: 'Approve & start' },
      recommendedBy: 'host',
      options: [
        { choice: 'approve', label: 'Approve & start' },
        { choice: 'request-changes', label: 'Request changes' },
        { choice: 'reject', label: 'Reject' },
      ],
      finding: IMAGES_FINDING,
    },
    asks: [],
  },
] as ScopeStop[]

/** How a supervisor's ask in its chat is shown. */
export type SupervisorChatAskCase = 'plan-already-built' | 'manager-ask'

export const SUPERVISOR_CHAT_ASK_CASES: readonly {
  id: SupervisorChatAskCase
  label: string
  note: string
}[] = [
  {
    id: 'plan-already-built',
    label: 'Plan gate, already built',
    note: 'The supervisor’s ask at a plan gate whose planner flagged the work already built: “Already built” in orange leads the card with its line, the planner’s flags and question behind Why; the gate card under it approves, which goes with the planner’s answer picked on the plan.',
  },
  {
    id: 'manager-ask',
    label: 'Sign-off, the manager asks',
    note: 'An ask at a sign-off the run’s manager looked at: “Asks” leads with its question, its ready answer and the other one under it, the file and the step it points at, why behind Why; the card under it is the run’s own request for changes.',
  },
]

/** The grant a supervisor's ask in its chat is decided on: the run's own call, with what was found on its stop. */
export function supervisorChatAskGrant(which: SupervisorChatAskCase) {
  const plan = which === 'plan-already-built'
  const finding = plan ? IMAGES_FINDING : SIGN_OFF_FINDING
  const args = plan
    ? { runId: 'run-images', choice: 'approve' }
    : { runId: 'run-proof', choice: 'request-changes', note: 'Move the seam into the test.' }
  const hostDetail = plan
    ? {
        runTitle: 'A CLI agent turn can carry images',
        gateName: 'Plan gate',
        choice: 'approve',
        label: 'Approve & start',
        effect: 'Approve Plan gate: apply the plan to the story and start its implementation.',
      }
    : {
        runTitle: 'Timeline proof',
        gateName: 'Sign-off',
        choice: 'request-changes',
        label: 'Request changes',
        note: 'Move the seam into the test.',
        effect: 'Request changes at Sign-off: the developer gets your note.',
      }
  return {
    label: 'decideRunGate',
    toolName: 'decideRunGate',
    args,
    detail: {
      tool: 'decideRunGate',
      args,
      detail: hostDetail,
      ...('why' in finding ? { why: finding.why } : {}),
      finding,
    },
  }
}

export const supervisorChatAskCase = (value: unknown): SupervisorChatAskCase =>
  SUPERVISOR_CHAT_ASK_CASES.some((c) => c.id === value)
    ? (value as SupervisorChatAskCase)
    : 'plan-already-built'

/** Where the supervisor panel is shown. */
export type SupervisorCase = 'on' | 'off' | 'quiet' | 'overseer'

export const SUPERVISOR_CASES: readonly { id: SupervisorCase; label: string; note: string }[] = [
  {
    id: 'on',
    label: 'On, with actions and asks',
    note: 'Three stops handed over, each with its answers ready and the recommended one first — one its planner flagged already built, flagged with its line and Why, pointing to the planner’s question; five things it did, newest first, on the manager’s Handled cards.',
  },
  {
    id: 'off',
    label: 'Off',
    note: 'Switched off: every stop waits for the person. What it did before stays listed, and the stops still show their ready answers.',
  },
  {
    id: 'quiet',
    label: 'On, nothing yet',
    note: 'Switched on with nothing done and nothing waiting.',
  },
  {
    id: 'overseer',
    label: 'Overseer',
    note: 'The Overseer’s panel: the same switch and nothing else of its own — it has no model to pick; the fallback model lives in the manager defaults.',
  },
]

export const supervisorCase = (value: string | null | undefined): SupervisorCase =>
  SUPERVISOR_CASES.find((c) => c.id === value)?.id ?? 'on'

/** The supervisor panel's hook on the board: the case's record and the switch changing in the page. */
export function useBoardSupervisor(which: SupervisorCase): UseSupervisor {
  const [enabled, setEnabled] = useState(which !== 'off')
  const overseer = which === 'overseer'
  const quiet = which === 'quiet' || overseer
  const record: SupervisorRecord = {
    scope: overseer ? { kind: 'overseer' } : { kind: 'project', projectId: PROJECT },
    enabled,
    actions: quiet ? [] : ACTIONS,
  }
  return {
    view: supervisorPanelView(record, quiet ? [] : STOPS),
    loading: false,
    setEnabled,
    toggle: () => setEnabled((on) => !on),
    refresh: () => {},
    undo: () => {},
  }
}

const BOARD_DEFAULT_FALLBACK: ProcessRunModel = { runner: 'cli', cli: 'codex', model: 'gpt-5' }

/**
 * A scope's manager defaults on the board, as `useScopeManagerDefaults` keeps
 * them, every pick applying in the page: the model and the fallback through
 * the launch model chip, how far it goes and each limit.
 */
export function useBoardManagerDefaults(): UseScopeManagerDefaults {
  const [model, setModel] = useState<LaunchAgentPick>({ api: false })
  const [fallback, setFallback] = useState<ProcessRunModel | undefined>(BOARD_DEFAULT_FALLBACK)
  const [limits, setLimits] = useState<LaunchManagerLimitsTyped>({})
  const [autonomy, setAutonomy] = useState<ProcessManagerAutonomy>()
  const slotOf = (
    pick: LaunchAgentPick,
    set: (next: LaunchAgentPick) => void,
  ): LaunchModelChipSlot => ({
    api: pick.api,
    cli: pick.cli,
    model: pick.model,
    effort: pick.effort,
    onPick: (id) => set({ ...pick, model: id }),
    onPickCli: (cli, _credentialId, id) => set({ api: false, cli, ...(id ? { model: id } : {}) }),
    onPickApi: () => set({ api: true }),
    onPickEffort: (effort) => set({ ...pick, ...(effort ? { effort } : {}) }),
  })
  const fallbackPick: LaunchAgentPick = {
    api: fallback?.runner === 'api',
    ...(fallback?.cli ? { cli: fallback.cli } : {}),
    ...(fallback?.model ? { model: fallback.model } : {}),
  }
  return {
    view: launchManagerView({
      defaults: DEFAULT_PROCESS_MANAGER_SETTINGS,
      pick: { model, limits, ...(autonomy ? { autonomy } : {}) },
    }),
    modelSlot: slotOf(model, setModel),
    fallbackSlot: slotOf(fallbackPick, (next) => setFallback(launchManagerModelOf(next))),
    fallbackLine: scopeManagerFallbackLabel(fallback),
    hasFallback: fallback !== undefined,
    onLimit: (key, text) => setLimits((was) => ({ ...was, [key]: text })),
    onAutonomy: setAutonomy,
    clearFallback: () => setFallback(undefined),
  }
}

const BOARD_CLI_MODELS: ModelInfo[] = [
  { id: 'claude-opus-5-5', label: 'Opus 5.5', cli: 'claude-code' },
  { id: 'claude-sonnet-5-5', label: 'Sonnet 5.5', cli: 'claude-code' },
  { id: 'gpt-5', label: 'gpt-5', cli: 'codex' },
  { id: 'gpt-5-mini', label: 'gpt-5-mini', cli: 'codex' },
]

const BOARD_API_CONFIG = {
  id: 'cfg-1',
  name: 'Claude Opus',
  provider: 'anthropic',
  model: 'claude-opus-5-5',
}

/**
 * The launch model chip's props on the board, as a host fills them from the
 * slot: the CLI and its models, or the API; each pick goes to the slot.
 */
export function boardLaunchChipProps(slot: LaunchModelChipSlot) {
  const useCli = !slot.api && slot.cli !== undefined
  return {
    editable: true,
    ...(useCli ? (slot.model ? { model: slot.model } : {}) : { model: BOARD_API_CONFIG.model }),
    activeConfig: BOARD_API_CONFIG,
    recents: [BOARD_API_CONFIG],
    configs: [BOARD_API_CONFIG],
    onPick: () => slot.onPickApi(),
    onOpenSettings: () => {},
    getPrice: async () => undefined,
    useCli,
    onToggleUseCli: (next: boolean) =>
      next ? slot.onPickCli('claude-code', undefined, undefined) : slot.onPickApi(),
    enabledClis: ['claude-code', 'codex'],
    activeCli: slot.cli ?? null,
    onPickCli: (cli: string) => slot.onPickCli(cli, undefined, undefined),
    cliModels: BOARD_CLI_MODELS.filter((m) => m.cli === slot.cli),
    onPickCliModel: slot.onPick,
  }
}

/** Where the readiness badge is shown. */
export type ReadinessCase = 'ready' | 'problems' | 'pinned' | 'deferred-feature' | 'deferred-story'

export const READINESS_CASES: readonly { id: ReadinessCase; label: string; note: string }[] = [
  {
    id: 'ready',
    label: 'Ready',
    note: 'A spec, a plan, and every open feature has acceptance, a plan and context. Hover explains it can run without planning first.',
  },
  {
    id: 'problems',
    label: 'With problems',
    note: 'No plan; one feature without acceptance, one without context, one with an open question. Hover floats the list over the page; a click pins it.',
  },
  {
    id: 'pinned',
    label: 'Pinned open',
    note: 'Clicked: the list floats under the badge, the layout unmoved, until its close button, a click outside or Escape. Its top line says what Not ready means; a feature’s line opens it; Fix these starts the story’s chat on an agent briefed to fill it all in.',
  },
  {
    id: 'deferred-feature',
    label: 'Deferred feature',
    note: 'A story with no plan and one deferred feature lacking acceptance and a plan: only the story’s plan counts, as deferred work is not run.',
  },
  {
    id: 'deferred-story',
    label: 'Deferred story',
    note: 'A deferred story, like a done one, shows no badge.',
  },
]

export const readinessCase = (value: string | null | undefined): ReadinessCase =>
  READINESS_CASES.find((c) => c.id === value)?.id ?? 'problems'

const FEATURE = {
  status: 'pending',
  acceptance: 'It works against the routes.',
  plan: '1. Hook. 2. Panels.',
  context: ['src/headless'],
}

const LACKING_FEATURES = [
  { ...FEATURE, id: 'f1', title: 'Queue panel', acceptance: '' },
  { ...FEATURE, id: 'f2', title: 'Supervisor panel', context: [] },
  {
    ...FEATURE,
    id: 'f3',
    title: 'Plan first',
    questions: [{ id: 'q1', question: 'Where does the toggle sit?', status: 'open' }],
  },
]

const READINESS_STORIES: Record<
  ReadinessCase,
  { status: string; plan: string; features: object[] }
> = {
  ready: {
    status: 'pending',
    plan: '1. Queue. 2. Supervisor. 3. Planning.',
    features: [{ ...FEATURE, id: 'f1', title: 'Queue panel' }],
  },
  problems: { status: 'pending', plan: '', features: LACKING_FEATURES },
  pinned: { status: 'pending', plan: '', features: LACKING_FEATURES },
  'deferred-feature': {
    status: 'pending',
    plan: '',
    features: [
      { ...FEATURE, id: 'f1', title: 'Queue panel' },
      { id: 'f2', title: 'Later', status: 'deferred', context: [] },
    ],
  },
  'deferred-story': {
    status: 'deferred',
    plan: '',
    features: [{ id: 'f1', title: 'Later', status: 'deferred', context: [] }],
  },
}

export function readinessFixture(which: ReadinessCase): StoryReadinessView {
  return storyReadinessView({
    description: 'Queue, supervisor and planning on screen.',
    blockers: [],
    ...READINESS_STORIES[which],
  } as never)
}

/** Where the launch card's Plan first toggle is shown. */
export type PlanFirstCase = 'on' | 'off' | 'not-offered'

export const PLAN_FIRST_CASES: readonly { id: PlanFirstCase; label: string; note: string }[] = [
  {
    id: 'on',
    label: 'On by default',
    note: 'The story’s process plans first: the toggle shows, on. Start run sends no planning, so the run plans first.',
  },
  {
    id: 'off',
    label: 'Off',
    note: 'The agent’s ask turned planning off, so the toggle starts off; Start run sends planning: false.',
  },
  {
    id: 'not-offered',
    label: 'Not offered',
    note: 'The process has no plan step: the card shows no toggle and sends none.',
  },
]

export const planFirstCase = (value: string | null | undefined): PlanFirstCase =>
  PLAN_FIRST_CASES.find((c) => c.id === value)?.id ?? 'on'

/** The reads the launch card makes, its preview saying whether the run plans first. */
export function planFirstLaunchRoutes(which: PlanFirstCase): FixtureRoutes {
  const preview = (): ProcessProposal & { planning: boolean } => {
    const own = fakeDataLaunchProposal('no-screens')
    return {
      ...own,
      steps:
        which === 'not-offered'
          ? own.steps
          : [
              { id: 'plan', name: 'Plan', kind: 'agent', agent: true, agentRole: 'planner' },
              ...own.steps,
            ],
      planning: which !== 'not-offered',
    }
  }
  return {
    'POST /api/v1/processes/preview': (_, __, body) =>
      (body as { planning?: boolean } | undefined)?.planning === false
        ? { ...preview(), steps: preview().steps.filter((s) => s.id !== 'plan'), planning: false }
        : preview(),
    '/api/v1/process-runs/statistics': () => FAKE_PROCESS_RUN_STATISTICS,
    '/api/v1/projects/{projectId}/notes': () => [],
    '/api/v1/projects/{projectId}/stories/order': () => [FAKE_DATA_STORY_ID],
  }
}

/** The story launch for the case; the ask turns planning off for `off`. */
export function planFirstGrant(
  which: PlanFirstCase,
  onLaunch: (metadata: Record<string, unknown>) => void,
): PendingToolGrant {
  const grant = storyLaunchGrant({
    storyId: FAKE_DATA_STORY_ID,
    chatRunner: 'api',
    onLaunch: async (metadata) => onLaunch(metadata),
    onCancel: () => {},
  })
  if (which !== 'off') return grant
  const args = { ...(grant.args as Record<string, unknown>), planning: false }
  return { ...grant, args, detail: { tool: grant.toolName, args } }
}

/** What Start run sent of planning, as the scenes show it. */
export const planFirstSentLine = (sent: Record<string, unknown>): string =>
  `Sent planning: ${JSON.stringify(sent.planning ?? null)}`

/** Two stories for the board's readiness footer: one ready, one with problems. */
export function readinessBoardStories(): GetStoryResponse[] {
  const card = (id: string, title: string) =>
    ({ id, title, status: 'pending', features: [] }) as unknown as GetStoryResponse
  return [card('board-ready', 'Queue panel'), card('board-lacking', 'Supervisor panel')]
}

/** The work the board's rows show, in a project's list: queued, not queued, and done. */
export const BOARD_ROW_ENTRIES: readonly {
  entry: WorkQueueEntry
  title: string
  startable: boolean
}[] = [
  {
    entry: story('queue-panel'),
    title: TITLES['story:thefactory-tools/queue-panel']!,
    startable: false,
  },
  {
    entry: story('supervisor-panel'),
    title: TITLES['story:thefactory-tools/supervisor-panel']!,
    startable: true,
  },
  {
    entry: { kind: 'groupStory', groupId: GROUP, groupStoryId: 'run-throughs' },
    title: TITLES['groupStory:thefactory/run-throughs']!,
    startable: true,
  },
  {
    entry: story('video-digest'),
    title: TITLES['story:thefactory-tools/video-digest']!,
    startable: true,
  },
  { entry: story('shipped'), title: 'Brand fonts', startable: false },
]

/** The story the board's "after adding" state has queued last. */
export const BOARD_ADDED_ENTRY: WorkQueueEntry = story('video-digest')

/** Where the supervisor's header pill is shown. */
export type SupervisorButtonCase = 'on' | 'off' | 'asks' | 'open'

export const SUPERVISOR_BUTTON_CASES: readonly {
  id: SupervisorButtonCase
  label: string
  note: string
}[] = [
  {
    id: 'on',
    label: 'On',
    note: 'On, 9 of 10 slots in use, nothing waiting: a green dot and 9/10.',
  },
  { id: 'off', label: 'Off', note: 'Off: a grey dot and Off in place of the slots.' },
  {
    id: 'asks',
    label: 'With asks',
    note: 'On with three asks waiting: the purple bubble counts them.',
  },
  { id: 'open', label: 'Drawer open', note: 'Pressed while its drawer is open.' },
]

export const supervisorButtonCase = (value: string | null | undefined): SupervisorButtonCase =>
  SUPERVISOR_BUTTON_CASES.find((c) => c.id === value)?.id ?? 'asks'

/** The supervisor hook a pill case reads: asks only where the case has them. */
export function useBoardButtonSupervisor(which: SupervisorButtonCase): UseSupervisor {
  const supervisor = useBoardSupervisor(which === 'off' ? 'off' : 'on')
  const view = supervisor.view!
  return which === 'on' || which === 'off'
    ? { ...supervisor, view: { ...view, asks: [] } }
    : supervisor
}

/** Where the supervisor drawer is shown. */
export type SupervisorDrawerCase =
  | 'asks'
  | 'queue'
  | 'actions'
  | 'no-asks'
  | 'empty-queue'
  | 'off'
  | 'manager-defaults'
  | 'overseer'
  | 'highlighted'

export const SUPERVISOR_DRAWER_CASES: readonly {
  id: SupervisorDrawerCase
  label: string
  note: string
}[] = [
  {
    id: 'asks',
    label: 'Asks',
    note: 'Three asks, each with its answers ready, the recommended one first, and Open run. The sign-off is never approved by the supervisor: it offers one approval per way the work can come in — the way last chosen for the run first — beside Request changes and Reject, and a click resumes the sign-off as the sign-off card does. The last is a plan its planner flagged already built: the question points to the planner’s own question with its answers, “Already built” and its line under it, the planner’s flags and question behind Why, and Approve & start recommended — it goes with the answer picked on the plan — never Reject by default.',
  },
  {
    id: 'queue',
    label: 'Queue',
    note: 'Every state in order, with the hint, Add, and move up, down and remove on each row.',
  },
  {
    id: 'actions',
    label: 'What it did',
    note: 'Five things it did, newest first, on the manager’s Handled cards.',
  },
  { id: 'no-asks', label: 'No asks', note: 'On with nothing waiting: “Nothing waits for you.”' },
  {
    id: 'empty-queue',
    label: 'Empty queue',
    note: 'Nothing queued: one line says so, and Add offers the project’s stories.',
  },
  { id: 'off', label: 'Off', note: 'Switched off: every stop waits for the person.' },
  {
    id: 'manager-defaults',
    label: 'Manager defaults',
    note: 'The scope’s manager defaults under the slot meter, folded to “Manager · Run’s model” with how far it goes and its limits; a press unfolds the model and the fallback on the launch model chip — Codex · gpt-5 set, with Clear — every pick applying at once. No supervisor model, no Open its chat.',
  },
  {
    id: 'overseer',
    label: 'Overseer',
    note: 'The Overseer’s drawer: its manager defaults are the ones every scope falls back to.',
  },
  {
    id: 'highlighted',
    label: 'Opened from a row',
    note: 'A row’s Queue chip opened it on Queue in a long queue: the outlined entry, 11th, is scrolled into view.',
  },
]

export const supervisorDrawerCase = (value: string | null | undefined): SupervisorDrawerCase =>
  SUPERVISOR_DRAWER_CASES.find((c) => c.id === value)?.id ?? 'asks'

const DRAWER_SUPERVISOR: Readonly<Record<SupervisorDrawerCase, SupervisorCase>> = {
  asks: 'on',
  queue: 'on',
  actions: 'on',
  'no-asks': 'quiet',
  'empty-queue': 'on',
  off: 'off',
  'manager-defaults': 'on',
  overseer: 'overseer',
  highlighted: 'on',
}

const DRAWER_TAB: Readonly<Record<SupervisorDrawerCase, SupervisorDrawerTab>> = {
  asks: 'asks',
  queue: 'queue',
  actions: 'actions',
  'no-asks': 'asks',
  'empty-queue': 'queue',
  off: 'asks',
  'manager-defaults': 'asks',
  overseer: 'asks',
  highlighted: 'queue',
}

/** More queued work after the mixed queue, so the outlined row sits below the fold. */
const LONG_QUEUE_EXTRA: readonly WorkQueueEntry[] = [
  story('later-search'),
  story('later-export'),
  story('later-themes'),
  story('later-digest'),
  story('later-shortcuts'),
  story('later-archive'),
]

/** A drawer case's hooks, the tab it opens on, the row it outlines and the scope under its title. */
export function useBoardDrawer(which: SupervisorDrawerCase) {
  const supervisorCaseOf = DRAWER_SUPERVISOR[which]
  const supervisor = useBoardSupervisor(supervisorCaseOf)
  const queue = useBoardWorkQueue(
    which === 'empty-queue' ? 'empty' : 'mixed',
    which === 'highlighted' ? { added: LONG_QUEUE_EXTRA } : {},
  )
  const overseer = supervisorCaseOf === 'overseer'
  const managerDefaults = useBoardManagerDefaults()
  return {
    supervisor,
    queue,
    managerDefaults,
    initialTab: DRAWER_TAB[which],
    scopeName: overseer ? 'Whole Overseer' : 'TheFactory tools',
    ...(which === 'highlighted' ? { highlightKey: 'story:thefactory-tools/later-shortcuts' } : {}),
  }
}

const TONE_STATES: Record<string, WorkQueueEntryState> = {
  'story:thefactory-tools/tone-next': { ready: true },
  'story:thefactory-tools/tone-slot': { ready: true },
  'story:thefactory-tools/tone-blocked': { waitingOn: ['Login API'] },
  'story:thefactory-tools/tone-not-ready': { ready: false },
  'story:thefactory-tools/tone-running': { running: true },
  'story:thefactory-tools/tone-done': { done: true },
}

const TONE_ENTRIES: readonly WorkQueueEntry[] = [
  story('tone-next'),
  story('tone-slot'),
  story('tone-blocked'),
  story('tone-not-ready', false),
  story('tone-running'),
  story('tone-done'),
  story('tone-queued'),
]

/** A queue holding one entry in each state, so its chips show every tone. */
export function toneQueue(): Pick<UseWorkQueue, 'view' | 'add'> {
  return {
    view: workQueueView(
      {
        scope: { kind: 'project', projectId: PROJECT },
        entries: [...TONE_ENTRIES],
        states: TONE_STATES,
        titles: {},
        wheres: {},
        candidates: [],
      },
      { slots: { cap: 10, working: 9, waiting: [] } },
    ),
    add: () => {},
  }
}
