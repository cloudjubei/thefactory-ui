import type {
  ScopeMemory,
  ScopeMemoryEdit,
  ScopeMemoryEntry,
  ScopeMemoryKind,
} from 'thefactory-tools/types'
import {
  FAKE_SCOPE_MEMORY_ENTRIES,
  FAKE_SCOPE_MEMORY_MEANWHILE,
  FAKE_SCOPE_MEMORY_NOW,
} from '../../src/fakeBackend/fixtures/scopeMemory'
import { FAKE_PROJECT_ID } from '../../src/fakeBackend/fixtures/projects'
import type { UseScopeMemory } from 'thefactory-ui/headless'
import { FixtureRefusal, type FixtureRoutes, type SceneStep } from './onFixtures'

export type ScopeMemoryCase =
  | 'normal'
  | 'folded'
  | 'empty'
  | 'near-cap'
  | 'full'
  | 'changed-meanwhile'
  | 'editing'
  | 'dark'
  | 'phone'

export const SCOPE_MEMORY_CASES: readonly { id: ScopeMemoryCase; label: string; note: string }[] = [
  {
    id: 'normal',
    label: 'Normal',
    note: 'Three decisions, four known faults, two things to watch: the person’s first in each, then the most recently reported. Each row reads who wrote it, how often it was seen and when, with Open stop when it came from one.',
  },
  {
    id: 'folded',
    label: 'Some sections folded',
    note: 'Known faults and To watch folded by their headings: each shows its count only.',
  },
  {
    id: 'empty',
    label: 'Empty',
    note: 'Nothing kept yet: the line says who adds here, and each section offers + Add.',
  },
  {
    id: 'near-cap',
    label: 'Near cap',
    note: '38 of 40: the amber line says the least recent entries not the person’s make room when full.',
  },
  {
    id: 'full',
    label: 'Full',
    note: '40 of 40: “Remove one to add.”, and every + Add is off.',
  },
  {
    id: 'changed-meanwhile',
    label: 'Changed meanwhile',
    note: 'The person saved an edit while a manager added a fault: the save was refused as stale, made again on the new memory and saved; the new fault is tinted and the note says nothing was lost.',
  },
  {
    id: 'editing',
    label: 'Editing',
    note: 'A decision edited in place: kind chips, the words, Save and Cancel, and the count of 240.',
  },
  {
    id: 'dark',
    label: 'Dark',
    note: 'The normal memory in the dark theme.',
  },
  {
    id: 'phone',
    label: 'Phone width',
    note: 'The normal memory at 390 px wide.',
  },
]

export const scopeMemoryCase = (value: string | null | undefined): ScopeMemoryCase =>
  SCOPE_MEMORY_CASES.find((c) => c.id === value)?.id ?? 'normal'

export const SCOPE_MEMORY_SCOPE = { kind: 'project', projectId: FAKE_PROJECT_ID } as const

export const SCOPE_MEMORY_SCENE_NOW = (): number => FAKE_SCOPE_MEMORY_NOW

const DAY = 86_400_000

const OLDER: readonly { kind: ScopeMemoryKind; text: string }[] = [
  { kind: 'fault', text: 'The docs build fails on a stale lockfile.' },
  { kind: 'fault', text: 'Playwright needs its browsers installed after an upgrade.' },
  { kind: 'watch', text: 'The release notes step skips merged pull requests without labels.' },
  { kind: 'fault', text: 'A cold cache makes the first typecheck run past its limit.' },
  { kind: 'fault', text: 'The mobile tests need the Metro cache cleared after a rename.' },
  { kind: 'watch', text: 'The run slots fill when two group runs start together.' },
]

/** `count` entries: the design’s nine, then older ones by managers and the supervisor. */
export function scopeMemoryEntries(count: number): ScopeMemoryEntry[] {
  const older = Array.from(
    { length: Math.max(0, count - FAKE_SCOPE_MEMORY_ENTRIES.length) },
    (_, i) => {
      const base = OLDER[i % OLDER.length]!
      return {
        key: `older-${i + 1}`,
        kind: base.kind,
        text: base.text,
        by: i % 2 === 0 ? ('supervisor' as const) : ('manager' as const),
        at: FAKE_SCOPE_MEMORY_NOW - (10 + i) * DAY,
      }
    },
  )
  return [...FAKE_SCOPE_MEMORY_ENTRIES.slice(0, count), ...older]
}

