import { useEffect, useState, type ReactNode } from 'react'

import {
  PARK_ANSWERS_COPY,
  parkAnswersHeldReasons,
  parkDetailForNote,
  parkNoteLimit,
  type ParkAnswerView,
  type ParkAnswersView,
} from '../../../headless'
import { Button } from '../../primitives/Button'
import { Textarea } from '../../primitives/Textarea'
import {
  PickLine,
  PickTag,
  PickUpFrontHeading,
  PickUpFrontLead,
  PickUpFrontOthers,
} from './PickUpFront'
import NoteLimit from './NoteLimit'

export type ParkAnswersProps = {
  view: ParkAnswersView
  /** Put another answer in front. */
  onSelect: (key: string) => void
  /** Send an answer, with its words as the person left them. */
  onSend: (answer: ParkAnswerView, note: string | undefined) => void
  /** Answer in the person's own words — offered when the stop takes words. */
  onOwnAnswer?: () => void
  /** What the answer in front needs beside its button — how a retry starts. */
  leadExtra?: ReactNode
  /** A quiet line under the other answers, above "Also:" — "Already merged this another way?". */
  beforeAlso?: ReactNode
  busy?: boolean
  /** The answer being carried out, by its key: its control shows it, as `parkPendingAnswerKey` finds it. */
  pendingKey?: string
}

/** The tag an answer carries: the manager's pick, or Overseer's own suggestion. */
function AnswerTag({ answer }: { answer: ParkAnswerView }) {
  if (answer.pick) return <PickTag>{PARK_ANSWERS_COPY.pick}</PickTag>
  if (answer.suggested) return <PickTag suggested>{PARK_ANSWERS_COPY.suggested}</PickTag>
  return null
}

/**
 * A stop's answers, the one in front shown whole: its name (and "Manager's
 * pick", or "Suggested" for Overseer's own top answer — on the answers under
 * "Or:" too, a held one included; a pick in the manager's own words is one
 * line above them), what it does, why, and the words it sends — sent as they are, or
 * edited first; a way on that tries the step again can go with a note the
 * person adds. The other answers are one click away under "Or:"; carrying on
 * unchecked and the endings are quiet links under "Also:", and an ending asks
 * before it goes. A held answer shows disabled, its reason under "Or:", and is
 * never sent.
 */
