import { SCOPE_MEMORY_KINDS, SCOPE_MEMORY_MAX_ENTRIES } from 'thefactory-tools/constants'
import { scopeMemoryReplace } from 'thefactory-tools/utils'
import type {
  ScopeMemory,
  ScopeMemoryAuthor,
  ScopeMemoryEdit,
  ScopeMemoryEditEntry,
  ScopeMemoryEntry,
  WorkQueueScope,
  WorkScope,
} from 'thefactory-tools/types'

import {
  SCOPE_MEMORY_AUTHOR_LABELS,
  SCOPE_MEMORY_COPY,
  SCOPE_MEMORY_NEAR_CAP,
  SCOPE_MEMORY_SECTION_TITLES,
  SCOPE_MEMORY_STOP_REF,
  SCOPE_MEMORY_TIME,
} from './scopeMemoryConstants'
import type {
  ScopeMemoryCapState,
  ScopeMemoryChange,
  ScopeMemoryRowView,
  ScopeMemoryView,
  ScopeMemoryViewInput,
} from './scopeMemoryTypes'

const { minute: MIN, hour: HR, day: DAY } = SCOPE_MEMORY_TIME

/** How long ago `then` was, as a memory row reads it. Pure. */
export function scopeMemoryWhen(now: number, then: number): string {
  const ago = now - then
  if (ago < MIN) return SCOPE_MEMORY_COPY.justNow
  if (ago < HR) return SCOPE_MEMORY_COPY.minutesAgo(Math.round(ago / MIN))
  if (ago < DAY) return SCOPE_MEMORY_COPY.hoursAgo(Math.round(ago / HR))
  if (ago < 2 * DAY) return SCOPE_MEMORY_COPY.yesterday
  return SCOPE_MEMORY_COPY.daysAgo(Math.round(ago / DAY))
}

/**
 * The run an entry's newest stop ref names, in the project or group whose
 * memory it is: a stop is remembered in its run's own scope. None in the
 * Overseer's memory, and none without a stop ref. Pure.
 */
export function scopeMemoryStopOf(
  scope: WorkQueueScope,
  refs: readonly string[] | undefined,
): { runId: string; scope: WorkScope } | undefined {
  if (scope.kind === 'overseer' || !refs) return undefined
  for (let i = refs.length - 1; i >= 0; i -= 1) {
    const runId = SCOPE_MEMORY_STOP_REF.exec(refs[i] ?? '')?.[1]
    if (runId) return { runId, scope }
  }
  return undefined
}

function changedEntries(
  entries: readonly ScopeMemoryEditEntry[],
  change: ScopeMemoryChange,
): ScopeMemoryEditEntry[] {
  switch (change.kind) {
    case 'add':
      return [...entries, { ...change.entry, key: change.key }]
    case 'edit':
      return entries.some((e) => e.key === change.key)
        ? entries.map((e) => (e.key === change.key ? { ...e, ...change.entry } : e))
        : [...entries, { ...change.entry, key: change.key }]
    case 'remove':
      return entries.filter((e) => e.key !== change.key)
    case 'restore':
      return entries.some((e) => e.key === change.entry.key)
        ? [...entries]
        : [
            ...entries.slice(0, change.index),
            editEntryOf(change.entry),
            ...entries.slice(change.index),
          ]
  }
}

function editEntryOf(entry: ScopeMemoryEntry): ScopeMemoryEditEntry {
  return {
    kind: entry.kind,
    text: entry.text,
    key: entry.key,
    ...(entry.refs ? { refs: entry.refs } : {}),
  }
}

/**
 * The whole memory as the person's edit sends it, their changes made on it in
 * order: a new entry at the end, an edit in place (or at the end when its entry
 * went meanwhile), a removal, or a removed entry put back where it was. Absent
 * when they come to nothing. Made again on a newer read when a save is refused
 * as stale. Pure.
 */
export function scopeMemoryEditOf(
  memory: ScopeMemory,
  changes: readonly ScopeMemoryChange[],
): ScopeMemoryEdit | undefined {
  const held = memory.entries.map(editEntryOf)
  const entries = changes.reduce(changedEntries, held)
  return JSON.stringify(entries) === JSON.stringify(held)
    ? undefined
    : { version: memory.version, entries }
}

