import { useEffect, useState } from 'react'

import {
  STORY_PLAN_GATE_COPY,
  STORY_PLAN_REJECT_CONFIRM,
  STORY_PLAN_REVIEW_COPY,
  STORY_PLAN_REVIEW_TARGET_ATTR,
  parkNoteRequired,
  type StoryPlanReview,
  type StoryPlanReviewButton,
  STOP_DRAFT_COPY,
} from '../../../../headless'
import Alert from '../../../primitives/Alert'
import { Button } from '../../../primitives/Button'
import SegmentedControl from '../../../primitives/SegmentedControl'
import { Switch } from '../../../primitives/Switch'
import ParkNoteComposer from '../../process/ParkNoteComposer'
import EvidenceChips from '../../supervisor/EvidenceChips'
import { storyPlanToneColor } from './storyPlanRow'

export type StoryPlanStripProps = {
  review: StoryPlanReview
  /** Open the planning run. */
  onOpenRun: (runId: string) => void
}

const NOTE_COPY = {
  prompt: STORY_PLAN_REVIEW_COPY.notePrompt,
  submitLabel: STORY_PLAN_REVIEW_COPY.noteSend,
}

function Decisions({ review }: { review: StoryPlanReview }) {
  const [confirming, setConfirming] = useState(false)
  if (confirming) {
    return (
      <span className="ml-auto flex flex-wrap items-center gap-2 text-[12.5px] text-(--text-primary)">
        <span>{STORY_PLAN_REJECT_CONFIRM.question}</span>
        <Button
          size="sm"
          variant="danger"
          onClick={() => {
            setConfirming(false)
            review.decide('reject')
          }}
        >
          {STORY_PLAN_REJECT_CONFIRM.confirm}
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setConfirming(false)}>
          {STORY_PLAN_REJECT_CONFIRM.cancel}
        </Button>
      </span>
    )
  }
  const press = (b: StoryPlanReviewButton) => {
    if (b.takesNote) return review.setNoteOpen(true)
    if (b.confirms) return setConfirming(true)
    review.decide(b.choice)
  }
  return (
    <span className="ml-auto flex flex-wrap gap-2">
      {review.buttons.map((b) => (
        <Button
          key={b.choice}
          size="sm"
          variant={b.variant}
          title={b.detail}
          disabled={b.disabled}
          loading={b.pending}
          onClick={() => press(b)}
        >
          {b.label}
        </Button>
      ))}
    </span>
  )
}

/**
 * Under a story's header while its planning run waits at its plan gate: Review
 * the plan, how many questions are left — a press outlines the first — Open
 * the planning run, and the gate's three answers, Request changes taking a
 * note for the planner; then what the plan does, as coloured counts that each
 * jump to their first item — already built first — and the switch showing
 * only what it changes; then each feature, or the story, found already built
 * — by the planner or the manager's check of the base — with where, its
 * evidence as chips that open on what they point at, and a Drop it / Keep it
 * switch, Drop it preselected, saved at once; then where the check looked.
 * Approving drops each feature set to drop, with its evidence. A decision
 * shows at once as one quiet line, held while it goes.
 * Native peer: `native/compound/stories/storyPlan/StoryPlanStrip`.
 */
