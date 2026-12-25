import { useState } from 'react'

import {
  STORY_PLAN_REJECT_CONFIRM,
  parkNoteCopy,
  parkNoteRequired,
  type StoryPlanDecision,
  useStopDraft,
  useStopDraftSent,
} from '../../../headless'
import ParkNoteComposer from './ParkNoteComposer'

export type PlanGateDecisionsProps = {
  decisions: StoryPlanDecision[]
  onDecide: (choice: StoryPlanDecision['choice'], note?: string) => Promise<boolean> | void
}

/**
 * The plan gate's answers where the plan shows outside its run's stop — on the
 * story: Approve & start, Request changes with a note for the planner, and
 * Reject, confirmed first. They answer the same gate as the run's stop.
 * Native peer: `native/compound/process/PlanGateDecisions`.
 */
export default function PlanGateDecisions({ decisions, onDecide }: PlanGateDecisionsProps) {
  const [opened, setOpened] = useState<'note' | 'confirm' | undefined>(undefined)
  useStopDraft({ open: opened === 'confirm' })
  const markSent = useStopDraftSent()
  const send = (...answer: Parameters<typeof onDecide>) => markSent(onDecide(...answer))
  if (decisions.length === 0) return null
  if (opened === 'note') {
    return (
      <ParkNoteComposer
        copy={parkNoteCopy('request-changes')}
        required={parkNoteRequired('request-changes')}
        onSend={(note) => {
          send('request-changes', note)
          setOpened(undefined)
        }}
        onCancel={() => setOpened(undefined)}
      />
    )
  }
  if (opened === 'confirm') {
    return (
      <div className="flex flex-wrap items-center gap-2 text-[12.5px] text-(--text-primary)">
        <span>{STORY_PLAN_REJECT_CONFIRM.question}</span>
        <button
          type="button"
          className="rounded-md px-2.5 py-1 font-medium"
          style={{
            background: 'var(--status-stuck-soft-bg)',
            border: '1px solid var(--status-stuck-soft-border)',
            color: 'var(--status-stuck-soft-fg)',
          }}
          onClick={() => {
            setOpened(undefined)
            send('reject')
          }}
        >
          {STORY_PLAN_REJECT_CONFIRM.confirm}
        </button>
        <button
          type="button"
          className="px-2 py-1 text-(--text-secondary)"
          onClick={() => setOpened(undefined)}
        >
          {STORY_PLAN_REJECT_CONFIRM.cancel}
        </button>
      </div>
    )
  }
  return (
    <div className="flex flex-wrap gap-2">
      {decisions.map((d) => (
        <button
          key={d.choice}
          type="button"
          title={d.detail}
          disabled={d.disabled}
          aria-busy={d.pending}
          className={`rounded-md px-3 py-1 text-[12.5px] font-medium ${
            d.primary ? 'text-(--text-on-accent)' : 'text-(--text-primary)'
          } ${d.disabled && !d.pending ? 'opacity-50' : ''}`}
          style={
            d.primary
              ? { background: 'var(--accent-primary)' }
              : { border: '1px solid var(--border-default)' }
          }
          onClick={() => {
            if (d.takesNote) return setOpened('note')
            if (d.confirms) return setOpened('confirm')
            send(d.choice)
          }}
        >
          {d.label}
        </button>
      ))}
    </div>
  )
}