/**
 * The memory as saving these changes together will keep it, by the save's own
 * rule: who wrote each entry, how often it was seen and when; an add the save
 * counts on a held entry; an entry put back after its removal was saved, which
 * is the person's from then on. Pure.
 */
export function scopeMemoryChanged(
  memory: ScopeMemory,
  changes: readonly ScopeMemoryChange[],
  now: number,
): ScopeMemory {
  const edit = scopeMemoryEditOf(memory, changes)
  const saved = edit && scopeMemoryReplace(memory, edit, now, 'person')
  return saved?.kind === 'saved' ? saved.memory : memory
}

/** The entries a newer read holds that the older did not, and who wrote the newest of them. Pure. */
export function scopeMemoryArrived(
  before: ScopeMemory,
  after: ScopeMemory,
): { keys: string[]; by?: ScopeMemoryAuthor } {
  const held = new Set(before.entries.map((e) => e.key))
  const added = after.entries.filter((e) => !held.has(e.key))
  const newest = [...added].sort((a, b) => lastReported(b) - lastReported(a))[0]
  return { keys: added.map((e) => e.key), ...(newest ? { by: newest.by } : {}) }
}

function lastReported(entry: ScopeMemoryEntry): number {
  return entry.lastAt ?? entry.at
}

function byBrief(a: ScopeMemoryEntry, b: ScopeMemoryEntry): number {
  const mine = Number(b.by === 'person') - Number(a.by === 'person')
  return mine !== 0 ? mine : lastReported(b) - lastReported(a)
}

function capOf(count: number): ScopeMemoryCapState {
  if (count >= SCOPE_MEMORY_MAX_ENTRIES) return 'full'
  return count >= SCOPE_MEMORY_NEAR_CAP ? 'near' : 'room'
}

/**
 * A scope's memory as the Memory tab draws it: decisions, known faults and
 * things to watch in that order, each the person's first then the most
 * recently reported, as the manager's brief reads them. A folded section shows
 * its count and opens while the person writes in it. Pure.
 */
export function scopeMemoryView(memory: ScopeMemory, input: ScopeMemoryViewInput): ScopeMemoryView {
  const { now, scope, folded, draft, fresh } = input
  const row = (e: ScopeMemoryEntry): ScopeMemoryRowView => {
    const seen = e.seen ?? 1
    const stop = scopeMemoryStopOf(scope, e.refs)
    return {
      key: e.key,
      kind: e.kind,
      text: e.text,
      meta: [
        SCOPE_MEMORY_AUTHOR_LABELS[e.by],
        ...(seen > 1 ? [SCOPE_MEMORY_COPY.seen(seen)] : []),
        scopeMemoryWhen(now, lastReported(e)),
      ].join(' · '),
      ...(stop ? { stop } : {}),
      fresh: fresh.has(e.key),
      editing: draft?.key === e.key,
    }
  }
  const sections = SCOPE_MEMORY_KINDS.map((kind) => {
    const rows = memory.entries
      .filter((e) => e.kind === kind)
      .sort(byBrief)
      .map(row)
    const adding = draft !== undefined && draft.key === undefined && draft.kind === kind
    const writing = adding || rows.some((r) => r.editing)
    return {
      kind,
      title: SCOPE_MEMORY_SECTION_TITLES[kind],
      count: rows.length,
      open: writing || !folded.has(kind),
      rows,
      adding,
    }
  })
  const count = memory.entries.length
  const cap = capOf(count)
  return {
    count,
    sections,
    cap,
    ...(cap === 'near' ? { capLine: SCOPE_MEMORY_COPY.nearCap(count) } : {}),
    ...(cap === 'full' ? { capLine: SCOPE_MEMORY_COPY.full(count) } : {}),
    empty: count === 0 && draft === undefined,
    ...(draft
      ? {
          draft: {
            kind: draft.kind,
            text: draft.text,
            counter: SCOPE_MEMORY_COPY.counter(draft.text.length),
            saveLabel: draft.key === undefined ? SCOPE_MEMORY_COPY.addSave : SCOPE_MEMORY_COPY.save,
          },
        }
      : {}),
    removed: input.removed,
    ...(input.note ? { note: input.note } : {}),
  }
}
