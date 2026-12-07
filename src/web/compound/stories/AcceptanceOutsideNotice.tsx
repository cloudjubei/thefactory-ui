import type { AcceptanceOutsideLine } from 'thefactory-tools/types'

import { useAcceptanceOutsideRows } from '../../../headless'
import AcceptanceOutsideMark from './AcceptanceOutsideMark'

export type AcceptanceOutsideNoticeProps = {
  /** The feature's acceptance points another project owns (`Feature.acceptanceOutside`). */
  lines: readonly AcceptanceOutsideLine[] | undefined
  className?: string
}

/**
 * A warning under a feature's acceptance for each point another project owns:
 * the point, and "Belongs to <project>" — that project's story proves it, not
 * this feature. Nothing when every point is the feature's own.
 */
export default function AcceptanceOutsideNotice({
  lines,
  className,
}: AcceptanceOutsideNoticeProps) {
  const rows = useAcceptanceOutsideRows(lines)
  if (rows.length === 0) return null
  return (
    <ul className={`m-0 flex list-none flex-col gap-1.5 p-0 ${className ?? ''}`}>
      {rows.map((row) => (
        <li key={row.key}>
          <AcceptanceOutsideMark row={row} withLine />
        </li>
      ))}
    </ul>
  )
}
