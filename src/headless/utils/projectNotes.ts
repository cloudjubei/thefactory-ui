// Pure form logic for the per-project notes & secrets store: validation, the
// create / patch bodies, and list ordering. No React, no I/O — and no helper
// here ever handles a stored secret value (it is only ever revealed on demand,
// straight from the API into the component that asked for it).

import {
  EMPTY_NOTE_FORM,
  NOTE_ACCESS_HELP,
  NOTE_ACCESS_LABELS,
  NOTE_AGENT_AUTHOR_LABEL,
  NOTE_KIND_LABELS,
  NOTE_LABEL_REQUIRED,
  NOTE_PURPOSE_HELP,
  NOTE_PURPOSE_OPTIONS,
  NOTE_SECRET_HIDDEN,
  NOTE_TEST_ACCOUNTS_HIDDEN,
  NOTE_VALUE_REQUIRED,
} from './projectNotesConstants'
import type {
  LinkedNoteState,
  NotePurposeChoice,
  NoteSummary,
  ProjectNoteChipView,
  ProjectNoteCreateBody,
  ProjectNoteFormErrors,
  ProjectNoteFormMode,
  ProjectNoteFormValues,
  ProjectNotePatchBody,
} from './projectNotesTypes'
import { readReplacesText, replacesTextProblem } from './decisionNotes'

/** A blank create-form, defaulting to the more careful access mode. */
export function emptyNoteForm(): ProjectNoteFormValues {
  return { ...EMPTY_NOTE_FORM }
}

/**
 * Seed an edit form from a summary. `value` stays empty: the list never holds a
 * stored value, and an empty value on submit means "keep what's stored".
 */
export function noteFormValues(
  note: NoteSummary,
  /** Stored text as a person edits it — `#3.2` instead of ids. */
  toTyped: (text: string) => string = (text) => text,
  /** A decision's `supersedes` as its Replaces field holds it, before `toTyped`. */
  replacesText: (supersedes: readonly string[]) => string = (supersedes) => supersedes.join(' '),
): ProjectNoteFormValues {
  return {
    label: note.label,
    kind: note.kind,
    value: '',
    description: toTyped(note.description ?? ''),
    access: note.access,
    purpose: note.purpose ?? 'none',
    replaces: note.supersedes?.length ? toTyped(replacesText(note.supersedes)) : '',
  }
}

/** Per-field validation. A value is required to create, optional to edit. */
export function noteFormErrors(
  values: ProjectNoteFormValues,
  mode: ProjectNoteFormMode,
): ProjectNoteFormErrors {
  const errors: ProjectNoteFormErrors = {}
  if (!values.label.trim()) errors.label = NOTE_LABEL_REQUIRED
  if (mode === 'create' && !values.value.trim()) errors.value = NOTE_VALUE_REQUIRED
  const replaces = values.purpose === 'decision' ? replacesTextProblem(values.replaces) : undefined
  if (replaces) errors.replaces = replaces
  return errors
}

/** Whether the form can be submitted in this mode. */
export function isNoteFormValid(values: ProjectNoteFormValues, mode: ProjectNoteFormMode): boolean {
  return Object.keys(noteFormErrors(values, mode)).length === 0
}

/**
 * A note's form values with what was typed (`#3.2`, `&qa-login`) turned into
 * ids, so the note keeps pointing at the same thing. A secret's value is left
 * exactly as entered — it is a credential, not text that refers to anything.
 */
export function canonicalNoteValues(
  values: ProjectNoteFormValues,
  canonicalize: (text: string, before?: string) => string,
  /** The note being edited: what its description already said stays as written. */
  note?: Pick<NoteSummary, 'description'>,
): ProjectNoteFormValues {
  return {
    ...values,
    value: values.kind === 'secret' ? values.value : canonicalize(values.value),
    description: canonicalize(values.description, note?.description ?? undefined),
    replaces: values.purpose === 'decision' ? canonicalize(values.replaces) : values.replaces,
  }
}

/** Why a saved form cannot be sent: a Replaces name that found no note. Pure. */
export function noteSaveProblem(values: ProjectNoteFormValues): string | undefined {
  if (values.purpose !== 'decision') return undefined
  const read = readReplacesText(values.replaces)
  return 'error' in read ? read.error : undefined
}

function replacedTargets(values: ProjectNoteFormValues): string[] {
  if (values.purpose !== 'decision') return []
  const read = readReplacesText(values.replaces)
  return 'error' in read ? [] : read.supersedes
}

/** POST body for a new note; a blank description is omitted rather than sent empty. */
export function noteCreateBody(values: ProjectNoteFormValues): ProjectNoteCreateBody {
  const body: ProjectNoteCreateBody = {
    label: values.label.trim(),
    kind: values.kind,
    value: values.value.trim(),
    access: values.access,
  }
  const description = values.description.trim()
  if (description) body.description = description
  if (values.purpose !== 'none') body.purpose = values.purpose
  const supersedes = replacedTargets(values)
  if (supersedes.length > 0) body.supersedes = supersedes
  return body
}

