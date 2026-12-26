import type { ReactNode } from 'react'

import {
  PARK_ANSWERS_COPY,
  parkAnswersHeldReasons,
  parkAnswerSubs,
  useParkAnswers,
  type ParkAnswerKept,
  type ParkAnswerOffer,
  type ParkAnswerRow,
  type ParkAnswersView,
  type ParkAnswerView,
  type ProcessParkChoice,
} from '../../../headless'
import { useCanonicalizeReferences } from '../../../headless/contexts/ReferenceRenderingContext'
import { IconChevronRight } from '../../icons'
import { Button } from '../../primitives/Button'
import Spinner from '../../primitives/Spinner'
import { Textarea } from '../../primitives/Textarea'
import ReferenceTextarea from '../files/ReferenceTextarea'
import NoteLimit from './NoteLimit'
import { PickLine, PickTag, PickUpFrontHeading } from './PickUpFront'

export type ParkAnswersProps<O extends ParkAnswerOffer = ProcessParkChoice> = {
  view: ParkAnswersView<O>
  /** Send an answer, with its words as the person left them. */
  onSend: (answer: ParkAnswerView<O>, note: string | undefined) => void
  /** Ask for a note to go with an answer that would otherwise go at once — trying again. */
  onAddNote?: (answer: ParkAnswerView<O>) => void
  /** Answer in the person's own words — offered when the stop takes words. */
  onOwnAnswer?: () => void
  /** What an answer needs beside its button — how a retry starts. */
  extra?: (answer: ParkAnswerView<O>) => ReactNode
  /** A quiet line under the answers, above "Also:" — "Already merged this another way?". */
  beforeAlso?: ReactNode
  busy?: boolean
  /** The answer being carried out, by its key: its control shows it, as `parkPendingAnswerKey` finds it. */
  pendingKey?: string
  /** An answer sent on to its next question and come back from: open again with the words it had. */
  kept?: ParkAnswerKept
}

/** The tag an answer carries: the manager's pick, or Overseer's own suggestion. */
function AnswerTag({ answer }: { answer: Pick<ParkAnswerView, 'pick' | 'suggested'> }) {
  if (answer.pick) return <PickTag>{PARK_ANSWERS_COPY.pick}</PickTag>
  if (answer.suggested) return <PickTag suggested>{PARK_ANSWERS_COPY.suggested}</PickTag>
  return null
}

/** The words an opened answer goes with: shown as the manager wrote them, being edited, or being added. */
function AnswerWords<O extends ParkAnswerOffer>({
  row,
  busy,
}: {
  row: ParkAnswerRow<O>
  busy: boolean
}) {
  const { answer, opened } = row
  if (!opened) return null
  const caption = opened === 'add' ? answer.optionalNote : answer.noteLabel
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-[10.5px] font-semibold uppercase tracking-wider text-(--text-muted)">
        {caption}
      </span>
      {opened === 'words' ? (
        <blockquote className="m-0 max-w-[82ch] whitespace-pre-wrap rounded-r-md border-l-[3px] border-(--accent-primary)/60 bg-(--surface-base) px-2.5 py-2 text-[13px] leading-relaxed text-(--text-primary)">
          {answer.note}
        </blockquote>
      ) : opened === 'add' ? (
        <ReferenceTextarea
          ariaLabel={caption ?? ''}
          rows={3}
          placeholder={PARK_ANSWERS_COPY.optional}
          value={row.draft}
          onChange={row.setDraft}
        />
      ) : (
        <Textarea
          aria-label={caption}
          rows={4}
          value={row.draft}
          onChange={(e) => row.setDraft(e.target.value)}
        />
      )}
      <NoteLimit limit={row.limit} />
      {opened === 'add' ? null : (
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" disabled={busy || row.limit.over} onClick={row.send}>
            {PARK_ANSWERS_COPY.send}
          </Button>
          <Button size="sm" variant="ghost" disabled={busy} onClick={row.toggleEdit}>
            {opened === 'edit' ? PARK_ANSWERS_COPY.cancel : PARK_ANSWERS_COPY.editFirst}
          </Button>
        </div>
      )}
    </div>
  )
}

/**
 * A stop's answers, each its own button that sends that answer on one press:
 * the manager's pick first with its tag ("Suggested" for Overseer's own top
 * answer; a pick in the manager's own words is one line above them), under
 * each what the stop calls it when the manager renamed it, and beside it what
 * it does and why. An answer that carries words has an arrow and opens them
 * in place, sent as they are or edited first; trying again has Add a note beside it. The endings
 * are quiet links under "Also:", and one that stops the run asks before it
 * goes. A held answer shows disabled with its reason and is never sent; the
 * one on its way shows it on its own button.
 */
