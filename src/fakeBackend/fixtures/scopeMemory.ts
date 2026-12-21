import type { ScopeMemory, ScopeMemoryEntry } from 'thefactory-tools/types'

const MIN = 60_000
const HR = 60 * MIN
const DAY = 24 * HR

/** The clock the sample memory is dated against. */
export const FAKE_SCOPE_MEMORY_NOW = Date.UTC(2026, 11, 21, 12, 0, 0)

const ago = (ms: number): number => FAKE_SCOPE_MEMORY_NOW - ms
const stop = (runId: string, ms: number): string => `run/${runId}/stop/${ago(ms)}`

/** A project's memory as the accepted design shows it: three decisions, four known faults, two things to watch. */
export const FAKE_SCOPE_MEMORY_ENTRIES: readonly ScopeMemoryEntry[] = [
  {
    key: 'main-not-dev',
    kind: 'decision',
    text: 'Group runs merge into main, never dev.',
    by: 'person',
    at: ago(3 * DAY),
  },
  {
    key: 'copy-skips-playground',
    kind: 'decision',
    text: 'Copy-only changes skip the playground proof.',
    by: 'person',
    at: ago(6 * DAY),
  },
  {
    key: 'resume-after-credits',
    kind: 'decision',
    text: 'Resume a run parked on a credit stop once credits are back.',
    by: 'manager',
    at: ago(5 * DAY),
    lastAt: ago(2 * HR),
    seen: 4,
    refs: [stop('run-feature', 5 * DAY), stop('run-story', 2 * HR)],
  },
  {
    key: 'cause:backend-schemas-unsynced',
    kind: 'fault',
    text: 'Backend typecheck fails until schemas are synced; run sync-schemas first.',
    by: 'supervisor',
    at: ago(4 * DAY),
    lastAt: ago(20 * MIN),
    seen: 7,
    refs: [stop('run-story', 20 * MIN)],
  },
  {
    key: 'cause:merge-dirty-checkout',
    kind: 'fault',
    text: 'Merging stops when the live checkout has uncommitted files.',
    by: 'supervisor',
    at: ago(3 * DAY),
    lastAt: ago(5 * HR),
    seen: 5,
    refs: [stop('run-feature', 5 * HR)],
  },
  {
    key: 'ui-types-drift',
    kind: 'fault',
    text: 'The UI build drops its types when the tools types drift.',
    by: 'manager',
    at: ago(2 * DAY),
    lastAt: ago(DAY + HR),
    seen: 3,
    refs: [stop('run-story', DAY + HR)],
  },
  {
    key: 'heavy-runs-timeout',
    kind: 'fault',
    text: 'Checks time out when two heavy runs share the machine.',
    by: 'manager',
    at: ago(2 * DAY),
    seen: 2,
    refs: [stop('run-feature', 2 * DAY)],
  },
  {
    key: 'dark-phone',
    kind: 'watch',
    text: 'Phone screens: check the dark theme too.',
    by: 'person',
    at: ago(4 * DAY),
  },
  {
    key: 'flaky-queue-e2e',
    kind: 'watch',
    text: 'The queue tab end-to-end test is flaky; rerun it once before stopping.',
    by: 'manager',
    at: ago(DAY),
    lastAt: ago(9 * HR),
    seen: 2,
    refs: [stop('run-story', 9 * HR)],
  },
]

/** What a manager adds while the person edits: the entry a stale save meets. */
export const FAKE_SCOPE_MEMORY_MEANWHILE: ScopeMemoryEntry = {
  key: 'android-emulator-image',
  kind: 'fault',
  text: 'The Android build needs the emulator image downloaded first.',
  by: 'manager',
  at: ago(MIN),
  refs: [stop('run-feature', MIN)],
}

/** The Overseer's memory: the person's own standing decisions. */
export const FAKE_OVERSEER_SCOPE_MEMORY_ENTRIES: readonly ScopeMemoryEntry[] = [
  {
    key: 'no-ai-attribution',
    kind: 'decision',
    text: 'No AI attribution in commits, pull requests or messages.',
    by: 'person',
    at: ago(10 * DAY),
  },
  {
    key: 'stagger-heavy-runs',
    kind: 'watch',
    text: 'At most two heavy runs at once.',
    by: 'person',
    at: ago(8 * DAY),
  },
]

/** A memory of `entries` as first read. */
export function fakeScopeMemoryOf(entries: readonly ScopeMemoryEntry[]): ScopeMemory {
  return { version: entries.length > 0 ? 1 : 0, entries: [...entries] }
}
