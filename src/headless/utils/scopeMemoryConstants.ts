import { SCOPE_MEMORY_MAX_ENTRIES, SCOPE_MEMORY_TEXT_MAX_CHARS } from 'thefactory-tools/constants'
import type { ScopeMemoryAuthor, ScopeMemoryKind } from 'thefactory-tools/types'

/** From this many entries the tab says it is nearly full. */
export const SCOPE_MEMORY_NEAR_CAP = SCOPE_MEMORY_MAX_ENTRIES - 4

/** How many times a save refused as stale is made again on the newer read before it gives up. */
export const SCOPE_MEMORY_SAVE_TRIES = 3

/** The key a new entry is shown under until the save answers with its own. */
export const SCOPE_MEMORY_NEW_KEY_PREFIX = 'new:'

/** A stop ref: `run/<runId>/stop/<parkedAt>`. */
export const SCOPE_MEMORY_STOP_REF = /^run\/([^/]+)\/stop\/[^/]+$/

export const SCOPE_MEMORY_SECTION_TITLES: Readonly<Record<ScopeMemoryKind, string>> = {
  decision: 'Decisions',
  fault: 'Known faults',
  watch: 'To watch',
}

/** Each kind's soft tone: decisions the accent, known faults neutral (red stays for stops), things to watch amber. */
export const SCOPE_MEMORY_KIND_TONES: Readonly<
  Record<ScopeMemoryKind, 'accent' | 'empty' | 'review'>
> = {
  decision: 'accent',
  fault: 'empty',
  watch: 'review',
}

export const SCOPE_MEMORY_KIND_CHIPS: Readonly<Record<ScopeMemoryKind, string>> = {
  decision: 'Decision',
  fault: 'Fault',
  watch: 'Watch',
}

export const SCOPE_MEMORY_AUTHOR_LABELS: Readonly<Record<ScopeMemoryAuthor, string>> = {
  person: 'You',
  manager: 'Manager',
  supervisor: 'Supervisor',
}

const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

export const SCOPE_MEMORY_TIME = { minute: MINUTE, hour: HOUR, day: DAY } as const

export const SCOPE_MEMORY_COPY = {
  tab: 'Memory',
  intro: 'What runs here keep in mind. Yours always stay.',
  empty:
    'Nothing kept yet. Managers and the supervisor add what they learn here; add your own decisions.',
  nearCap: (count: number): string =>
    `Nearly full: ${count} of ${SCOPE_MEMORY_MAX_ENTRIES}. When full, the least recent entries not yours make room.`,
  full: (count: number): string =>
    `Full: ${count} of ${SCOPE_MEMORY_MAX_ENTRIES}. Remove one to add.`,
  add: '+ Add',
  addLabel: (title: string): string => `Add to ${title}`,
  edit: 'Edit',
  remove: 'Remove',
  removed: 'Removed.',
  undo: 'Undo',
  openStop: 'Open stop',
  kind: 'Kind',
  entry: 'Entry',
  placeholder: 'One line, plain words',
  save: 'Save',
  addSave: 'Add',
  cancel: 'Cancel',
  counter: (length: number): string => `${length} / ${SCOPE_MEMORY_TEXT_MAX_CHARS}`,
  seen: (times: number): string => `Seen ${times}×`,
  justNow: 'just now',
  minutesAgo: (n: number): string => `${n} min ago`,
  hoursAgo: (n: number): string => (n === 1 ? '1 hour ago' : `${n} hours ago`),
  yesterday: 'yesterday',
  daysAgo: (n: number): string => `${n} days ago`,
  changedMeanwhile: (by: ScopeMemoryAuthor | undefined): string =>
    by === 'manager'
      ? 'A manager added an entry while you were editing. Your change is saved on top; nothing was lost.'
      : by === 'supervisor'
        ? 'The supervisor added an entry while you were editing. Your change is saved on top; nothing was lost.'
        : 'The memory changed while you were editing. Your change is saved on top; nothing was lost.',
  loadFailed: 'The memory could not be read.',
  saveFailed: 'The change could not be saved.',
} as const