export default function ParkAnswers<O extends ParkAnswerOffer = ProcessParkChoice>({
  view,
  onSend,
  onAddNote,
  onOwnAnswer,
  extra,
  beforeAlso,
  busy = false,
  pendingKey,
  kept,
}: ParkAnswersProps<O>) {
  const canonicalize = useCanonicalizeReferences()
  const { rows, confirming, cancelConfirm, confirm, pressMinor, minorDisabled } = useParkAnswers({
    view,
    onSend: (answer, note) =>
      onSend(answer, note && answer.optionalNote ? canonicalize(note) : note),
    busy,
    pendingKey,
    kept,
  })
  if (rows.length === 0 && view.minor.length === 0) return null
  return (
    <div className="@container flex flex-col gap-2.5">
      {view.managerPick ? (
        <PickLine label={PARK_ANSWERS_COPY.pickLine} text={view.managerPick} />
      ) : null}
      <PickUpFrontHeading>
        {view.fromManager ? PARK_ANSWERS_COPY.heading : PARK_ANSWERS_COPY.headingPlain}
      </PickUpFrontHeading>
      {rows.length > 0 ? (
        <div className="flex flex-col divide-y divide-(--border-subtle) overflow-hidden rounded-lg border border-(--border-subtle) bg-(--surface-raised)">
          {rows.map((row) => {
            const { answer } = row
            const addsNote = answer.optionalNote
              ? row.toggleAdd
              : answer.addsNote && onAddNote
                ? () => onAddNote(answer)
                : undefined
            return (
              <div
                key={answer.key}
                data-answer={answer.key}
                className="grid grid-cols-1 items-start gap-x-5 gap-y-1.5 px-3.5 py-3 @2xl:grid-cols-[340px_minmax(0,1fr)]"
              >
                <div className="flex min-w-0 flex-col items-start gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      size="sm"
                      variant={answer.leads ? 'primary' : 'secondary'}
                      disabled={row.disabled}
                      aria-busy={row.pending || undefined}
                      {...(answer.note ? { 'aria-expanded': row.opened !== undefined } : {})}
                      title={answer.heldReason ?? answer.does}
                      onClick={row.press}
                    >
                      {row.pending ? <Spinner size={14} /> : null}
                      {answer.label}
                      {answer.note ? (
                        <IconChevronRight
                          className={`size-3.5 shrink-0 text-(--text-muted) transition-transform ${row.opened ? 'rotate-90' : ''}`}
                        />
                      ) : null}
                    </Button>
                    <AnswerTag answer={answer} />
                    {addsNote ? (
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={busy || answer.held}
                        onClick={addsNote}
                      >
                        {row.opened === 'add'
                          ? PARK_ANSWERS_COPY.cancel
                          : PARK_ANSWERS_COPY.addNote}
                      </Button>
                    ) : null}
                  </div>
                  {parkAnswerSubs(answer).map((sub) => (
                    <span key={sub} className="text-[12px] leading-snug text-(--text-muted)">
                      {sub}
                    </span>
                  ))}
                </div>
                <div className="flex min-w-0 flex-col gap-1.5 @2xl:pt-1.5">
                  <span className="text-[12.5px] leading-snug text-(--text-secondary)">
                    {row.does}
                  </span>
                  {answer.why ? (
                    <span className="text-[12.5px] leading-snug text-(--text-muted)">
                      {answer.why}
                    </span>
                  ) : null}
                  {answer.heldReason ? (
                    <span className="text-[12px] leading-snug text-(--status-review-soft-fg)">
                      {answer.heldReason}
                    </span>
                  ) : null}
                  <AnswerWords row={row} busy={busy} />
                  {extra?.(answer)}
                </div>
              </div>
            )
          })}
        </div>
      ) : null}
      {parkAnswersHeldReasons(view).map((reason) => (
        <span key={reason} className="text-[12px] leading-snug text-(--status-review-soft-fg)">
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
          <Button size="sm" variant="secondary" onClick={cancelConfirm}>
            {PARK_ANSWERS_COPY.cancel}
          </Button>
          <Button size="sm" variant="danger" disabled={busy} onClick={confirm}>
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
              disabled={minorDisabled(answer)}
              aria-busy={pendingKey === answer.key || undefined}
              title={answer.heldReason ?? answer.does}
              onClick={() => pressMinor(answer)}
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
