import {
  DEPLOYMENT_PAST_EMPTY,
  DEPLOYMENT_PAST_HEADING,
  type DeploymentPastRowView,
} from '../../../headless'
import DurationChip from '../chips/DurationChip'
import ToneBadge from '../chips/ToneBadge'
import DeploymentStepIcon from './DeploymentStepIcon'

export type DeploymentPastListProps = {
  rows: DeploymentPastRowView[]
  /** A row opens its deployment. */
  onOpen: (id: string) => void
}

/** Past deployments: when, what happened, how long, the result; a row opens it. */
export default function DeploymentPastList({ rows, onOpen }: DeploymentPastListProps) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-[15px] font-semibold text-(--text-primary)">{DEPLOYMENT_PAST_HEADING}</h2>
      <div className="overflow-hidden rounded-[10px] border border-(--border-subtle) bg-(--surface-raised)">
        {rows.length === 0 ? (
          <div className="px-3 py-2.5 text-xs text-(--text-muted)">{DEPLOYMENT_PAST_EMPTY}</div>
        ) : (
          rows.map((row) => (
            <button
              key={row.id}
              type="button"
              onClick={() => onOpen(row.id)}
              className="flex w-full flex-wrap items-center gap-x-3 gap-y-1 border-t border-(--border-subtle) px-3 py-2.5 text-left first:border-t-0 hover:bg-(--surface-base)"
            >
              <span className="w-28 shrink-0 text-xs text-(--text-primary)">{row.when}</span>
              <span className="min-w-0 flex-1 truncate text-xs text-(--text-muted)">
                {row.perProject
                  ? row.perProject.map((p) => (
                      <span key={p.projectId} className="mr-2.5 inline-flex items-center gap-1">
                        <DeploymentStepIcon state={p.state} />
                        {p.title}
                      </span>
                    ))
                  : row.summary}
              </span>
              {row.duration ? <DurationChip label={row.duration} /> : null}
              <ToneBadge tone={row.tone}>{row.statusLabel}</ToneBadge>
            </button>
          ))
        )}
      </div>
    </section>
  )
}