const ENTRY_COUNT: Readonly<Record<ScopeMemoryCase, number>> = {
  normal: 9,
  folded: 9,
  empty: 0,
  'near-cap': 38,
  full: 40,
  'changed-meanwhile': 9,
  editing: 9,
  dark: 9,
  phone: 9,
}

/** The edit each state makes: the first decision’s words changed. */
const EDITED = 'Group runs merge into main, never dev; tools follow the same rule.'

export const SCOPE_MEMORY_STEPS: Readonly<Record<ScopeMemoryCase, readonly SceneStep[]>> = {
  normal: [],
  folded: [{ press: 'Known faults' }, { press: 'To watch' }],
  empty: [],
  'near-cap': [],
  full: [],
  'changed-meanwhile': [{ press: 'Edit' }, { fill: 'Entry', value: EDITED }, { press: 'Save' }],
  editing: [{ press: 'Edit' }, { fill: 'Entry', value: EDITED }],
  dark: [],
  phone: [],
}

/**
 * The state's presses made straight on the memory, for a view the page cannot
 * press in (the phone's sheet draws outside the page's own tree).
 */
export function actScopeMemory(memory: UseScopeMemory, which: ScopeMemoryCase): void {
  const first = memory.view?.sections[0]?.rows[0]?.key
  if (which === 'folded') {
    memory.toggleSection('fault')
    memory.toggleSection('watch')
  }
  if ((which === 'editing' || which === 'changed-meanwhile') && first) {
    memory.startEdit(first)
    memory.setDraftText(EDITED)
    if (which === 'changed-meanwhile') memory.save()
  }
}

const CONFLICT =
  'The scope memory changed since it was read: make the edit again on the memory as it is now.'

/** The memory as a save keeps it: each sent entry by its key, a new one the person’s. */
function saved(before: ScopeMemory, edit: ScopeMemoryEdit): ScopeMemory {
  const held = new Map(before.entries.map((e) => [e.key, e]))
  return {
    version: before.version + 1,
    updatedAt: FAKE_SCOPE_MEMORY_NOW,
    entries: edit.entries.map((sent, i) => {
      const was = sent.key ? held.get(sent.key) : undefined
      if (!was) {
        return {
          key: sent.key ?? `person-${before.version}-${i}`,
          kind: sent.kind,
          text: sent.text,
          by: 'person' as const,
          at: FAKE_SCOPE_MEMORY_NOW,
        }
      }
      const same = was.kind === sent.kind && was.text === sent.text
      return { ...was, kind: sent.kind, text: sent.text, by: same ? was.by : ('person' as const) }
    }),
  }
}

/**
 * The scope memory routes for one state, answering in the page: the read, and
 * saves kept for the state's life. Changed meanwhile: a manager adds a fault
 * before the first save, which is refused as stale with the memory as it is.
 */
export function scopeMemoryRoutes(which: ScopeMemoryCase): FixtureRoutes {
  let memory: ScopeMemory = { version: 1, entries: scopeMemoryEntries(ENTRY_COUNT[which]) }
  let meanwhile = which === 'changed-meanwhile'
  const path = `/api/v1/projects/{projectId}/scope-memory`
  return {
    [path]: () => memory,
    [`PUT ${path}`]: (_params, _query, body) => {
      const edit = body as ScopeMemoryEdit
      if (meanwhile) {
        meanwhile = false
        memory = {
          version: memory.version + 1,
          entries: [...memory.entries, FAKE_SCOPE_MEMORY_MEANWHILE],
        }
      }
      if (edit.version !== memory.version) {
        throw new FixtureRefusal(409, { error: CONFLICT, memory })
      }
      memory = saved(memory, edit)
      return memory
    },
  }
}