export default function StoryPlanStrip({ review, onOpenRun }: StoryPlanStripProps) {
  const flash = review.flash
  useEffect(() => {
    if (!flash) return
    const frame = requestAnimationFrame(() =>
      Array.from(document.querySelectorAll<HTMLElement>(`[${STORY_PLAN_REVIEW_TARGET_ATTR}]`))
        .find((el) => el.getAttribute(STORY_PLAN_REVIEW_TARGET_ATTR) === flash.target)
        ?.scrollIntoView?.({ block: 'center', behavior: 'smooth' }),
    )
    return () => cancelAnimationFrame(frame)
  }, [flash])
  if (!review.stage) return null
  const view = review.view
  const openRun = review.runId ? (
    <button
      type="button"
      className="text-[12.5px] text-(--text-muted) hover:underline"
      onClick={() => onOpenRun(review.runId!)}
    >
      {STORY_PLAN_REVIEW_COPY.openRun}
    </button>
  ) : null
  return (
    <section
      aria-label={review.title}
      className="flex shrink-0 flex-col gap-2 px-3.5 py-2.5"
      style={{
        background: review.waiting ? 'var(--status-review-soft-bg)' : 'var(--surface-base)',
        borderBottom: '1px solid var(--status-review-soft-border)',
      }}
    >
      <div className="flex flex-wrap items-center gap-x-3.5 gap-y-2">
        <span className="text-[14px] font-semibold text-(--text-primary)">{review.title}</span>
        {review.waiting ? (
          <>
            {view?.questionsLine ? (
              <button
                type="button"
                className="text-[12.5px] font-semibold hover:underline"
                style={{ color: storyPlanToneColor('on_hold') }}
                onClick={() => view.questionTarget && review.jump(view.questionTarget)}
              >
                {view.questionsLine}
              </button>
            ) : null}
            {openRun}
            <Decisions key={review.stop} review={review} />
          </>
        ) : (
          <>
            {review.line ? (
              <span className="text-[13px] text-(--text-secondary)">{review.line}</span>
            ) : null}
            <span className="ml-auto">{openRun}</span>
          </>
        )}
      </div>
      {review.noteUnsent ? (
        <Alert variant="info" onDismiss={() => review.setNote('')}>
          <span>{STOP_DRAFT_COPY.changed}</span>
          <blockquote className="m-0 mt-1 whitespace-pre-wrap break-words">
            {review.note}
          </blockquote>
        </Alert>
      ) : null}
      {review.noteOpen ? (
        <div className="flex max-w-[720px] flex-col gap-2">
          <span className="text-[13px] font-semibold text-(--text-primary)">
            {STORY_PLAN_REVIEW_COPY.notePrompt}
          </span>
          <ParkNoteComposer
            copy={NOTE_COPY}
            required={parkNoteRequired('request-changes')}
            initialDraft={review.note}
            onDraftChange={review.setNote}
            onSend={(note) => review.decide('request-changes', note)}
            onCancel={() => review.setNoteOpen(false)}
          />
        </div>
      ) : null}
      {review.waiting && view ? (
        <div className="flex flex-wrap items-center gap-x-[18px] gap-y-1.5">
          {view.counts.map((c) =>
            c.target ? (
              <button
                key={c.key}
                type="button"
                className="text-[13px] font-semibold hover:underline"
                style={{ color: storyPlanToneColor(c.tone) }}
                onClick={() => review.jump(c.target!)}
              >
                {c.label}
              </button>
            ) : (
              <span
                key={c.key}
                className="text-[13px]"
                style={{ color: storyPlanToneColor(c.tone) }}
              >
                {c.label}
              </span>
            ),
          )}
          <Switch
            className="ml-auto"
            checked={review.only}
            onCheckedChange={review.setOnly}
            label={STORY_PLAN_REVIEW_COPY.only}
          />
        </div>
      ) : null}
      {review.waiting && view && view.built.length > 0 ? (
        <div className="flex flex-col gap-1.5">
          {view.built.map((row, i) => (
            <div key={row.featureId ?? `story-${i}`} className="flex flex-col gap-1">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                <span className="text-[12.5px] text-(--text-primary)">
                  <span className="font-semibold">{row.about}</span>{' '}
                  <span className="text-(--text-secondary)">— {row.evidence}</span>
                </span>
                {row.featureId ? (
                  <SegmentedControl
                    size="sm"
                    className="ml-auto"
                    ariaLabel={`${STORY_PLAN_GATE_COPY.dropOrKeep}: ${row.about}`}
                    value={row.drop ? 'drop' : 'keep'}
                    onChange={(v) => review.keepBuilt(row.featureId!, v === 'keep')}
                    options={[
                      { value: 'drop', label: STORY_PLAN_GATE_COPY.dropIt },
                      { value: 'keep', label: STORY_PLAN_GATE_COPY.keepIt },
                    ]}
                  />
                ) : null}
              </div>
              <EvidenceChips evidence={row.chips} />
            </div>
          ))}
          {view.builtChecked ? (
            <span className="text-[11.5px] text-(--text-muted)">{view.builtChecked}</span>
          ) : null}
        </div>
      ) : null}
      {review.error ? (
        <span className="text-[12px] text-(--status-stuck-soft-fg)">{review.error}</span>
      ) : null}
    </section>
  )
}
