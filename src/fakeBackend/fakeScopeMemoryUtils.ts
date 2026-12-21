import type {
  ScopeMemory,
  ScopeMemoryEdit,
  ScopeMemoryEditEntry,
  ScopeMemoryEntry,
  ScopeMemoryKind,
} from 'thefactory-tools/types'

import {
  FAKE_SCOPE_MEMORY_BOUNDS,
  FAKE_SCOPE_MEMORY_KINDS,
  FAKE_SCOPE_MEMORY_REFUSED,
} from './fakeWorkQueueConstants'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function entryOf(value: unknown, i: number): { entry: ScopeMemoryEditEntry } | { error: string } {
  if (!isRecord(value)) return { error: FAKE_SCOPE_MEMORY_REFUSED.notEntry(i) }
  if (typeof value.kind !== 'string' || !FAKE_SCOPE_MEMORY_KINDS.includes(value.kind)) {
    return { error: FAKE_SCOPE_MEMORY_REFUSED.kind(i) }
  }
  const text = typeof value.text === 'string' ? value.text.trim() : ''
  if (!text) return { error: FAKE_SCOPE_MEMORY_REFUSED.noText(i) }
  if (text.length > FAKE_SCOPE_MEMORY_BOUNDS.text) {
    return { error: FAKE_SCOPE_MEMORY_REFUSED.tooLong(i, FAKE_SCOPE_MEMORY_BOUNDS.text) }
  }
  const refs = Array.isArray(value.refs) ? value.refs.filter((r) => typeof r === 'string') : []
  return {
    entry: {
      kind: value.kind as ScopeMemoryKind,
      text,
      ...(typeof value.key === 'string' && value.key.trim() ? { key: value.key } : {}),
      ...(refs.length > 0 ? { refs } : {}),
    },
  }
}

/** The person's edit as sent, or what the backend says is wrong with it, word for word. Pure. */
export function fakeScopeMemoryEditOf(
  value: unknown,
): { edit: ScopeMemoryEdit } | { error: string } {
  if (!isRecord(value)) return { error: FAKE_SCOPE_MEMORY_REFUSED.notEdit }
  if (typeof value.version !== 'number' || !Number.isInteger(value.version) || value.version < 0) {
    return { error: FAKE_SCOPE_MEMORY_REFUSED.noVersion }
  }
  if (!Array.isArray(value.entries)) return { error: FAKE_SCOPE_MEMORY_REFUSED.noEntries }
  const entries: ScopeMemoryEditEntry[] = []
  for (const [i, raw] of value.entries.entries()) {
    const read = entryOf(raw, i)
    if ('error' in read) return read
    entries.push(read.entry)
  }
  if (entries.length > FAKE_SCOPE_MEMORY_BOUNDS.entries) {
    return { error: FAKE_SCOPE_MEMORY_REFUSED.tooMany(FAKE_SCOPE_MEMORY_BOUNDS.entries) }
  }
  return { edit: { version: value.version, entries } }
}

function keyOf(entry: ScopeMemoryEditEntry): string {
  if (entry.key) return entry.key
  const words = entry.text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
  return `${entry.kind}:${words.slice(0, 60)}`
}

/**
 * The memory holding exactly the edit's entries in its order, as the backend
 * saves it: one it held by key keeps its history and author unless its kind or
 * words changed, which makes it the person's; a new one is the person's. Pure.
 */
export function fakeScopeMemoryReplaced(
  current: ScopeMemory,
  edit: ScopeMemoryEdit,
  now: number,
): ScopeMemory {
  const held = new Map(current.entries.map((e) => [e.key, e]))
  const entries: ScopeMemoryEntry[] = []
  for (const sent of edit.entries) {
    const key = keyOf(sent)
    if (entries.some((e) => e.key === key)) continue
    const before = held.get(key)
    const refs = sent.refs ?? before?.refs
    if (!before) {
      entries.push({
        key,
        kind: sent.kind,
        text: sent.text,
        by: 'person',
        at: now,
        ...(refs ? { refs } : {}),
      })
      continue
    }
    const same = before.kind === sent.kind && before.text === sent.text
    entries.push({
      ...before,
      kind: sent.kind,
      text: sent.text,
      by: same ? before.by : 'person',
      ...(refs ? { refs } : {}),
    })
  }
  return { version: current.version + 1, updatedAt: now, entries }
}
