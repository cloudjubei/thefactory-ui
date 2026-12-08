import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { ResourceLink } from 'thefactory-tools/types'
import {
  rankMentionMatches,
  useFiles,
  useGroupNotes,
  useProjectNotes,
  useProjectNoteReveal,
  useProjectNoteTexts,
} from '../../../headless'
import { useProjectReferenceRenderer } from '../../hooks/useReferenceRenderer'
import RichText from '../files/RichText'
import type { NoteSummary, NotesOwner } from '../../../headless/utils/projectNotesTypes'
import {
  canRevealNote,
  linkedNoteState,
  noteAccessLabel,
  noteAuthorLabel,
  noteHidesValue,
  noteKindLabel,
  notePurposeLabel,
} from '../../../headless/utils/projectNotes'
import {
  NOTE_ACCESS_NOTE,
  NOTE_LINK_MISSING,
  NOTE_TEST_ACCOUNTS_HIDDEN,
  NOTE_VALUE_MASK,
  NOTES_SCREEN_COPY,
} from '../../../headless/utils/projectNotesConstants'
import { Alert, Button, ConfirmDialog, Modal } from '../..'
import { CHIP_PILL_NEUTRAL } from '../chips/pillStyles'
import { IconDelete, IconEdit, IconEye, IconEyeOff, IconPlus } from '../../icons'
import ProjectNotesForm from './ProjectNotesForm'
import FoldLine from '../FoldLine'
import {
  decisionHolding,
  noteListRows,
  supersedesAsText,
} from '../../../headless/utils/decisionNotes'
import { DECISION_NOTE_COPY } from '../../../headless/utils/decisionNotesConstants'
import type { DecisionReplaced, ListedNote } from '../../../headless/utils/decisionNotesTypes'

export type NotesSettingsProps = {
  /** Whose notes are managed — a project's or a group's. An undefined id renders an idle empty state. */
  owner: NotesOwner
  /** Opens what a note points at — a story, feature, note or file. */
  onOpenReference?: (link: ResourceLink) => void
  /** The note a link opened the screen on (`?note=`): shown selected and scrolled to. */
  selectedNoteId?: string
}

type ModalRoute =
  | { kind: 'create' }
  | { kind: 'edit'; note: NoteSummary }
  | { kind: 'delete'; note: NoteSummary }

function formatUpdated(iso: string): string {
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? iso : date.toLocaleString()
}

/** One note or file a decision replaces, as its fold lists it: struck through, with what it said. */
function ReplacedItem({
  replaced,
  text,
  selected,
  rowRef,
}: {
  replaced: DecisionReplaced
  text?: ReactNode
  selected: boolean
  rowRef?: (el: HTMLDivElement | null) => void
}) {
  return (
    <div
      ref={rowRef}
      aria-current={selected ? 'true' : undefined}
      className={`flex flex-col gap-0.5 rounded-md px-3 py-1.5 ${
        selected ? 'bg-(--surface-muted) shadow-[inset_3px_0_0_var(--accent-primary)]' : ''
      }`}
    >
      <span className="text-[12.5px] font-medium text-(--text-secondary) line-through">
        {replaced.kind === 'note' ? (
          replaced.note.label
        ) : (
          <span className="font-mono">{replaced.path}</span>
        )}
      </span>
      {text ? <span className="text-xs text-(--text-muted) wrap-break-word">{text}</span> : null}
    </div>
  )
}

/**
 * A project's or a group's store of standing context an agent can reach for —
 * logins for an app under test, API keys, conventions. A stored value is never rendered in
 * the list; Reveal fetches one on demand and masks it again shortly after.
 */
