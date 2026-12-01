import { useState, type ReactNode } from 'react'

import {
  STORY_PLAN_GATE_COPY,
  STORY_PLAN_LAYOUT_LABELS,
  STORY_PLAN_MARK_LABELS,
  STORY_PLAN_MARK_TONES,
  STORY_PLAN_PHASE_LINES,
  storyPlanPhaseReads,
  type StoryPlanGateView,
  type StoryPlanLayout,
  type StoryPlanRunPhase,
} from '../../../headless'
import type { StoryPlanFeatureMark } from 'thefactory-tools/types'

export type PlanGatePanelProps = {
  /** The plan; undefined while it is read. */
  view: StoryPlanGateView | undefined
  /** Where the planning run stands; the line above the plan. */
  phase?: StoryPlanRunPhase
  /** The answers on their way, by question id. */
  answering?: Record<string, string>
  onAnswer?: (questionId: string, answer: string) => void
  /** Where the layout starts; the person switches it on the panel. */
  initialLayout?: StoryPlanLayout
  error?: string | null
}

function MarkChip({ mark }: { mark: StoryPlanFeatureMark }) {
  const tone = STORY_PLAN_MARK_TONES[mark]
  return (
    <span
      className="shrink-0 rounded-full px-2 py-px text-[10.5px] font-semibold uppercase tracking-wide"
      style={{
        background: `var(--status-${tone}-soft-bg)`,
        color: `var(--status-${tone}-soft-fg)`,
        border: `1px solid var(--status-${tone}-soft-border)`,
      }}
    >
      {STORY_PLAN_MARK_LABELS[mark]}
    </span>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-[11px] font-semibold uppercase tracking-wide text-(--text-secondary)">
        {title}
      </span>
      {children}
    </div>
  )
}

/**
 * The plan gate: the story as it would be after the plan — its spec changes,
 * each feature marked new, changed (with what), dropped or unchanged, as a
 * list of changes or before and after side by side — and the planner's
 * questions with ready answers to pick, the recommended one picked until the
 * person picks. The gate's own answers (approve, request changes, reject) sit
 * below it. Native peer: `native/compound/process/PlanGatePanel`.
 */
