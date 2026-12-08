import { Text, View } from 'react-native'
import {
  GROUP_TICKET_TABS_TEXT as TEXT,
  useGroupTicketTabsProposal,
  type GroupTicketTabsSuggestionView,
} from '../../../headless'
import { nativeRadii, nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import Alert from '../../primitives/Alert'
import { Button } from '../../primitives/Button'

export type GroupTicketTabsSuggestionCardProps = {
  view: GroupTicketTabsSuggestionView
  /** A line above the board's name, e.g. asking whether to set them up. */
  ask?: string
  cancelLabel?: string
  onAccept: () => void
  onCancel: () => void
}

/** Native peer of web's `GroupTicketTabsSuggestionCard`: tabs suggested from the board, looked over before anything changes. */
export function GroupTicketTabsSuggestionCard({
  view,
  ask,
  cancelLabel = TEXT.cancel,
  onAccept,
  onCancel,
}: GroupTicketTabsSuggestionCardProps) {
  const { theme } = useNativeTheme()
  if (view.kind === 'reading') {
    return <Text style={{ fontSize: 13, color: theme.text.secondary }}>{view.line}</Text>
  }
  if (view.kind === 'failed') {
    return (
      <Alert variant="error" onDismiss={onCancel}>
        {view.error}
      </Alert>
    )
  }
  return (
    <View
      accessibilityLabel={view.heading}
      style={{
        gap: nativeSpace[2],
        borderRadius: nativeRadii[3],
        borderWidth: 1,
        borderColor: theme.accent.primary,
        backgroundColor: theme.accent.softBg,
        padding: nativeSpace[3],
      }}
    >
      <View style={{ gap: 2 }}>
        {ask ? (
          <Text style={{ fontSize: 14, fontWeight: '600', color: theme.text.primary }}>{ask}</Text>
        ) : null}
        <Text style={{ fontSize: 13, fontWeight: '500', color: theme.text.primary }}>
          {view.heading}
        </Text>
        <Text style={{ fontSize: 12, color: theme.text.secondary }}>{view.intro}</Text>
      </View>
      <View
        style={{
          borderRadius: nativeRadii[2],
          borderWidth: 1,
          borderColor: theme.border.subtle,
          backgroundColor: theme.surface.raised,
          overflow: 'hidden',
        }}
      >
        {view.rows.map((row, at) => (
          <View
            key={row.id}
            style={{
              paddingHorizontal: 10,
              paddingVertical: 6,
              borderTopWidth: at > 0 ? 1 : 0,
              borderTopColor: theme.border.subtle,
            }}
          >
            <Text style={{ fontSize: 13, fontWeight: '500', color: theme.text.primary }}>
              {row.name}
            </Text>
            <Text numberOfLines={1} style={{ fontSize: 12, color: theme.text.muted }}>
              {row.summary}
            </Text>
          </View>
        ))}
      </View>
      {view.replaces ? (
        <Text style={{ fontSize: 12, color: theme.text.secondary }}>{view.replaces}</Text>
      ) : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
        <Button size="sm" onPress={onAccept}>
          {TEXT.useSuggested}
        </Button>
        <Button size="sm" variant="ghost" onPress={onCancel}>
          {cancelLabel}
        </Button>
      </View>
    </View>
  )
}

export type GroupTicketTabsProposalProps = {
  groupId: string
  /** The group's ticket connection as saved: binding one, or another, proposes the board's tabs. */
  connectionId: string | undefined
}

/** Native peer of web's `GroupTicketTabsProposal`: the board's tabs proposed under a ticket connection just bound. */
export default function GroupTicketTabsProposal({
  groupId,
  connectionId,
}: GroupTicketTabsProposalProps) {
  const proposal = useGroupTicketTabsProposal(groupId, connectionId)
  if (!proposal.view) return null
  return (
    <GroupTicketTabsSuggestionCard
      view={proposal.view}
      ask={TEXT.proposalHeading}
      cancelLabel={TEXT.notNow}
      onAccept={proposal.accept}
      onCancel={proposal.dismiss}
    />
  )
}
