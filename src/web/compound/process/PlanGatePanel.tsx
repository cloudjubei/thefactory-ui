import { useState, type ReactNode } from 'react'

import {
  PLAN_GATE_CHANGES_COPY,
  STORY_PLAN_GATE_COPY,
  STORY_PLAN_LAYOUT_LABELS,
  STORY_PLAN_PHASE_LINES,
  planGateChangedRows,
  planGateChangesNothing,
  storyPlanPhaseReads,
  type PlanGateFeatureView,
  type PlanGateOpenField,
  type StoryPlanGateView,
  type StoryPlanLayout,
  type StoryPlanRunPhase,
} from '../../../headless'
import PlanGateFeatureChanges from './PlanGateFeatureChanges'
import PlanGateMarkChip from './PlanGateMarkChip'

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
  /**
   * Each feature the plan adds or changes, field by field: shown under its
   * feature in place of the names of the fields it changes. Unset where they
   * were not read.
   */
  changes?: PlanGateFeatureView[]
  /** The drafted field shown open at first, as a tap would open it. */
  initialOpen?: PlanGateOpenField
  error?: string | null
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
 * each feature marked new, changed (with what, field by field when the
 * drafted fields were read), dropped or unchanged, as a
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
  changes,
  initialOpen,
  error,
}: PlanGatePanelProps) {
  const [layout, setLayout] = useState<StoryPlanLayout>(initialLayout)
  const drafted = new Map((changes ?? []).map((c) => [c.featureId, c]))
  const changedRows = view ? planGateChangedRows(view.features, changes) : []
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
          {view.built.length > 0 ? (
            <Section title={STORY_PLAN_GATE_COPY.alreadyBuilt}>
              {view.built.map((row, i) => (
                <span key={i} className="text-[12.5px] text-(--text-primary)">
                  <span className="font-semibold">{row.about}</span>{' '}
                  <span className="text-(--text-secondary)">— {row.evidence}</span>
                </span>
              ))}
            </Section>
          ) : null}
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
            {layout === 'changes' && planGateChangesNothing(view, changes) ? (
              <span className="text-[12px] text-(--text-secondary)">
                {PLAN_GATE_CHANGES_COPY.nothing}
              </span>
            ) : layout === 'changes' ? (
              changedRows.length === 0 ? (
                <span className="text-[12px] text-(--text-secondary)">
                  {PLAN_GATE_CHANGES_COPY.noFeatureChanges}
                </span>
              ) : (
                changedRows.map((row) => {
                  const feature = drafted.get(row.id)
                  return feature ? (
                    <PlanGateFeatureChanges
                      key={row.id}
                      feature={feature}
                      {...(initialOpen?.featureId === row.id
                        ? { initialOpen: initialOpen.field }
                        : {})}
                    />
                  ) : (
                    <div key={row.id} className="flex min-w-0 items-start gap-2 text-[12.5px]">
                      <PlanGateMarkChip mark={row.mark} />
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
                  )
                })
              )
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
                          <PlanGateMarkChip mark={row.mark} />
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
