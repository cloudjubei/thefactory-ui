import { DEFAULT_PROCESS_MANAGER_SETTINGS } from 'thefactory-tools/constants'
import type { ScopeMemory, WorkQueueEntry } from 'thefactory-tools/types'

import type { UseScopeManagerDefaults } from '../../hooks/useScopeManagerDefaults'
import { NO_LAUNCH_AGENT_PICK } from '../launchAgentPickConstants'
import type { LaunchModelChipSlot } from '../launchAgentPickTypes'
import { launchManagerView } from '../launchManager'
import { scopeManagerFallbackLabel } from '../scopeManagerDefaults'

import type { UseSupervisor } from '../../hooks/useSupervisor'
import { scopeMemoryView } from '../scopeMemory'
import type { ScopeMemoryViewInput, UseScopeMemory } from '../scopeMemoryTypes'
import type { UseWorkQueue } from '../../hooks/useWorkQueue'
import { supervisorPanelView } from '../supervisorPanel'
import type { ScopeStop, SupervisorRecord } from '../supervisorPanelTypes'
import { workQueueView } from '../workQueue'

export const FAKE_QUEUE_A: WorkQueueEntry = { kind: 'story', projectId: 'tools', storyId: 'a' }
export const FAKE_QUEUE_B: WorkQueueEntry = { kind: 'story', projectId: 'tools', storyId: 'b' }
export const FAKE_QUEUE_C: WorkQueueEntry = { kind: 'story', projectId: 'tools', storyId: 'c' }
export const FAKE_QUEUE_D: WorkQueueEntry = { kind: 'story', projectId: 'tools', storyId: 'd' }

type Spy = (...args: any[]) => void

/**
 * A queue panel's hook answer on three stories — running, next and waiting on
 * a blocker — with one more story, Delta, to add.
 */
export function fakeWorkQueue(spy: () => Spy, empty = false): UseWorkQueue {
  const entries = empty ? [] : [FAKE_QUEUE_A, FAKE_QUEUE_B, FAKE_QUEUE_C]
  const candidates = [{ entry: FAKE_QUEUE_D, title: 'Delta', where: 'Tools' }]
  return {
    view: workQueueView(
      {
        scope: { kind: 'project', projectId: 'tools' },
        entries,
        states: {
          'story:tools/a': { running: true },
          'story:tools/b': { ready: true },
          'story:tools/c': { waitingOn: ['Login API'] },
        },
        titles: { 'story:tools/a': 'Alpha', 'story:tools/b': 'Beta', 'story:tools/c': 'Gamma' },
        wheres: { 'story:tools/a': 'Tools', 'story:tools/b': 'Tools', 'story:tools/c': 'Tools' },
        candidates,
      },
      { slots: { cap: 10, working: 7, waiting: [] } },
    ),
    candidates,
    loading: false,
    moveUp: spy(),
    moveDown: spy(),
    move: spy(),
    add: spy(),
    remove: spy(),
    refresh: spy(),
  }
}

export const FAKE_SUPERVISOR_RECORD: SupervisorRecord = {
  scope: { kind: 'project', projectId: 'tools' },
  enabled: true,
  actions: [
    {
      id: 'act-1',
      at: 1_000,
      kind: 'answered',
      what: 'Retried Implement after a flaky check',
      runId: 'r1',
      projectId: 'tools',
      choice: 'retry',
      result: 'The step passed on the retry.',
    },
  ],
}

export const FAKE_SUPERVISOR_STOP = {
  runId: 'r2',
  rootRunId: 'r2',
  parkedAt: 5_000,
  reason: 'step-failed',
  stepName: 'Implement',
  detail: 'main fails its own checks.',
  signature: 'sig',
  managerHandling: false,
  scope: { kind: 'project', projectId: 'tools' },
  projectId: 'tools',
  title: 'Queue panel',
  forPerson: {
    question: 'main fails its own checks. Fix main first, or carry on?',
    recommended: { choice: 'retry', label: 'Fix main first' },
    recommendedBy: 'host',
    options: [
      { choice: 'retry', label: 'Fix main first' },
      { choice: 'continue', label: 'Carry on' },
    ],
  },
  asks: [],
  manager: { on: true, handling: false, escalated: false },
} as unknown as ScopeStop

