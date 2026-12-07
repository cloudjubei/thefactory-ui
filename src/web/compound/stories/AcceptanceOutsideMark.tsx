import type { AcceptanceOutsideRow } from '../../../headless'
import WarningChip from './WarningChip'

export type AcceptanceOutsideMarkProps = {
  row: AcceptanceOutsideRow
  /** Say the point itself above who it belongs to — where it is not shown beside it already. */
  withLine?: boolean
}

/** One acceptance point another project owns: a warning marker and "Belongs to <project>". */
export default function AcceptanceOutsideMark({ row, withLine }: AcceptanceOutsideMarkProps) {
  return (
    <span className="flex items-start gap-1.5 text-[12px]">
      <span className="mt-px shrink-0">
        <WarningChip title={row.hint} tooltip={row.hint} />
      </span>
      <span className="flex min-w-0 flex-col">
        {withLine ? <span className="text-(--text-secondary)">{row.line}</span> : null}
        <span className="font-medium text-(--status-working-soft-fg)">{row.label}</span>
      </span>
    </span>
  )
}