export default function ParkAnswers({
  view,
  onSelect,
  onSend,
  onOwnAnswer,
  leadExtra,
  beforeAlso,
  busy = false,
  pendingKey,
}: ParkAnswersProps) {
  const lead = view.lead
  const [editing, setEditing] = useState(false)
  const [adding, setAdding] = useState(false)
  const [draft, setDraft] = useState(lead?.note ?? '')
  const [confirming, setConfirming] = useState<ParkAnswerView | undefined>()
  useEffect(() => {
    setEditing(false)
    setAdding(false)
    setDraft(lead?.note ?? '')
  }, [lead?.key, lead?.note])
  if (!lead) return null

  const send = (answer: ParkAnswerView, note: string | undefined) => {
    if (answer.held) return
    if (answer.confirm) setConfirming(answer)
    else onSend(answer, note)
  }
  const heldReasons = parkAnswersHeldReasons(view)
  const leadNote = editing || adding ? draft.trim() || undefined : lead.note
  const leadLimit = parkNoteLimit(leadNote ?? '')
  const tooLong = (answer: ParkAnswerView) => parkNoteLimit(answer.note ?? '').over

  return (
    <div className="flex flex-col gap-2.5">
      {view.managerPick ? (
        <PickLine label={PARK_ANSWERS_COPY.pickLine} text={view.managerPick} />
      ) : null}
      <PickUpFrontHeading>
        {view.fromManager ? PARK_ANSWERS_COPY.heading : PARK_ANSWERS_COPY.headingPlain}
      </PickUpFrontHeading>
      <PickUpFrontLead label={lead.label} tag={<AnswerTag answer={lead} />}>
        <span className="text-[12.5px] leading-snug text-(--text-secondary)">
          {parkDetailForNote(lead.does, lead.offer, leadNote)}
        </span>
        {lead.why ? (
          <span className="text-[12.5px] leading-snug text-(--text-muted)">{lead.why}</span>
        ) : null}
        {lead.note ? (
          <div className="flex flex-col gap-1">
            <span className="text-[10.5px] font-semibold uppercase tracking-wider text-(--text-muted)">
              {lead.noteLabel}
            </span>
            {editing ? (
              <Textarea
                aria-label={lead.noteLabel}
                rows={4}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
              />
            ) : (
              <blockquote className="m-0 max-w-[82ch] whitespace-pre-wrap rounded-r-md border-l-[3px] border-(--accent-primary)/60 bg-(--surface-base) px-2.5 py-2 text-[13px] leading-relaxed text-(--text-primary)">
                {lead.note}
              </blockquote>
            )}
          </div>
        ) : null}
        {adding && lead.optionalNote ? (
          <div className="flex flex-col gap-1">
            <span className="text-[10.5px] font-semibold uppercase tracking-wider text-(--text-muted)">
              {lead.optionalNote}
            </span>
            <Textarea
              aria-label={lead.optionalNote}
              rows={3}
              placeholder={PARK_ANSWERS_COPY.optional}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
            />
          </div>
        ) : null}
        <NoteLimit limit={leadLimit} />
        {leadExtra}
        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant={lead.confirm ? 'danger' : 'primary'}
            disabled={busy || leadLimit.over}
            loading={pendingKey === lead.key}
            onClick={() => send(lead, leadNote)}
          >
            {lead.note ? PARK_ANSWERS_COPY.send : lead.label}
          </Button>
          {lead.note ? (
            <Button size="sm" variant="ghost" disabled={busy} onClick={() => setEditing((v) => !v)}>
              {editing ? PARK_ANSWERS_COPY.cancel : PARK_ANSWERS_COPY.editFirst}
            </Button>
          ) : lead.optionalNote ? (
            <Button size="sm" variant="ghost" disabled={busy} onClick={() => setAdding((v) => !v)}>
              {adding ? PARK_ANSWERS_COPY.cancel : PARK_ANSWERS_COPY.addNote}
            </Button>
          ) : null}
        </div>
      </PickUpFrontLead>

      {view.others.length > 0 ? (
        <PickUpFrontOthers>
          {view.others.map((answer) => (
            <Button
              key={answer.key}
              size="sm"
              variant="secondary"
              disabled={busy || answer.held}
              loading={pendingKey === answer.key}
              title={answer.heldReason ?? answer.does}
              onClick={() => onSelect(answer.key)}
              className="gap-1.5"
            >
              {answer.label}
              <AnswerTag answer={answer} />
            </Button>
          ))}
        </PickUpFrontOthers>
      ) : null}
      {heldReasons.map((reason) => (
        <span
          key={reason}
          className="text-[12px] leading-snug"
          style={{ color: 'var(--status-review-soft-fg)' }}
        >
          {reason}
        </span>
      ))}
      {beforeAlso}

      {confirming ? (
        <div
          role="alertdialog"
          className="flex flex-wrap items-center gap-2 rounded-lg border border-(--status-stuck-soft-border) bg-(--status-stuck-soft-bg) px-3 py-2.5 text-(--status-stuck-soft-fg)"
        >
          <span className="flex-[1_1_260px] text-[13px]">{confirming.confirm?.text}</span>
          <Button size="sm" variant="secondary" onClick={() => setConfirming(undefined)}>
            {PARK_ANSWERS_COPY.cancel}
          </Button>
          <Button
            size="sm"
            variant="danger"
            disabled={busy}
            onClick={() => {
              setConfirming(undefined)
              onSend(confirming, undefined)
            }}
          >
            {confirming.confirm?.label}
          </Button>
        </div>
      ) : view.minor.length > 0 || onOwnAnswer ? (
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12.5px] text-(--text-muted)">
          {view.minor.length > 0 ? <span>{PARK_ANSWERS_COPY.also}</span> : null}
          {view.minor.map((answer) => (
            <button
              key={answer.key}
              type="button"
              disabled={busy || tooLong(answer) || answer.held}
              aria-busy={pendingKey === answer.key || undefined}
              title={answer.heldReason ?? answer.does}
              onClick={() => send(answer, answer.note)}
              className={`font-medium hover:underline disabled:opacity-60 disabled:hover:no-underline ${answer.confirm ? 'text-(--status-stuck-soft-fg)' : 'text-(--accent-primary)'}`}
            >
              {pendingKey === answer.key ? `${answer.label}…` : answer.label}
            </button>
          ))}
          {view.minor.length > 0 && onOwnAnswer ? <span aria-hidden>·</span> : null}
          {onOwnAnswer ? (
            <button
              type="button"
              disabled={busy}
              onClick={onOwnAnswer}
              className="font-medium text-(--accent-primary) hover:underline disabled:opacity-60 disabled:hover:no-underline"
            >
              {PARK_ANSWERS_COPY.ownAnswer}
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
