import type { CSSProperties } from 'react'

import {
  GROUP_PLAN_COPY,
  GROUP_PLAN_PHASE_LINES,
  type GroupPlanAction,
  type GroupPlanActionView,
  type GroupPlanKeptOutRow,
  type GroupPlanLegRow,
  type GroupPlanOrderView,
  type GroupPlanPublishingField,
  type GroupPlanPhase,
  type GroupPlanRemovedRow,
  type PlanGateOpenField,
  type StoryPlanDecision,
  type StoryPlanLayout,
  StopDrafts,
} from '../../../headless'
import { IconClose } from '../../icons'
import GroupPlanActions from './GroupPlanActions'
import GroupPlanKeptOutLegs from './GroupPlanKeptOutLegs'
import GroupPlanOrder from './GroupPlanOrder'
import GroupPlanRemovedLegs from './GroupPlanRemovedLegs'
import PlanGateDecisions from './PlanGateDecisions'
import UnsentStopWords from './UnsentStopWords'
import PlanGatePanel from './PlanGatePanel'

export type GroupPlanGatePanelProps = {
  /** The plans being decided ({@link groupPlanStopKey}): an open note or question ends with them. */
  stop?: string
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
  onDecide: (choice: StoryPlanDecision['choice'], note?: string) => Promise<boolean> | void
  onAnswer?: (legId: string, questionId: string, answer: string) => void
  /** Sends an action: on a story, named, or Run approved legs on the group; no action buttons when unset. */
  onAction?: (action: GroupPlanAction, legId?: string) => void
  /** Run approved legs, while the group is on hold with a story to start. */
  runApproved?: GroupPlanActionView
  /** The stories the group does not plan again, with why. */
  keptOut?: GroupPlanKeptOutRow[]
  /** Opens the run the group follows for a story it does not plan. */
  onOpenFollowedRun?: (runId: string, projectId: string) => void
  /** The stories that left the group, with why. */
  removed?: GroupPlanRemovedRow[]
  /** The action whose question shows open at first — on its story, or on the group — as a press would open it. */
  initialConfirm?: { action: GroupPlanAction; legId?: string }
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
 * for the whole group. Each story says once its plan is approved or rejected
 * and carries its own Remove, with Reject while it waits; a rejected one puts
 * the group on hold, with Replan on it and Run approved legs on the gate, each
 * asked first where it takes stories out. Stories the group does not plan
 * again have a section of their own; stories that left are listed with why,
 * and Bring back. Each
 * story opens its own planning run — where a plan that could not be applied is answered — and,
 * off the group run, the gate opens the group run too. Once its group run
 * ended without the plan going ahead, an x closes it for good.
 * Native peer: `native/compound/process/GroupPlanGatePanel`.
 */
export default function GroupPlanGatePanel({
  phase,
  stop,
  rows,
  order,
  initialNewOpen,
  onChoose,
  initialPublishingOpen,
  decisions,
  onDecide,
  onAnswer,
  onAction,
  runApproved,
  keptOut,
  onOpenFollowedRun,
  removed,
  initialConfirm,
  onOpenRun,
  onOpenGroupRun,
  onDismiss,
  initialLayout,
  initialOpen,
  error,
}: GroupPlanGatePanelProps) {
  return (
    <StopDrafts stop={stop}>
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
              {row.standingLabel ? (
                <span
                  className="rounded-full px-2 py-px text-[11px] font-medium"
                  style={STANDING_STYLES[row.standing]}
                  data-standing={row.standing}
                >
                  {row.standingLabel}
                </span>
              ) : null}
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
            {onAction && row.actions.length > 0 ? (
              <GroupPlanActions
                key={row.stop}
                actions={row.actions}
                onAction={(action) => onAction(action, row.legId)}
                {...(initialConfirm?.legId === row.legId
                  ? { initialConfirm: initialConfirm.action }
                  : {})}
              />
            ) : null}
          </div>
        ))}
        {keptOut ? (
          <GroupPlanKeptOutLegs
            rows={keptOut}
            {...(onAction ? { onAction } : {})}
            {...(onOpenFollowedRun ? { onOpenRun: onOpenFollowedRun } : {})}
            {...(initialConfirm ? { initialConfirm } : {})}
          />
        ) : null}
        {removed ? (
          <GroupPlanRemovedLegs rows={removed} {...(onAction ? { onAction } : {})} />
        ) : null}
        {onAction && runApproved ? (
          <GroupPlanActions
            actions={[runApproved]}
            onAction={(action) => onAction(action)}
            {...(initialConfirm && !initialConfirm.legId
              ? { initialConfirm: initialConfirm.action }
              : {})}
          />
        ) : null}
        <UnsentStopWords />
        <PlanGateDecisions key={stop} decisions={decisions} onDecide={onDecide} />
        {error ? <span className="text-[12px] text-(--status-stuck-soft-fg)">{error}</span> : null}
      </div>
    </StopDrafts>
  )
}

const STANDING_STYLES: Record<GroupPlanLegRow['standing'], CSSProperties> = {
  approved: {
    background: 'var(--status-done-soft-bg)',
    border: '1px solid var(--status-done-soft-border)',
    color: 'var(--status-done-soft-fg)',
  },
  rejected: {
    background: 'var(--status-stuck-soft-bg)',
    border: '1px solid var(--status-stuck-soft-border)',
    color: 'var(--status-stuck-soft-fg)',
  },
  waiting: {},
}
