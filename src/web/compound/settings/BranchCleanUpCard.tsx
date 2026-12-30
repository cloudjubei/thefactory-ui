import { useState } from 'react'
import {
  BRANCH_CLEAN_UP_COPY,
  branchCleanUpKeptLabel,
  type BranchCleanUpCardProps,
  type BranchCleanUpRow,
} from '../../../headless'
import Alert from '../../primitives/Alert'
import { Button } from '../../primitives/Button'

const ROW = 'border-t border-(--border-subtle) px-3 py-2'
const CARD =
  'flex flex-col overflow-hidden rounded-lg border border-(--border-default) bg-(--surface-raised) text-sm'

function BranchRows({ rows }: { rows: BranchCleanUpRow[] }) {
  return rows.map(({ branch, detail }) => (
    <div
      key={branch}
      className={`${ROW} flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5`}
    >
      <code className="min-w-0 font-mono text-[13px] [overflow-wrap:anywhere]">{branch}</code>
      <span className="min-w-0 text-xs text-(--text-secondary) [overflow-wrap:anywhere]">
        {detail}
      </span>
    </div>
  ))
}

/**
 * A project's first branch clean-up, under "Delete merged branches" in its
 * delivery settings: what will be deleted, what stays and why, and the one
 * confirmation. Later only why the clean-up is paused, when it is. Native peer: `native/compound/settings/BranchCleanUpCard`.
 */
export default function BranchCleanUpCard({
  view,
  saving,
  onConfirm,
  onTurnOff,
  onRetry,
  initialKeptOpen = false,
}: BranchCleanUpCardProps) {
  const [keptOpen, setKeptOpen] = useState(initialKeptOpen)
  if (view.kind === 'paused') {
    return (
      <Alert>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="min-w-0 flex-1 basis-56 [overflow-wrap:anywhere]">{view.problem}</span>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            loading={view.retrying}
            onClick={onRetry}
          >
            {BRANCH_CLEAN_UP_COPY.retry}
          </Button>
        </div>
      </Alert>
    )
  }
  if (view.kind === 'done') {
    const said = (
      <div role="status" className="text-sm font-medium text-(--status-done-soft-fg)">
        {view.text}
      </div>
    )
    if (view.kept.length === 0) return said
    return (
      <div className={CARD} role="region" aria-label={BRANCH_CLEAN_UP_COPY.title}>
        <div className="px-3 py-2.5">{said}</div>
        <div className={`${ROW} text-xs font-medium text-(--text-secondary)`}>
          {BRANCH_CLEAN_UP_COPY.kept}
        </div>
        <BranchRows rows={view.kept} />
      </div>
    )
  }
  const { confirm } = view
  return (
    <div className={CARD} role="region" aria-label={BRANCH_CLEAN_UP_COPY.title}>
      <div className="flex flex-col px-3 py-2.5">
        <span className="font-semibold">{BRANCH_CLEAN_UP_COPY.title}</span>
        <span className="text-xs text-(--text-secondary)">{BRANCH_CLEAN_UP_COPY.intro}</span>
      </div>
      {view.note ? (
        <div role="status" className={`${ROW} text-(--text-secondary)`}>
          {view.note}
        </div>
      ) : null}
      <BranchRows rows={view.remove} />
      {view.keep.length > 0 ? (
        <div className={ROW}>
          <Button
            type="button"
            variant="link"
            size="sm"
            className="min-h-0! p-0!"
            aria-expanded={keptOpen}
            onClick={() => setKeptOpen((open) => !open)}
          >
            {branchCleanUpKeptLabel(view.keep.length, keptOpen)}
          </Button>
        </div>
      ) : null}
      {keptOpen ? <BranchRows rows={view.keep} /> : null}
      {view.problem ? (
        <div className={ROW}>
          <Alert className="[overflow-wrap:anywhere]">{view.problem}</Alert>
        </div>
      ) : null}
      <div className={`${ROW} flex flex-wrap items-center justify-end gap-2`}>
        <Button type="button" variant="secondary" size="sm" disabled={saving} onClick={onTurnOff}>
          {BRANCH_CLEAN_UP_COPY.turnOff}
        </Button>
        {view.canRetry ? (
          <Button type="button" size="sm" onClick={onRetry}>
            {BRANCH_CLEAN_UP_COPY.retry}
          </Button>
        ) : null}
        {confirm ? (
          <Button
            type="button"
            size="sm"
            disabled={saving}
            onClick={() => onConfirm(confirm.branches)}
          >
            {confirm.label}
          </Button>
        ) : null}
      </div>
    </div>
  )
}
