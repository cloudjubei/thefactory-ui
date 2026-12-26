import type {
  ScopeMemory,
  ScopeMemoryEntry,
  ScopeMemoryKind,
  WorkQueueScope,
  WorkScope,
} from 'thefactory-tools/types'

/** What saving the person's edit came to: saved, or refused as made on an older version, with the memory as it is now. */
export type ScopeMemorySaveAnswer =
  | { kind: 'saved'; memory: ScopeMemory }
  | { kind: 'conflict'; memory: ScopeMemory }

/** One thing the person did to a scope's memory, an add under the key the save gives it; made again on a newer read when the first save is refused as stale. */
export type ScopeMemoryChange =
  | { kind: 'add'; key: string; entry: { kind: ScopeMemoryKind; text: string } }
  | { kind: 'edit'; key: string; entry: { kind: ScopeMemoryKind; text: string } }
  | { kind: 'remove'; key: string }
  | { kind: 'restore'; entry: ScopeMemoryEntry; index: number }

/** The entry the person is writing: a new one of a kind, or an entry by its key. */
export interface ScopeMemoryDraft {
  key?: string
  kind: ScopeMemoryKind
  text: string
}

/** The editor open on a row or at the end of a section. */
export interface ScopeMemoryDraftView {
  kind: ScopeMemoryKind
  text: string
  /** "n / 240". */
  counter: string
  /** "Add" for a new entry, "Save" for an edit. */
  saveLabel: string
}

/** One entry as its row reads. */
export interface ScopeMemoryRowView {
  key: string
  kind: ScopeMemoryKind
  text: string
  /** "You · Seen 4× · 2 hours ago". */
  meta: string
  /** The run its newest stop ref names, in the scope it ran in; absent without one. */
  stop?: { runId: string; scope: WorkScope }
  /** Arrived while the person was editing. */
  fresh: boolean
  /** The editor stands in its place. */
  editing: boolean
}

/** One kind's section: its heading, count and rows, folded or open. */
export interface ScopeMemorySectionView {
  kind: ScopeMemoryKind
  title: string
  count: number
  open: boolean
  rows: ScopeMemoryRowView[]
  /** The editor for a new entry of this kind stands at its end. */
  adding: boolean
}

/** How near the cap a memory is. */
export type ScopeMemoryCapState = 'room' | 'near' | 'full'

/** A scope's memory as the drawer's Memory tab draws it. */
export interface ScopeMemoryView {
  count: number
  sections: ScopeMemorySectionView[]
  cap: ScopeMemoryCapState
  /** The near-cap or full line; absent with room. */
  capLine?: string
  /** Nothing kept and nothing being added. */
  empty: boolean
  draft?: ScopeMemoryDraftView
  /** An entry was just removed and can be put back. */
  removed: boolean
  /** Why a save was made again on a newer read. */
  note?: string
}

/** What the view is drawn from besides the memory. */
export interface ScopeMemoryViewInput {
  now: number
  scope: WorkQueueScope
  folded: ReadonlySet<ScopeMemoryKind>
  draft?: ScopeMemoryDraft
  fresh: ReadonlySet<string>
  removed: boolean
  note?: string
}

/** A scope's memory in the drawer: read, edited at once and saved behind it. */
export interface UseScopeMemory {
  /** Absent until read, and without a scope. */
  view: ScopeMemoryView | undefined
  error?: string
  toggleSection: (kind: ScopeMemoryKind) => void
  startAdd: (kind: ScopeMemoryKind) => void
  startEdit: (key: string) => void
  setDraftText: (text: string) => void
  setDraftKind: (kind: ScopeMemoryKind) => void
  cancel: () => void
  save: () => void
  remove: (key: string) => void
  undo: () => void
}
