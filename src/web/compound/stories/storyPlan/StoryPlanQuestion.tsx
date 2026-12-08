import { useState } from 'react'

import {
  STORY_PLAN_REVIEW_COPY,
  storyPlanQuestionTarget,
  type StoryPlanReview,
  type StoryPlanReviewQuestion,
} from '../../../../headless'
import { Button } from '../../../primitives/Button'
import { Textarea } from '../../../primitives/Textarea'
import ToneBadge from '../../chips/ToneBadge'
import { storyPlanTargetProps } from './storyPlanRow'

export type StoryPlanQuestionProps = {
  question: StoryPlanReviewQuestion
  review: Pick<StoryPlanReview, 'answer' | 'isOwnOpen' | 'setOwnOpen' | 'flash'>
}

function OptionRow({
  label,
  effect,
  recommended,
  picked,
  disabled,
  onPick,
}: {
  label: string
  effect?: string
  recommended?: boolean
  picked: boolean
  disabled: boolean
  onPick: () => void
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={picked}
      disabled={disabled}
      className="flex items-start gap-2.5 rounded-lg border px-3 py-2.5 text-left"
      style={{
        borderColor: picked ? 'var(--accent-primary)' : 'var(--border-default)',
        background: picked ? 'var(--accent-soft-bg)' : 'var(--surface-raised)',
      }}
      onClick={onPick}
    >
      <span
        aria-hidden
        className="mt-px box-border size-4 shrink-0 rounded-full"
        style={{
          border: picked ? '5px solid var(--accent-primary)' : '1.5px solid var(--border-strong)',
        }}
      />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="flex flex-wrap items-center gap-2 text-[13.5px] font-medium text-(--text-primary)">
          {label}
          {recommended ? (
            <ToneBadge tone="done">{STORY_PLAN_REVIEW_COPY.recommended}</ToneBadge>
          ) : null}
        </span>
        {effect ? (
          <span className="text-[12.5px] leading-snug text-(--text-secondary)">{effect}</span>
        ) : null}
      </span>
    </button>
  )
}

/**
 * A planner question on the feature it is about, as rows of ready answers:
 * each with a radio, the recommended one marked and picked until the person
 * picks, and what picking it does; or the person's own words. A pick shows at
 * once and is held while it saves. Native peer: `native/compound/stories/storyPlan/StoryPlanQuestion`.
 */
export default function StoryPlanQuestion({ question, review }: StoryPlanQuestionProps) {
  const target = storyPlanTargetProps(review.flash, storyPlanQuestionTarget(question.id))
  const [draft, setDraft] = useState('')
  const writing = review.isOwnOpen(question.id) || question.options.length === 0
  const send = () => {
    const text = draft.trim()
    if (!text) return
    review.answer(question.id, text)
    review.setOwnOpen(question.id, false)
    setDraft('')
  }
  return (
    <div
      {...target}
      className="flex max-w-[820px] flex-col gap-3 rounded-[10px] px-4 py-3.5"
      style={{
        background: 'var(--status-on_hold-soft-bg)',
        border: '1px solid var(--status-on_hold-soft-border)',
        ...target.style,
        outlineOffset: 2,
      }}
    >
      <div className="flex items-center gap-2">
        <span
          aria-hidden
          className="inline-flex size-5 items-center justify-center rounded-full text-[12px] font-bold"
          style={{ background: 'var(--status-on_hold-bg)', color: 'var(--status-on_hold-fg)' }}
        >
          ?
        </span>
        <span
          className="text-[11px] font-semibold uppercase tracking-wide"
          style={{ color: 'var(--status-on_hold-soft-fg)' }}
        >
          {STORY_PLAN_REVIEW_COPY.asks}
        </span>
        {question.answered ? (
          <span className="ml-auto">
            <ToneBadge tone="done">{STORY_PLAN_REVIEW_COPY.answered}</ToneBadge>
          </span>
        ) : null}
      </div>
      <span className="text-[14.5px] font-medium leading-snug text-(--text-primary)">
        {question.question}
      </span>
      {question.options.length > 0 || question.own !== undefined ? (
        <div
          role="radiogroup"
          aria-label={question.question}
          className="flex max-w-[620px] flex-col gap-2"
        >
          {question.options.map((o) => (
            <OptionRow
              key={o.text}
              label={o.text}
              {...(o.effect ? { effect: o.effect } : {})}
              recommended={o.recommended}
              picked={o.picked}
              disabled={question.sending && o.picked}
              onPick={() => review.answer(question.id, o.text)}
            />
          ))}
          {question.own !== undefined ? (
            <OptionRow label={question.own} picked disabled onPick={() => undefined} />
          ) : null}
        </div>
      ) : null}
      {writing ? (
        <div className="flex max-w-[620px] flex-col gap-2">
          <Textarea
            rows={2}
            autoFocus={question.options.length > 0}
            value={draft}
            placeholder={STORY_PLAN_REVIEW_COPY.ownPlaceholder}
            aria-label={STORY_PLAN_REVIEW_COPY.ownPlaceholder}
            className="text-[13px]"
            onChange={(e) => setDraft(e.target.value)}
          />
          <div className="flex gap-2">
            <Button size="sm" disabled={!draft.trim()} onClick={send}>
              {STORY_PLAN_REVIEW_COPY.ownSend}
            </Button>
            {question.options.length > 0 ? (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  setDraft('')
                  review.setOwnOpen(question.id, false)
                }}
              >
                {STORY_PLAN_REVIEW_COPY.ownCancel}
              </Button>
            ) : null}
          </div>
        </div>
      ) : (
        <button
          type="button"
          className="self-start text-[12.5px] text-(--accent-primary) hover:underline"
          onClick={() => review.setOwnOpen(question.id, true)}
        >
          {STORY_PLAN_REVIEW_COPY.ownWords}
        </button>
      )}
    </div>
  )
}
