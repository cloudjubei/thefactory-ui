import {
  GROUP_REFERENCE_ONLY_COPY as COPY,
  useGroupReferenceOnly,
  type GroupReferenceOnlyRow,
} from '../../../headless'
import { Button } from '../../primitives/Button'
import { Switch } from '../../primitives/Switch'

export type GroupReferenceOnlyPanelProps = {
  rows: readonly GroupReferenceOnlyRow[]
  error: string | null
  onToggle: (projectId: string, referenceOnly: boolean) => void
  onRetry: () => void
}

/**
 * The group's projects in Settings → Group, each with its Reference only
 * switch: agents read such a project but never change it in this group. A
 * switch changes at once; a failed save says which and offers Try again.
 */
export function GroupReferenceOnlyPanel({
  rows,
  error,
  onToggle,
  onRetry,
}: GroupReferenceOnlyPanelProps) {
  return (
    <section aria-label={COPY.heading} className="flex max-w-2xl min-w-0 flex-col gap-3">
      <div className="flex min-w-0 flex-col gap-1">
        <h3 className="m-0 text-base font-semibold">{COPY.heading}</h3>
        <p className="m-0 text-sm text-(--text-secondary)">{COPY.intro}</p>
      </div>
      {rows.length > 0 ? (
        <ul className="m-0 list-none rounded-md border border-(--border-subtle) bg-(--surface-raised) p-0">
          {rows.map((row) => (
            <li
              key={row.projectId}
              className="flex items-center gap-3 border-t border-(--border-subtle) px-3 py-2.5 first:border-t-0"
            >
              <span className="min-w-0 flex-1 truncate text-sm font-medium">{row.title}</span>
              <Switch
                checked={row.referenceOnly}
                onCheckedChange={(on) => onToggle(row.projectId, on)}
                label={COPY.label}
                ariaLabel={COPY.switchLabel(row.title)}
              />
            </li>
          ))}
        </ul>
      ) : null}
      {error ? (
        <div role="alert" className="flex flex-wrap items-center gap-2.5 text-[13px]">
          <span className="text-(--status-stuck-soft-fg)">{error}</span>
          <Button size="sm" variant="link" onClick={onRetry}>
            {COPY.tryAgain}
          </Button>
        </div>
      ) : null}
    </section>
  )
}

/** {@link GroupReferenceOnlyPanel} on the group's own projects, saved on the group. */
export default function GroupReferenceOnlySettings({ groupId }: { groupId: string }) {
  const { rows, error, toggle, retry } = useGroupReferenceOnly(groupId)
  return <GroupReferenceOnlyPanel rows={rows} error={error} onToggle={toggle} onRetry={retry} />
}
