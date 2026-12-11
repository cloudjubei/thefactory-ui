import type { ReactNode } from 'react'
import {
  PROCESS_GROUP_PACKAGE_PUBLISH_COPY,
  type ProcessGroupPackagePublishView,
} from '../../../headless'
import ToneBadge from '../chips/ToneBadge'

export type GroupPackagePublishCardProps = {
  view: ProcessGroupPackagePublishView
  /** Its deployment where the person confirms the publish, while there is one to show. */
  deployment?: ReactNode
}

/**
 * The publish of a merged leg's package, between that leg and the legs
 * waiting on it: the package and version, where it stands, who waits, why it
 * stopped short or what it published, and its deployment with the confirm.
 */
export default function GroupPackagePublishCard({
  view,
  deployment,
}: GroupPackagePublishCardProps) {
  return (
    <div
      className="flex flex-col gap-1.5 rounded-lg border border-dashed p-2.5"
      style={{
        borderColor: view.confirming
          ? 'var(--status-on_hold-soft-border)'
          : 'var(--border-default)',
        background: 'var(--surface-base)',
      }}
    >
      <div className="flex items-center gap-2">
        <span className="shrink-0 text-[10px] font-semibold uppercase tracking-wider text-(--text-muted)">
          {view.kind}
        </span>
        <code className="min-w-0 truncate font-mono text-[12px] font-semibold text-(--text-primary)">
          {view.title}
        </code>
        <span className="ml-auto shrink-0">
          <ToneBadge tone={view.tone}>{view.label}</ToneBadge>
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-x-2 text-[11px] text-(--text-secondary)">
        <span>{view.projectId}</span>
        {view.bump ? <span className="font-mono tabular-nums">{view.bump}</span> : null}
        <span className="text-(--text-muted)">→ {view.waiting}</span>
      </div>
      {view.confirming ? (
        <div className="text-[11px]" style={{ color: 'var(--status-on_hold-soft-fg)' }}>
          {PROCESS_GROUP_PACKAGE_PUBLISH_COPY.confirmHint}
        </div>
      ) : null}
      {view.problem ? (
        <div
          className="rounded-md px-2 py-1 text-[11px]"
          style={{
            background: 'var(--status-stuck-soft-bg)',
            color: 'var(--status-stuck-soft-fg)',
          }}
        >
          {view.problem}
        </div>
      ) : null}
      {view.done ? <div className="text-[11px] text-(--text-muted)">{view.done}</div> : null}
      {deployment}
    </div>
  )
}
