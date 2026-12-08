// Form-side shapes for the per-project notes & secrets store. The wire shapes
// (`ProjectNoteSummary`, `ProjectNoteKind`, `ProjectNoteAccess`,
// `ProjectNotePurpose`) come from the generated backend client; these describe
// what the settings form holds and what it sends.

import type {
  ProjectNoteAccess,
  ProjectNoteKind,
  ProjectNotePurpose,
  ProjectNoteSummary,
} from '../api'

/** The "Used for" picker's choices: what the host uses a note for, or nothing. */
export type NotePurposeChoice = ProjectNotePurpose | 'none'

/**
 * A note as listed, whoever holds it — a project or a group. Everything the
 * notes UI reads; the owner is the screen's, not the note's.
 */
export type NoteSummary = Omit<ProjectNoteSummary, 'projectId'> & {
  /** What the host uses the note for; absent for a note that is only read. */
  purpose?: ProjectNotePurpose
}

/** Whose notes a notes screen manages. An undefined id idles the screen. */
export type NotesOwner =
  | { kind: 'project'; projectId: string | undefined }
  | { kind: 'group'; groupId: string | undefined }

/** Whether the form is minting a new note or editing an existing one. */
export type ProjectNoteFormMode = 'create' | 'edit'

/**
 * Editable form state. `value` is always empty when an edit form opens — a
 * stored secret is never read back to pre-fill a field; leaving it empty on
 * submit keeps the stored value untouched.
 */
export type ProjectNoteFormValues = {
  label: string
  kind: ProjectNoteKind
  value: string
  description: string
  access: ProjectNoteAccess
  purpose: NotePurposeChoice
  /** A decision's Replaces field: `&` notes and `@` files, as typed. */
  replaces: string
}

/** Per-field validation messages; absent keys are valid. */
export type ProjectNoteFormErrors = {
  label?: string
  value?: string
  replaces?: string
}

/** POST body for a new note. */
export type ProjectNoteCreateBody = {
  label: string
  kind: ProjectNoteKind
  value: string
  description?: string
  access: ProjectNoteAccess
  purpose?: ProjectNotePurpose
  /** For a decision: the note ids and file paths it replaces. */
  supersedes?: string[]
}

/** PATCH body carrying only the fields the user actually changed. */
export type ProjectNotePatchBody = {
  label?: string
  kind?: ProjectNoteKind
  value?: string
  description?: string
  access?: ProjectNoteAccess
  /** `null` takes the purpose off. */
  purpose?: ProjectNotePurpose | null
  /** What a decision replaces; empty takes it all off. */
  supersedes?: string[]
}

/** A patch as the generated client types it, which has no `null` for taking a purpose off yet. */
export type NotePatchWire = Omit<ProjectNotePatchBody, 'purpose'> & { purpose?: ProjectNotePurpose }

/** What a note's chip and its hover card show. */
export type ProjectNoteChipView = {
  label: string
  kind: ProjectNoteKind
  kindLabel: string
  description?: string
  accessLabel?: string
  accessHelp?: string
  /** A plain note's text may be shown; a secret's value never is. */
  showsValue: boolean
  /** Said in place of the value when it is never shown. */
  hiddenValue?: string
}

/**
 * What a notes screen makes of the note a link named: `none` when it named none, `loading` until
 * the notes arrive, then `found` (shown selected) or `missing`.
 */
export type LinkedNoteState = 'none' | 'loading' | 'found' | 'missing'
