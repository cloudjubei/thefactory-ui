import { Text, View } from 'react-native'

import { useProcessDelivery, type ProcessSignOffBaseRow } from '../../../headless'
import { nativeRadii, nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import Alert from '../../primitives/Alert'
import SignOffBaseNote from './signoff/SignOffBaseNote'

export interface RunSignoffBaseCardProps {
  rows: readonly ProcessSignOffBaseRow[]
  error?: string | null
  /** Bring a run's base in; no button without it. */
  onBringIn?: (runId: string) => void
  /** Bring in what was pushed to a run's pull request since publish; no button without it. */
  onBringInPushed?: (runId: string) => void
}

/** Each repo's base standing at a run's sign-off: names the repo only when there are several. */
export function RunSignoffBaseCard({
  rows,
  error,
  onBringIn,
  onBringInPushed,
}: RunSignoffBaseCardProps) {
  const { theme } = useNativeTheme()
  if (rows.length === 0) return null
  return (
    <View
      style={{
        gap: nativeSpace[2],
        paddingHorizontal: nativeSpace[3],
        paddingVertical: nativeSpace[2],
        borderRadius: nativeRadii[3],
        borderWidth: 1,
        borderColor: theme.border.subtle,
        backgroundColor: theme.surface.raised,
      }}
    >
      {rows.map((row) => (
        <View key={row.runId} style={{ gap: 4 }}>
          {rows.length > 1 ? (
            <Text style={{ fontSize: 13, fontWeight: '600', color: theme.text.primary }}>
              {row.name}
            </Text>
          ) : null}
          <SignOffBaseNote
            view={row.base}
            {...(onBringIn ? { onBringIn: () => onBringIn(row.runId) } : {})}
            {...(onBringInPushed ? { onBringInPushed: () => onBringInPushed(row.runId) } : {})}
          />
        </View>
      ))}
      {error ? <Alert variant="error">{error}</Alert> : null}
    </View>
  )
}

export interface RunSignoffBaseProps {
  runId: string
  /** The run's park, so a new stop reads the standing again. */
  parkedAt: number | undefined
}

/** Where a run's branch under review stands against its base at its sign-off, with "Bring in <base>" while it conflicts and "Bring them in" for commits pushed since publish. */
export default function RunSignoffBase({ runId, parkedAt }: RunSignoffBaseProps) {
  const delivery = useProcessDelivery({ kind: 'run', runId }, parkedAt)
  return (
    <RunSignoffBaseCard
      rows={delivery.signOffBase}
      error={delivery.actionError}
      onBringIn={(id) => void delivery.resolveBase(id)}
      onBringInPushed={(id) => void delivery.bringInPushed(id)}
    />
  )
}
