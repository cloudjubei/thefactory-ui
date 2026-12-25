import {
  PARK_NOTE_CANCEL,
  PARK_NOTE_COPY,
  REQUEST_PROOF_HEADING,
  parkDetailForNote,
  parkNoteLimit,
  parkNoteToSend,
  toggleRequestedProof,
  type AnswerFilesSource,
  type ParkNoteCopy,
  type ProcessParkChoice,
  type ProofKind,
  type RequestProofChoice,
  useParkNoteDraft,
} from '../../../headless'
import { useCanonicalizeReferences } from '../../../headless/contexts/ReferenceRenderingContext'
import { Button } from '../../primitives/Button'
import { Switch } from '../../primitives/Switch'
import ReferenceTextarea from '../files/ReferenceTextarea'
import AnswerFiles from './AnswerFiles'
import NoteLimit from './NoteLimit'

export type ParkNoteComposerProps = {
  /** The composer's words, when they are not a gate's — an answer to a waiting agent. */
  copy?: ParkNoteCopy
  /** The note is the answer: it cannot be sent blank. */
  required?: boolean
  /** The proof a request for changes can require of its fix, offered as switches. */
  proofChoices?: readonly RequestProofChoice[]
  /** The proof switched on to start with. */
  proofPreset?: readonly ProofKind[]
  /** Where files handed to the waiting agent with the answer come from — offered only when given. */
  answerFiles?: AnswerFilesSource
  /** The files handed over to start with. */
  initialFiles?: readonly string[]
  /** What the field starts with — a drafted message to edit. */
  initialDraft?: string
  /** Every edit of the field, for an owner that keeps the words beyond this composer. */
  onDraftChange?: (draft: string) => void
  /** What the choice does, when a note changes it: shown under the field, following the note as it is typed. */
  detail?: Pick<ProcessParkChoice, 'detail' | 'detailWithNote'>
  onSend: (note: string | undefined, requestedProof?: ProofKind[], files?: string[]) => void
  onCancel: () => void
  /** The note was sent and is not answered yet: Send shows it, and nothing more is sent. */
  busy?: boolean
  /** What goes with the note cannot be sent as it stands: Send waits, and the owner says why. */
  held?: boolean
}

/**
 * The proof a request for changes can require, one switch each — a kind the
 * run cannot produce here held off with why, unless it is already on.
 */
export function RequestProofSwitches({
  choices,
  picked,
  onToggle,
}: {
  choices: readonly RequestProofChoice[]
  picked: readonly ProofKind[]
  onToggle: (kind: ProofKind, on: boolean) => void
}) {
  return (
    <fieldset className="m-0 flex flex-col gap-1.5 border-0 p-0">
      <legend className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-(--text-muted)">
        {REQUEST_PROOF_HEADING}
      </legend>
      {choices.map((choice) => (
        <div key={choice.kind} className="flex flex-col gap-0.5">
          <Switch
            checked={picked.includes(choice.kind)}
            disabled={choice.unavailable !== undefined && !picked.includes(choice.kind)}
            onCheckedChange={(on) => onToggle(choice.kind, on)}
            label={choice.label}
          />
          {choice.unavailable ? (
            <span className="pl-10 text-[10.5px] text-(--status-review-soft-fg)">
              {choice.unavailable}
            </span>
          ) : null}
        </div>
      ))}
    </fieldset>
  )
}

/** The note a choice like "Request changes" carries, written in place of the choice row. */
export default function ParkNoteComposer({
  copy: givenCopy,
  required = false,
  proofChoices,
  proofPreset,
  answerFiles,
  initialFiles,
  initialDraft,
  onDraftChange,
  detail,
  onSend,
  onCancel,
  busy = false,
  held = false,
}: ParkNoteComposerProps) {
  const { note: written, change } = useParkNoteDraft({ initialDraft, proofPreset, initialFiles })
  const { draft, proof, files } = written
  const copy = givenCopy ?? PARK_NOTE_COPY
  const limit = parkNoteLimit(draft)
  const note = parkNoteToSend(draft)
  const canonicalize = useCanonicalizeReferences()
  const edit = (text: string) => {
    change({ draft: text })
    onDraftChange?.(text)
  }

  return (
    <div className="flex w-full flex-col gap-2">
      <ReferenceTextarea
        rows={3}
        autoFocus
        value={draft}
        onChange={edit}
        placeholder={copy.prompt}
        ariaLabel={copy.prompt}
        className="text-[12.5px]"
      />
      {detail ? (
        <span className="text-[12px] leading-snug text-(--text-secondary)" aria-live="polite">
          {parkDetailForNote(detail.detail, detail, draft)}
        </span>
      ) : null}
      {answerFiles ? (
        <AnswerFiles
          source={answerFiles}
          files={files}
          onChange={(next) => change({ files: next })}
        />
      ) : null}
      {proofChoices && proofChoices.length > 0 ? (
        <RequestProofSwitches
          choices={proofChoices}
          picked={proof}
          onToggle={(kind, on) => change({ proof: toggleRequestedProof(proof, kind, on) })}
        />
      ) : null}
      <div className="flex items-center gap-2">
        <Button
          size="sm"
          variant="primary"
          disabled={held || (required && note === undefined) || limit.over}
          loading={busy}
          onClick={() =>
            onSend(
              note === undefined ? undefined : canonicalize(note),
              proofChoices ? [...proof] : undefined,
              answerFiles && files.length > 0 ? [...files] : undefined,
            )
          }
        >
          {copy.submitLabel}
        </Button>
        <Button size="sm" variant="ghost" disabled={busy} onClick={onCancel}>
          {PARK_NOTE_CANCEL}
        </Button>
        <NoteLimit limit={limit} className="ml-auto" />
      </div>
    </div>
  )
}
