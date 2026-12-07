import { Text, View } from 'react-native'

import type { AcceptanceOutsideRow } from '../../../headless'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import WarningChip from './WarningChip'

export interface AcceptanceOutsideMarkProps {
  row: AcceptanceOutsideRow
  /** Say the point itself above who it belongs to — where it is not shown beside it already. */
  withLine?: boolean
}

/** Native peer of web's `AcceptanceOutsideMark`: a warning marker and "Belongs to <project>". */
export default function AcceptanceOutsideMark({ row, withLine }: AcceptanceOutsideMarkProps) {
  const { theme, status } = useNativeTheme()
  return (
    <View
      accessibilityLabel={withLine ? `${row.line} ${row.label}` : row.label}
      style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 6 }}
    >
      <View style={{ marginTop: 1 }}>
        <WarningChip title={row.hint} tooltip={row.hint} />
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        {withLine ? (
          <Text style={{ fontSize: 12, color: theme.text.secondary }}>{row.line}</Text>
        ) : null}
        <Text style={{ fontSize: 12, fontWeight: '500', color: status.working.softFg }}>
          {row.label}
        </Text>
      </View>
    </View>
  )
}
