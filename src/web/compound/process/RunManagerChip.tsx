import type { ProcessRunManagerView } from '../../../headless'

export type RunManagerChipProps = {
  view: ProcessRunManagerView
}

/** The run's manager in its head, read-only: "Manager · model", how far it goes and its limits on hover. */
export function RunManagerChip({ view }: RunManagerChipProps) {
  return (
    <span
      title={view.detail}
      className="inline-flex h-7 items-center gap-1.5 rounded-md border border-(--border-subtle) px-2 text-[11px] text-(--text-secondary)"
    >
      <span aria-hidden className="size-2 rounded-full bg-(--status-done-fg)" />
      {view.label}
    </span>
  )
}
