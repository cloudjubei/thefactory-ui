import { Fragment, useState } from 'react'

import {
  GROUP_PLAN_NEW_PROJECT_COPY,
  GROUP_PLAN_ORDER_LABEL,
  type GroupPlanNewProjectView,
  type GroupPlanOrderView,
  type GroupPlanPublishingField,
} from '../../../headless'
import { IconChevronDown, IconChevronRight } from '../../icons'
import NewProjectPublishing from './NewProjectPublishing'
import PlanGateMarkChip from './PlanGateMarkChip'

export type GroupPlanOrderProps = {
  order: GroupPlanOrderView
  /** The new projects shown open at first, as a tap would open them. */
  initialOpen?: readonly string[]
  /** Changes one publishing choice of a new project the gate may still change. */
  onChoose?: (projectId: string, field: GroupPlanPublishingField, value: string) => void
  /** The publishing chip shown open at first, on its new project, as a tap would open it. */
  initialPublishingOpen?: { projectId: string; field: GroupPlanPublishingField }
}

function NewProjectFold({
  project,
  initialOpen,
  onChoose,
  initialPublishingOpen,
}: {
  project: GroupPlanNewProjectView
  initialOpen: boolean
  onChoose?: GroupPlanOrderProps['onChoose']
  initialPublishingOpen?: GroupPlanPublishingField
}) {
  const [open, setOpen] = useState(initialOpen)
  const Chevron = open ? IconChevronDown : IconChevronRight
  return (
    <div
      className="flex min-w-0 flex-col gap-2 rounded-md p-2.5"
      style={{ border: '1px solid var(--border-subtle)' }}
      data-new-project={project.projectId}
    >
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="flex min-w-0 items-center gap-2 text-left text-[12px]"
      >
        <Chevron className="size-3 shrink-0 text-(--text-muted)" />
        <span className="shrink-0 rounded-full bg-(--surface-raised) px-2 py-px text-[11px] font-medium text-(--text-secondary)">
          {project.title}
        </span>
        <PlanGateMarkChip mark="new" />
        <span className="shrink-0 font-medium text-(--text-primary)">
          {GROUP_PLAN_NEW_PROJECT_COPY.title}
        </span>
        <span className="min-w-0 flex-1 truncate text-(--text-secondary)">{project.line}</span>
      </button>
      <div className="ml-5">
        <NewProjectPublishing
          chips={project.publishing}
          {...(onChoose && project.editable
            ? { onChoose: (field, value) => onChoose(project.projectId, field, value) }
            : {})}
          {...(initialPublishingOpen ? { initialOpen: initialPublishingOpen } : {})}
        />
      </div>
      {open ? (
        <div className="ml-5 flex flex-col gap-1 text-[12px]">
          {project.lines.map((l) => (
            <div key={l.label} className="flex min-w-0 gap-2">
              <span className="w-20 shrink-0 text-(--text-muted)">{l.label}</span>
              <span
                className={`min-w-0 break-all text-(--text-primary) ${l.mono ? 'font-mono text-[11.5px]' : ''}`}
              >
                {l.value}
              </span>
            </div>
          ))}
        </div>
      ) : null}
      {project.error ? (
        <span role="alert" className="text-[12px] text-(--status-stuck-soft-fg)">
          {GROUP_PLAN_NEW_PROJECT_COPY.failed}: {project.error}
        </span>
      ) : null}
    </div>
  )
}

/**
 * The order a group plan's projects run in — a strip of project chips, step
 * by step, joined by → — and each project the plan creates folded to one line
 * (folder · from · remote) that opens to its full setup and place in the
 * order, its repository visibility, licence and npm access as chips the
 * person may change before approving. Native peer:
 * `native/compound/process/GroupPlanOrder`.
 */
export default function GroupPlanOrder({
  order,
  initialOpen = [],
  onChoose,
  initialPublishingOpen,
}: GroupPlanOrderProps) {
  return (
    <>
      <div
        role="list"
        aria-label={GROUP_PLAN_ORDER_LABEL}
        className="flex flex-wrap items-center gap-1.5 text-[11.5px]"
      >
        {order.steps.map((step, i) => (
          <Fragment key={step[0].legId}>
            {i > 0 ? (
              <span aria-hidden className="text-(--text-muted)">
                →
              </span>
            ) : null}
            {step.map((chip) => (
              <span key={chip.legId} role="listitem" className="inline-flex items-center gap-1.5">
                <span className="chip chip--ok">{chip.projectName}</span>
                {chip.isNew ? <PlanGateMarkChip mark="new" /> : null}
              </span>
            ))}
          </Fragment>
        ))}
      </div>
      {order.newProjects.map((p) => (
        <NewProjectFold
          key={p.projectId}
          project={p}
          initialOpen={initialOpen.includes(p.projectId)}
          {...(onChoose ? { onChoose } : {})}
          {...(initialPublishingOpen?.projectId === p.projectId
            ? { initialPublishingOpen: initialPublishingOpen.field }
            : {})}
        />
      ))}
    </>
  )
}