/**
 * PATCH body holding only what changed against the stored summary. An empty
 * value field is omitted (the stored value stays); an emptied description is
 * sent as `''` so the user can actually clear it. What a decision replaces is
 * sent once its field was edited (`replacesEdited`), and taken off a note that
 * stops being a decision.
 */
export function notePatchBody(
  values: ProjectNoteFormValues,
  note: NoteSummary,
  replacesEdited = false,
): ProjectNotePatchBody {
  const patch: ProjectNotePatchBody = {}
  const label = values.label.trim()
  if (label !== note.label) patch.label = label
  if (values.kind !== note.kind) patch.kind = values.kind
  if (values.access !== note.access) patch.access = values.access
  const description = values.description.trim()
  if (description !== (note.description ?? '')) patch.description = description
  const value = values.value.trim()
  if (value) patch.value = value
  if (values.purpose !== (note.purpose ?? 'none')) {
    patch.purpose = values.purpose === 'none' ? null : values.purpose
  }
  const stored = note.supersedes ?? []
  if (values.purpose !== 'decision' ? stored.length > 0 : replacesEdited) {
    const supersedes = replacedTargets(values)
    if (supersedes.join('\n') !== stored.join('\n')) patch.supersedes = supersedes
  }
  return patch
}

/** True when a patch would change nothing — the caller can skip the request. */
export function isEmptyNotePatch(patch: ProjectNotePatchBody): boolean {
  return Object.keys(patch).length === 0
}

/** Stable display order: secrets and notes interleaved, sorted by label. */
export function sortNotes<N extends NoteSummary>(notes: N[]): N[] {
  return [...notes].sort((a, b) => {
    const byLabel = a.label.toLowerCase().localeCompare(b.label.toLowerCase())
    return byLabel !== 0 ? byLabel : a.id.localeCompare(b.id)
  })
}

/** Whether a note's value is kept off the screen: a secret's, and an open note's that holds test logins. */
export function noteHidesValue(
  note: Pick<NoteSummary, 'kind'> & Partial<Pick<NoteSummary, 'purpose'>>,
): boolean {
  return note.kind === 'secret' || note.purpose === 'test-accounts'
}

/** Whether a per-note Reveal action applies: only a secret; test logins in an open note stay hidden. */
export function canRevealNote(note: NoteSummary): boolean {
  return note.kind === 'secret'
}

/** The open notes holding test logins — any agent can read them, so each is best made a secret. */
export function openTestAccountNotes<N extends Pick<NoteSummary, 'kind' | 'purpose'>>(
  notes: readonly N[],
): N[] {
  return notes.filter((n) => n.kind === 'note' && n.purpose === 'test-accounts')
}

/** A note's "Used for" chip: what the host uses it for; nothing for a note that is only read. */
export function notePurposeLabel(purpose: NoteSummary['purpose']): string | undefined {
  if (!purpose) return undefined
  return NOTE_PURPOSE_OPTIONS.find((o) => o.value === purpose)?.label
}

/** What the "Used for" choice does, in one line. */
export function notePurposeHelp(purpose: NotePurposeChoice): string {
  return NOTE_PURPOSE_HELP[purpose]
}

export function noteKindLabel(kind: NoteSummary['kind']): string {
  return NOTE_KIND_LABELS[kind]
}

export function noteAccessLabel(access: NoteSummary['access']): string {
  return NOTE_ACCESS_LABELS[access]
}

/** The row's authorship mark: set for a note an agent wrote, absent for the user's own. */
export function noteAuthorLabel(note: Pick<NoteSummary, 'author'>): string | undefined {
  return note.author === 'agent' ? NOTE_AGENT_AUTHOR_LABEL : undefined
}

export function noteAccessHelp(access: NoteSummary['access']): string {
  return NOTE_ACCESS_HELP[access]
}

/**
 * A note's chip and hover card. A note the project no longer has shows only its
 * label; a plain note's text is shown on hover, a secret's value never.
 */
export function projectNoteChipView(
  note: Pick<NoteSummary, 'label' | 'kind'> &
    Partial<Pick<NoteSummary, 'access' | 'description' | 'purpose'>>,
): ProjectNoteChipView {
  const hidden = noteHidesValue(note)
  return {
    label: note.label,
    kind: note.kind,
    kindLabel: NOTE_KIND_LABELS[note.kind],
    ...(note.description ? { description: note.description } : {}),
    ...(note.access
      ? { accessLabel: NOTE_ACCESS_LABELS[note.access], accessHelp: NOTE_ACCESS_HELP[note.access] }
      : {}),
    showsValue: !hidden && note.access !== undefined,
    ...(note.kind === 'secret'
      ? { hiddenValue: NOTE_SECRET_HIDDEN }
      : hidden
        ? { hiddenValue: NOTE_TEST_ACCOUNTS_HIDDEN }
        : {}),
  }
}

/** Whether the note a link named (`?note=`) is among `notes` — see {@link LinkedNoteState}. */
export function linkedNoteState(
  notes: readonly Pick<NoteSummary, 'id'>[],
  noteId: string | null | undefined,
  isLoaded: boolean,
): LinkedNoteState {
  if (!noteId) return 'none'
  if (!isLoaded) return 'loading'
  return notes.some((n) => n.id === noteId) ? 'found' : 'missing'
}
