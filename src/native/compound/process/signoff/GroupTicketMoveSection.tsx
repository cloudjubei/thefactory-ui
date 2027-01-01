import { Text, View } from 'react-native'

import { GROUP_TICKET_MOVE_COPY as COPY } from '../../../../headless/utils/groupTicketMoveConstants'
import type { GroupTicketMoveRow } from '../../../../headless/utils/groupTicketMoveTypes'
import { useGroupTicketMove } from '../../../../headless/hooks/useGroupTicketMove'
import { useNativeTheme } from '../../../hooks/useNativeTheme'
import { Button } from '../../../primitives/Button'
import ToneBadge from '../../chips/ToneBadge'

export type GroupTicketMovePanelProps = {
  rows: readonly GroupTicketMoveRow[]
  retrying: boolean
  error: string | null
  onRetry: () => void
}

/**
 * The Ticket section under a finished group run's pull requests on a phone:
 * the same words as on the web, with Retry a full-width button.
 */
export function GroupTicketMovePanel({
  rows,
  retrying,
  error,
  onRetry,
}: GroupTicketMovePanelProps) {
  const { theme, status } = useNativeTheme()
  if (rows.length === 0) return null
  return (
    <View accessibilityLabel={COPY.heading} style={{ gap: 8 }}>
      <Text
        style={{
          fontSize: 11,
          fontWeight: '600',
          letterSpacing: 0.6,
          textTransform: 'uppercase',
          color: theme.text.muted,
        }}
      >
        {COPY.heading}
      </Text>
      {rows.map((row) => (
        <View key={row.key} style={{ gap: 6 }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
            <ToneBadge tone={row.badge.tone} label={row.badge.label} />
            <Text style={{ fontSize: 13, color: theme.text.primary }}>{row.line}</Text>
          </View>
          {row.reason ? (
            <Text style={{ fontSize: 13, color: theme.text.secondary }}>{row.reason}</Text>
          ) : null}
          {row.canRetry ? (
            <Button
              variant="secondary"
              disabled={retrying}
              onPress={onRetry}
              style={{ minHeight: 44 }}
            >
              {retrying ? COPY.moving : COPY.retry}
            </Button>
          ) : null}
        </View>
      ))}
      {error ? (
        <Text accessibilityRole="alert" style={{ fontSize: 13, color: status.stuck.softFg }}>
          {error}
        </Text>
      ) : null}
    </View>
  )
}

/** {@link GroupTicketMovePanel} on a group run's own ticket moves, read again as the run changes. */
export default function GroupTicketMoveSection({
  groupRunId,
  revision,
}: {
  groupRunId: string
  revision: unknown
}) {
  const { rows, retrying, error, retry } = useGroupTicketMove(groupRunId, revision)
  return <GroupTicketMovePanel rows={rows} retrying={retrying} error={error} onRetry={retry} />
}
