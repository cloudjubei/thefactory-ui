import {
  GROUP_PLAN_COPY,
  GROUP_PLAN_PHASE_LINES,
  type GroupPlanLegRow,
  type GroupPlanOrderView,
  type GroupPlanPublishingField,
  type GroupPlanPhase,
  type PlanGateOpenField,
  type StoryPlanDecision,
  type StoryPlanLayout,
} from '../../../headless'
import { IconClose } from '../../icons'
import GroupPlanOrder from './GroupPlanOrder'
import PlanGateDecisions from './PlanGateDecisions'
import PlanGatePanel from './PlanGatePanel'

export type GroupPlanGatePanelProps = {
  phase: GroupPlanPhase
  rows: GroupPlanLegRow[]
  /** The order the projects run in, and the projects the plan creates; none for a single story. */
  order?: GroupPlanOrderView
  /** The new projects shown open at first, as a tap would open them. */
  initialNewOpen?: readonly string[]
  /** Changes one publishing choice of a new project the gate may still change. */
  onChoose?: (projectId: string, field: GroupPlanPublishingField, value: string) => void
  /** The publishing chip shown open at first, on its new project, as a tap would open it. */
  initialPublishingOpen?: { projectId: string; field: GroupPlanPublishingField }
  decisions: StoryPlanDecision[]
  onDecide: (choice: StoryPlanDecision['choice'], note?: string) => void
  onAnswer?: (legId: string, questionId: string, answer: string) => void
  /** Opens a story's own planning run. */
  onOpenRun?: (row: GroupPlanLegRow) => void
  /** Opens the group run; no link when unset — the page already is the group run. */
  onOpenGroupRun?: () => void
  /** Closes the plan for good, once its group run ended without it; no close when unset. */
  onDismiss?: () => void
  initialLayout?: StoryPlanLayout
  /** The drafted field shown open at first, as a tap would open it. */
  initialOpen?: PlanGateOpenField
  error?: string | null
}

/**
 * A group's one plan gate: every story of the group, in every project, as its
 * plan would leave it — each with the same panel a single story's gate shows,
 * every feature it adds or changes read field by field — under the order the
 * projects run in and the projects the plan creates, and one set of answers
 * for the whole group. Each story opens its own
 * planning run — where a plan that could not be applied is answered — and,
 * off the group run, the gate opens the group run too. Once its group run
 * ended without the plan going ahead, an x closes it for good.
 * Native peer: `native/compound/process/GroupPlanGatePanel`.
 */
export default function GroupPlanGatePanel({
  phase,
  rows,
  order,
  initialNewOpen,
  onChoose,
  initialPublishingOpen,
  decisions,
  onDecide,
  onAnswer,
  onOpenRun,
  onOpenGroupRun,
  onDismiss,
  initialLayout,
  initialOpen,
  error,
}: GroupPlanGatePanelProps) {
  return (
    <div className="flex min-w-0 flex-col gap-3" data-group-plan-gate={phase}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[13px] font-semibold text-(--text-primary)">
          {GROUP_PLAN_COPY.title}
        </span>
        {onOpenGroupRun ? (
          <button
            type="button"
            className="ml-auto text-[11.5px] underline text-(--text-secondary)"
            onClick={onOpenGroupRun}
          >
            {GROUP_PLAN_COPY.openGroupRun}
          </button>
        ) : null}
        {onDismiss ? (
          <button
            type="button"
            aria-label={GROUP_PLAN_COPY.dismiss}
            title={GROUP_PLAN_COPY.dismiss}
            className={`rounded p-0.5 text-(--text-muted) hover:bg-(--surface-hover) hover:text-(--text-primary) ${onOpenGroupRun ? '' : 'ml-auto'}`}
            onClick={onDismiss}
          >
            <IconClose className="h-3.5 w-3.5" />
          </button>
        ) : null}
      </div>
      <span className="text-[12.5px] text-(--text-primary)">{GROUP_PLAN_PHASE_LINES[phase]}</span>
      {order ? (
        <GroupPlanOrder
          order={order}
          {...(initialNewOpen ? { initialOpen: initialNewOpen } : {})}
          {...(onChoose ? { onChoose } : {})}
          {...(initialPublishingOpen ? { initialPublishingOpen } : {})}
        />
      ) : null}
      {rows.map((row) => (
        <div
          key={row.legId}
          className="flex min-w-0 flex-col gap-2 rounded-md p-2.5"
          style={{ border: '1px solid var(--border-subtle)' }}
        >
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-(--surface-raised) px-2 py-px text-[11px] font-medium text-(--text-secondary)">
              {row.projectName}
            </span>
            <span className="text-[12.5px] font-medium text-(--text-primary)">{row.title}</span>
            {onOpenRun ? (
              <button
                type="button"
                className="ml-auto text-[11.5px] underline text-(--text-secondary)"
                onClick={() => onOpenRun(row)}
              >
                {GROUP_PLAN_COPY.openRun}
              </button>
            ) : null}
          </div>
          {row.stopped ? (
            <span className="text-[12px] text-(--status-stuck-soft-fg)">{row.stopped}</span>
          ) : null}
          {row.view ? (
            <PlanGatePanel
              view={row.view}
              {...(onAnswer ? { onAnswer: (q, a) => onAnswer(row.legId, q, a) } : {})}
              {...(initialLayout ? { initialLayout } : {})}
              {...(row.changes ? { changes: row.changes } : {})}
              {...(initialOpen ? { initialOpen } : {})}
            />
          ) : null}
        </div>
      ))}
      <PlanGateDecisions decisions={decisions} onDecide={onDecide} />
      {error ? <span className="text-[12px] text-(--status-stuck-soft-fg)">{error}</span> : null}
    </div>
  )
}
