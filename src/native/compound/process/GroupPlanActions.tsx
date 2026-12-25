import type { ReactNode } from 'react'
import { Pressable, Text, View } from 'react-native'

import { useAskedAction, type GroupPlanAction, type GroupPlanActionView } from '../../../headless'
import { nativeRadii } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'

export type GroupPlanActionsProps = {
  actions: GroupPlanActionView[]
  onAction: (action: GroupPlanAction) => void
  /** The action whose question shows open at first, as a press would open it. */
  initialConfirm?: GroupPlanAction
  /** At the end of a row that wraps: the buttons to its right, a question on a line of its own. */
  inRow?: boolean
  /** In a row: what sits before the buttons, kept in place while a question is open. */
  beside?: ReactNode
}

/** Native peer of the web `GroupPlanActions`. */
export default function GroupPlanActions({
  actions,
  onAction,
  initialConfirm,
  inRow = false,
  beside,
}: GroupPlanActionsProps) {
  const { theme, status } = useNativeTheme()
  const { asking, ask } = useAskedAction(actions, initialConfirm)
  if (actions.length === 0) return null
  if (asking?.confirm) {
    const { confirm } = asking
    const go = asking.action === 'run-approved'
    return (
      <>
        {beside ? <View style={{ marginLeft: 'auto' }}>{beside}</View> : null}
        <View style={{ gap: 6, ...(inRow ? { flexBasis: '100%' as const } : {}) }}>
          <Text style={{ fontSize: 12.5, color: theme.text.primary }}>{confirm.question}</Text>
          {confirm.lists.map((list) => (
            <Text key={list.label} style={{ fontSize: 12, color: theme.text.primary }}>
              <Text style={{ color: theme.text.muted }}>{list.label}: </Text>
              {list.names.join(', ')}
            </Text>
          ))}
          {confirm.note ? (
            <Text style={{ fontSize: 12, color: theme.text.primary }}>{confirm.note}</Text>
          ) : null}
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                ask(undefined)
                onAction(asking.action)
              }}
              style={{
                borderRadius: nativeRadii[2],
                paddingHorizontal: 10,
                paddingVertical: 4,
                backgroundColor: go ? theme.accent.primary : status.stuck.softBg,
                borderColor: go ? theme.accent.primary : status.stuck.softBorder,
                borderWidth: 1,
              }}
            >
              <Text
                style={{
                  fontSize: 12.5,
                  fontWeight: '500',
                  color: go ? theme.text.onAccent : status.stuck.softFg,
                }}
              >
                {confirm.confirm}
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => ask(undefined)}
              style={{ paddingHorizontal: 8, paddingVertical: 4 }}
            >
              <Text style={{ fontSize: 12.5, color: theme.text.secondary }}>{confirm.cancel}</Text>
            </Pressable>
          </View>
        </View>
      </>
    )
  }
  return (
    <View
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 8,
        ...(inRow ? { marginLeft: 'auto' as const } : {}),
      }}
    >
      {beside}
      {actions.map((a) => (
        <Pressable
          key={a.action}
          accessibilityRole="button"
          accessibilityState={{ disabled: a.disabled, busy: a.pending }}
          disabled={a.disabled}
          onPress={() => (a.confirm ? ask(a.action) : onAction(a.action))}
          style={{
            borderRadius: nativeRadii[2],
            paddingHorizontal: 12,
            paddingVertical: 5,
            opacity: a.disabled && !a.pending ? 0.5 : 1,
            borderColor: theme.border.default,
            borderWidth: 1,
          }}
        >
          <Text style={{ fontSize: 12.5, fontWeight: '500', color: theme.text.primary }}>
            {a.label}
          </Text>
        </Pressable>
      ))}
    </View>
  )
}