export default function NotesSettings({
  owner,
  onOpenReference,
  selectedNoteId,
}: NotesSettingsProps) {
  const projectId = owner.kind === 'project' ? owner.projectId : undefined
  const groupId = owner.kind === 'group' ? owner.groupId : undefined
  // Both stores are always called (an undefined id idles one), so the hook order
  // never depends on whose notes these are.
  const projectStore = useProjectNotes(projectId)
  const groupStore = useGroupNotes(groupId)
  const { isLoaded, loadError, notes, createNote, updateNote, deleteNote, revealNote } =
    owner.kind === 'project' ? projectStore : groupStore
  const ownerId = projectId ?? groupId
  const copy = NOTES_SCREEN_COPY[owner.kind]
  const { revealedNoteId, revealedValue, revealingNoteId, revealError, reveal, hide } =
    useProjectNoteReveal(revealNote)
  const [modal, setModal] = useState<ModalRoute | null>(null)
  const noteTexts = useProjectNoteTexts(notes, revealNote)
  const { references, renderReference } = useProjectReferenceRenderer({
    projectId,
    ...(groupId ? { groupId } : {}),
    ...(onOpenReference ? { onOpen: onOpenReference } : {}),
  })
  const { paths } = useFiles()
  const onSearchFiles = useCallback((token: string) => rankMentionMatches(paths, token, 8), [paths])
  const mentions = {
    onSearchFiles,
    onSearchReferences: references.searchWork,
    onSearchHandles: references.searchHandles,
  }
  const rows = useMemo(() => noteListRows<ListedNote>(notes), [notes])
  const holding = decisionHolding(rows, selectedNoteId)
  const noteIds = useMemo(() => new Set(notes.map((n) => n.id)), [notes])
  const replacesText = useCallback(
    (supersedes: readonly string[]) =>
      supersedesAsText(
        supersedes,
        groupId ? { kind: 'group', groupId } : { kind: 'project' },
        noteIds,
      ),
    [groupId, noteIds],
  )
  const rowRef = (id: string) => (el: HTMLDivElement | null) => {
    if (el) rowRefs.current.set(id, el)
    else rowRefs.current.delete(id)
  }
  const noteText = (id: string) =>
    noteTexts.has(id) ? (
      <RichText text={noteTexts.get(id) ?? ''} renderReference={renderReference} typedReferences />
    ) : undefined
  const linked = linkedNoteState(notes, selectedNoteId, isLoaded)
  const rowRefs = useRef(new Map<string, HTMLDivElement>())
  useEffect(() => {
    if (linked !== 'found' || !selectedNoteId) return
    rowRefs.current.get(selectedNoteId)?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  }, [linked, selectedNoteId])

  return (
    <div className="max-w-4xl">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-xl font-semibold">{copy.title}</h2>
        <Button
          onClick={() => setModal({ kind: 'create' })}
          title="Add note"
          aria-label="Add note"
          disabled={!ownerId}
        >
          <IconPlus className="h-5 w-5" />
        </Button>
      </div>

      {copy.intro ? <p className="mb-3 text-sm text-(--text-secondary)">{copy.intro}</p> : null}
      {loadError && <Alert>{loadError.message}</Alert>}
      {revealError && <Alert>{revealError}</Alert>}
      {linked === 'missing' && <Alert variant="info">{NOTE_LINK_MISSING}</Alert>}

      <div className="border rounded-md divide-y border-(--border-subtle) divide-(--border-subtle)">
        {!ownerId ? (
          <div className="p-4 text-sm text-(--text-secondary)">{copy.idle}</div>
        ) : !isLoaded ? (
          <div className="p-4 text-sm text-(--text-secondary)">Loading…</div>
        ) : notes.length === 0 ? (
          <div className="p-4 text-sm text-(--text-secondary)">
            Nothing stored yet. Click the + button to add {copy.addWhat}.
          </div>
        ) : (
          rows.map(({ note, replaces }) => {
            const isRevealed = revealedNoteId === note.id
            return (
              <div
                key={note.id}
                ref={rowRef(note.id)}
                aria-current={note.id === selectedNoteId ? 'true' : undefined}
                className={`p-3 flex flex-row items-start gap-2 justify-between ${
                  note.id === selectedNoteId
                    ? 'bg-(--surface-muted) shadow-[inset_3px_0_0_var(--accent-primary)]'
                    : ''
                }`}
              >
                <div className="min-w-0 flex-1 flex flex-col gap-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-medium truncate">{note.label}</span>
                    <span className={CHIP_PILL_NEUTRAL}>{noteKindLabel(note.kind)}</span>
                    <span className={CHIP_PILL_NEUTRAL}>{noteAccessLabel(note.access)}</span>
                    {noteAuthorLabel(note) && (
                      <span className={CHIP_PILL_NEUTRAL}>{noteAuthorLabel(note)}</span>
                    )}
                    {notePurposeLabel(note.purpose) && (
                      <span className={CHIP_PILL_NEUTRAL}>{notePurposeLabel(note.purpose)}</span>
                    )}
                  </div>
                  {note.description && (
                    <div className="text-sm text-(--text-secondary) wrap-break-word">
                      <RichText
                        text={note.description}
                        renderReference={renderReference}
                        typedReferences
                      />
                    </div>
                  )}
                  {noteHidesValue(note) ? (
                    <div className="font-mono text-xs text-(--text-secondary) wrap-break-word">
                      {isRevealed && revealedValue !== null
                        ? revealedValue
                        : note.kind === 'secret'
                          ? NOTE_VALUE_MASK
                          : NOTE_TEST_ACCOUNTS_HIDDEN}
                    </div>
                  ) : noteTexts.has(note.id) ? (
                    <div className="text-xs text-(--text-secondary) whitespace-pre-wrap wrap-break-word">
                      <RichText
                        text={noteTexts.get(note.id) ?? ''}
                        renderReference={renderReference}
                        typedReferences
                      />
                    </div>
                  ) : null}
                  <div className="text-[12px] text-(--text-secondary)">
                    Updated {formatUpdated(note.updatedAt)}
                  </div>
                  {replaces.length > 0 ? (
                    <FoldLine
                      key={holding === note.id ? 'holding' : 'closed'}
                      label={DECISION_NOTE_COPY.replacesCount(replaces.length)}
                      defaultOpen={holding === note.id}
                    >
                      {replaces.map((replaced) => {
                        const id = replaced.kind === 'note' ? replaced.note.id : replaced.path
                        return (
                          <ReplacedItem
                            key={id}
                            replaced={replaced}
                            selected={id === selectedNoteId}
                            {...(replaced.kind === 'note'
                              ? { rowRef: rowRef(id), text: noteText(id) }
                              : {})}
                          />
                        )
                      })}
                    </FoldLine>
                  ) : null}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {canRevealNote(note) && (
                    <Button
                      onClick={() => (isRevealed ? hide() : void reveal(note.id))}
                      variant="outline"
                      size="icon"
                      title={isRevealed ? 'Hide' : 'Reveal'}
                      aria-label={isRevealed ? 'Hide' : 'Reveal'}
                      loading={revealingNoteId === note.id}
                    >
                      {isRevealed ? (
                        <IconEyeOff className="w-4 h-4" />
                      ) : (
                        <IconEye className="w-4 h-4" />
                      )}
                    </Button>
                  )}
                  <Button
                    onClick={() => setModal({ kind: 'edit', note })}
                    variant="outline"
                    size="icon"
                    title="Edit"
                    aria-label="Edit"
                  >
                    <IconEdit className="w-4 h-4" />
                  </Button>
                  <Button
                    onClick={() => setModal({ kind: 'delete', note })}
                    variant="danger"
                    size="icon"
                    title="Delete"
                    aria-label="Delete"
                  >
                    <IconDelete className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            )
          })
        )}
      </div>

      <div className="text-[12px] text-(--text-secondary) mt-2">{NOTE_ACCESS_NOTE}</div>

      {modal?.kind === 'create' && (
        <Modal isOpen onClose={() => setModal(null)} title="New project note">
          <ProjectNotesForm
            mode={{ kind: 'create', onSubmit: createNote }}
            onClose={() => setModal(null)}
            mentions={mentions}
            canonicalize={references.canonicalize}
            toTyped={references.toTyped}
            replacesText={replacesText}
          />
        </Modal>
      )}
      {modal?.kind === 'edit' && (
        <Modal isOpen onClose={() => setModal(null)} title={`Edit: ${modal.note.label}`}>
          <ProjectNotesForm
            mode={{
              kind: 'edit',
              note: modal.note,
              onSubmit: (patch) => updateNote(modal.note.id, patch),
            }}
            onClose={() => setModal(null)}
            mentions={mentions}
            canonicalize={references.canonicalize}
            toTyped={references.toTyped}
            replacesText={replacesText}
          />
        </Modal>
      )}
      {modal?.kind === 'delete' && (
        <ConfirmDialog
          isOpen
          onClose={() => setModal(null)}
          title="Delete project note"
          description={`This permanently removes "${modal.note.label}". Agents working on this project will no longer be able to read it.`}
          confirmLabel="Delete"
          destructive
          onConfirm={() => deleteNote(modal.note.id)}
        />
      )}
    </div>
  )
}
