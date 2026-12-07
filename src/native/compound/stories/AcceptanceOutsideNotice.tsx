import { View } from 'react-native'
import type { AcceptanceOutsideLine } from 'thefactory-tools/types'

import { useAcceptanceOutsideRows } from '../../../headless'
import AcceptanceOutsideMark from './AcceptanceOutsideMark'

export interface AcceptanceOutsideNoticeProps {
  /** The feature's acceptance points another project owns (`Feature.acceptanceOutside`). */
  lines: readonly AcceptanceOutsideLine[] | undefined
}

/**
 * Native peer of web's `AcceptanceOutsideNotice`: a warning under a feature's
 * acceptance for each point another project owns — the point, and "Belongs to
 * <project>". Nothing when every point is the feature's own.
 */
export default function AcceptanceOutsideNotice({ lines }: AcceptanceOutsideNoticeProps) {
  const rows = useAcceptanceOutsideRows(lines)
  if (rows.length === 0) return null
  return (
    <View style={{ gap: 6 }}>
      {rows.map((row) => (
        <AcceptanceOutsideMark key={row.key} row={row} withLine />
      ))}
    </View>
  )
}