/** A supervisor panel's hook answer: on, one thing done, one stop handed over. */
export function fakeSupervisor(spy: () => Spy, enabled = true): UseSupervisor {
  return {
    view: supervisorPanelView({ ...FAKE_SUPERVISOR_RECORD, enabled }, [FAKE_SUPERVISOR_STOP]),
    loading: false,
    setEnabled: spy(),
    toggle: spy(),
    refresh: spy(),
    undo: spy(),
  }
}

/** The Overseer's supervisor panel hook answer: on, nothing done. */
export function fakeOverseerSupervisor(spy: () => Spy): UseSupervisor {
  return {
    view: supervisorPanelView({ scope: { kind: 'overseer' }, enabled: true, actions: [] }, []),
    loading: false,
    setEnabled: spy(),
    toggle: spy(),
    refresh: spy(),
    undo: spy(),
  }
}

/** A scope's manager defaults hook answer: act within limits on the run's model, a fallback set. */
export function fakeScopeManagerDefaults(spy: () => Spy): UseScopeManagerDefaults {
  const slot = (model: string | undefined): LaunchModelChipSlot => ({
    api: false,
    cli: 'codex',
    model,
    effort: undefined,
    onPick: spy(),
    onPickCli: spy(),
    onPickApi: spy(),
    onPickEffort: spy(),
  })
  return {
    view: launchManagerView({
      defaults: DEFAULT_PROCESS_MANAGER_SETTINGS,
      pick: { model: NO_LAUNCH_AGENT_PICK, limits: {} },
    }),
    modelSlot: slot(undefined),
    fallbackSlot: slot('gpt-5'),
    fallbackLine: scopeManagerFallbackLabel({ runner: 'cli', cli: 'codex', model: 'gpt-5' }),
    hasFallback: true,
    onLimit: spy(),
    onAutonomy: spy(),
    clearFallback: spy(),
  }
}

export const FAKE_MEMORY_NOW = 1_800_000_000_000

/** A project's memory: a decision of the person's, a known fault from two stops and a thing to watch. */
export const FAKE_SCOPE_MEMORY: ScopeMemory = {
  version: 4,
  entries: [
    {
      key: 'merge-main',
      kind: 'decision',
      text: 'Group runs merge into main, never dev.',
      by: 'person',
      at: FAKE_MEMORY_NOW - 3 * 86_400_000,
    },
    {
      key: 'sync-schemas',
      kind: 'fault',
      text: 'Backend typecheck fails until schemas are synced.',
      by: 'supervisor',
      at: FAKE_MEMORY_NOW - 86_400_000,
      lastAt: FAKE_MEMORY_NOW - 20 * 60_000,
      seen: 7,
      refs: ['run/r1/stop/100', 'run/r7/stop/200'],
    },
    {
      key: 'flaky-queue',
      kind: 'watch',
      text: 'The queue tab end-to-end test is flaky.',
      by: 'manager',
      at: FAKE_MEMORY_NOW - 9 * 3_600_000,
      seen: 2,
    },
  ],
}

/** A scope memory hook answer drawn from `memory` as the real hook draws it, each action a spy. */
export function fakeScopeMemory(
  spy: () => Spy,
  memory: ScopeMemory = FAKE_SCOPE_MEMORY,
  over: Partial<ScopeMemoryViewInput> = {},
): UseScopeMemory {
  return {
    view: scopeMemoryView(memory, {
      now: FAKE_MEMORY_NOW,
      scope: { kind: 'project', projectId: 'tools' },
      folded: new Set(),
      fresh: new Set(),
      removed: false,
      ...over,
    }),
    toggleSection: spy(),
    startAdd: spy(),
    startEdit: spy(),
    setDraftText: spy(),
    setDraftKind: spy(),
    cancel: spy(),
    save: spy(),
    remove: spy(),
    undo: spy(),
  }
}
