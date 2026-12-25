import { Text, View } from 'react-native'

import { GROUP_PLAN_COPY, type GroupPlanAction, type GroupPlanRemovedRow } from '../../../headless'
import { nativeRadii } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import GroupPlanActions from './GroupPlanActions'

export type GroupPlanRemovedLegsProps = {
  rows: GroupPlanRemovedRow[]
  /** Sends an action on a story: Bring back; no buttons when unset. */
  onAction?: (action: GroupPlanAction, legId: string) => void
}

/** Native peer of the web `GroupPlanRemovedLegs`. */
export default function GroupPlanRemovedLegs({ rows, onAction }: GroupPlanRemovedLegsProps) {
  const { theme } = useNativeTheme()
  if (rows.length === 0) return null
  return (
    <View style={{ gap: 6 }} testID="group-plan-removed">
      <Text style={{ fontSize: 11.5, fontWeight: '500', color: theme.text.muted }}>
        {GROUP_PLAN_COPY.removed}
      </Text>
      {rows.map((row) => (
        <View
          key={row.legId}
          testID={`group-plan-removed-${row.reason}`}
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: 8,
            paddingHorizontal: 10,
            paddingVertical: 6,
            borderRadius: nativeRadii[2],
            borderWidth: 1,
            borderStyle: 'dashed',
            borderColor: theme.border.subtle,
          }}
        >
          <Text
            style={{
              fontSize: 11,
              fontWeight: '500',
              color: theme.text.secondary,
              backgroundColor: theme.surface.raised,
              borderRadius: nativeRadii.round,
              paddingHorizontal: 8,
              paddingVertical: 1,
              overflow: 'hidden',
            }}
          >
            {row.projectName}
          </Text>
          <Text
            style={{
              fontSize: 12.5,
              color: theme.text.secondary,
              textDecorationLine: 'line-through',
            }}
          >
            {row.title}
          </Text>
          <Text style={{ fontSize: 12, color: theme.text.muted }}>{row.line}</Text>
          {onAction && row.actions.length > 0 ? (
            <GroupPlanActions
              actions={row.actions}
              onAction={(action) => onAction(action, row.legId)}
              inRow
            />
          ) : null}
        </View>
      ))}
    </View>
  )
}
