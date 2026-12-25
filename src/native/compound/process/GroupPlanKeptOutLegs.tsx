import { Pressable, Text, View } from 'react-native'

import { GROUP_PLAN_COPY, type GroupPlanAction, type GroupPlanKeptOutRow } from '../../../headless'
import { nativeRadii } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import GroupPlanActions from './GroupPlanActions'

export type GroupPlanKeptOutLegsProps = {
  rows: GroupPlanKeptOutRow[]
  /** Sends an action on a story; no buttons when unset. */
  onAction?: (action: GroupPlanAction, legId: string) => void
  /** Opens the run the group follows for a story. */
  onOpenRun?: (runId: string, projectId: string) => void
  /** The action whose question shows open at first, on its story, as a press would open it. */
  initialConfirm?: { action: GroupPlanAction; legId?: string }
}

/** Native peer of the web `GroupPlanKeptOutLegs`. */
export default function GroupPlanKeptOutLegs({
  rows,
  onAction,
  onOpenRun,
  initialConfirm,
}: GroupPlanKeptOutLegsProps) {
  const { theme } = useNativeTheme()
  if (rows.length === 0) return null
  return (
    <View style={{ gap: 6 }} testID="group-plan-kept-out">
      <Text style={{ fontSize: 11.5, fontWeight: '500', color: theme.text.muted }}>
        {GROUP_PLAN_COPY.keptOut}
      </Text>
      {rows.map(({ legId, projectName, title, reason, line, openRun, actions }) => {
        const link =
          openRun && onOpenRun ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => onOpenRun(openRun.runId, openRun.projectId)}
            >
              <Text
                style={{
                  fontSize: 11.5,
                  color: theme.text.secondary,
                  textDecorationLine: 'underline',
                }}
              >
                {GROUP_PLAN_COPY.openItsRun}
              </Text>
            </Pressable>
          ) : null
        return (
          <View
            key={legId}
            testID={`group-plan-kept-out-${reason}`}
            style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: 8,
              paddingHorizontal: 10,
              paddingVertical: 6,
              borderRadius: nativeRadii[2],
              borderWidth: 1,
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
              {projectName}
            </Text>
            <Text style={{ fontSize: 12.5, fontWeight: '500', color: theme.text.primary }}>
              {title}
            </Text>
            <Text style={{ fontSize: 12, color: theme.text.muted }}>{line}</Text>
            {onAction && actions.length > 0 ? (
              <GroupPlanActions
                actions={actions}
                onAction={(action) => onAction(action, legId)}
                inRow
                {...(link ? { beside: link } : {})}
                {...(initialConfirm?.legId === legId
                  ? { initialConfirm: initialConfirm.action }
                  : {})}
              />
            ) : link ? (
              <View style={{ marginLeft: 'auto' }}>{link}</View>
            ) : null}
          </View>
        )
      })}
    </View>
  )
}