export default function PlanGatePanel({
  view,
  phase,
  answering = {},
  onAnswer,
  initialLayout = 'changes',
  error,
}: PlanGatePanelProps) {
  const [layout, setLayout] = useState<StoryPlanLayout>(initialLayout)
  return (
    <div className="flex min-w-0 flex-col gap-3" data-plan-gate={phase ?? 'ready'}>
      {phase ? (
        <span className="text-[12.5px] text-(--text-primary)">{STORY_PLAN_PHASE_LINES[phase]}</span>
      ) : null}
      {!view ? (
        storyPlanPhaseReads(phase) ? (
          <span className="text-[12px] text-(--text-secondary)">
            {STORY_PLAN_GATE_COPY.loading}
          </span>
        ) : null
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[13px] font-semibold text-(--text-primary)">
              {STORY_PLAN_GATE_COPY.title}
              <span className="ml-2 font-normal text-(--text-secondary)">{view.summary}</span>
            </span>
            <div className="flex gap-1" role="tablist">
              {(Object.keys(STORY_PLAN_LAYOUT_LABELS) as StoryPlanLayout[]).map((id) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={layout === id}
                  className={`rounded-md px-2 py-0.5 text-[11.5px] ${
                    layout === id
                      ? 'bg-(--surface-raised) font-semibold text-(--text-primary)'
                      : 'text-(--text-secondary)'
                  }`}
                  onClick={() => setLayout(id)}
                >
                  {STORY_PLAN_LAYOUT_LABELS[id]}
                </button>
              ))}
            </div>
          </div>
          {view.changeRequests.length > 0 ? (
            <Section title={STORY_PLAN_GATE_COPY.changeRequests}>
              {view.changeRequests.map((note, i) => (
                <span key={i} className="text-[12px] italic text-(--text-secondary)">
                  “{note}”
                </span>
              ))}
            </Section>
          ) : null}
          {view.spec.length > 0 ? (
            <Section title={STORY_PLAN_GATE_COPY.spec}>
              {view.spec.map((row) => (
                <div key={row.field} className="flex flex-col gap-0.5 text-[12px]">
                  <span className="font-medium text-(--text-primary)">{row.label}</span>
                  <span className="text-(--text-muted) line-through">{row.before}</span>
                  <span className="whitespace-pre-wrap text-(--text-primary)">{row.after}</span>
                </div>
              ))}
            </Section>
          ) : null}
          <Section title={STORY_PLAN_GATE_COPY.features}>
            {layout === 'changes' ? (
              view.features.map((row) => (
                <div key={row.id} className="flex min-w-0 items-start gap-2 text-[12.5px]">
                  <MarkChip mark={row.mark} />
                  <span className="min-w-0 flex-1">
                    <span
                      className={
                        row.mark === 'dropped'
                          ? 'text-(--text-muted) line-through'
                          : 'text-(--text-primary)'
                      }
                    >
                      {row.title}
                    </span>
                    {row.changed ? (
                      <span className="block text-[11.5px] text-(--text-secondary)">
                        {row.changed}
                      </span>
                    ) : null}
                  </span>
                </div>
              ))
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {(['before', 'after'] as const).map((side) => (
                  <div key={side} className="flex min-w-0 flex-col gap-1">
                    <span className="text-[11.5px] font-medium text-(--text-secondary)">
                      {side === 'before' ? STORY_PLAN_GATE_COPY.before : STORY_PLAN_GATE_COPY.after}
                    </span>
                    {view.sideBySide[side].map((row) => (
                      <div key={row.id} className="flex min-w-0 items-center gap-2 text-[12.5px]">
                        {side === 'after' || row.mark === 'dropped' ? (
                          <MarkChip mark={row.mark} />
                        ) : null}
                        <span className="min-w-0 truncate text-(--text-primary)">{row.title}</span>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            )}
          </Section>
          {view.questions.length > 0 ? (
            <Section title={STORY_PLAN_GATE_COPY.questions}>
              {view.questions.map((q) => (
                <div key={q.id} className="flex flex-col gap-1.5">
                  <span className="text-[12.5px] text-(--text-primary)">
                    {q.question}
                    {q.about ? (
                      <span className="ml-1 text-(--text-secondary)">· {q.about}</span>
                    ) : null}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {q.answers.map((a) => (
                      <button
                        key={a.text}
                        type="button"
                        aria-pressed={a.picked}
                        disabled={!onAnswer || answering[q.id] === a.text}
                        className={`rounded-full border px-2.5 py-0.5 text-[12px] ${
                          a.picked
                            ? 'border-(--accent-soft-border) bg-(--accent-soft-bg) font-medium text-(--accent-soft-fg)'
                            : 'border-(--border-subtle) text-(--text-secondary)'
                        }`}
                        onClick={() => onAnswer?.(q.id, a.text)}
                      >
                        {a.text}
                        {a.recommended ? (
                          <span className="ml-1 text-[10.5px] text-(--text-muted)">
                            {STORY_PLAN_GATE_COPY.recommended}
                          </span>
                        ) : null}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </Section>
          ) : null}
          {view.notReady.length > 0 ? (
            <Section title={STORY_PLAN_GATE_COPY.notReady}>
              {view.notReady.map((line, i) => (
                <span key={i} className="text-[12px] text-(--text-secondary)">
                  {line}
                </span>
              ))}
            </Section>
          ) : null}
          {view.openQuestionsLine ? (
            <span className="text-[12px] font-medium text-(--text-secondary)">
              {view.openQuestionsLine}
            </span>
          ) : null}
        </>
      )}
      {error ? <span className="text-[12px] text-(--status-stuck-soft-fg)">{error}</span> : null}
    </div>
  )
}
