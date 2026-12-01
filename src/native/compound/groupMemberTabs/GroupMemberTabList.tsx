import type { ReactNode } from 'react'
import { Pressable, Text, View } from 'react-native'
import { GROUP_MEMBER_TAB_TEXT, type GroupMemberTabRow } from '../../../headless'
import Alert from '../../primitives/Alert'
import { Button } from '../../primitives/Button'
import Spinner from '../../primitives/Spinner'
import { nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { BranchChip } from '../BranchChip'

export interface GroupMemberTabListProps {
  rows: readonly GroupMemberTabRow[]
  loaded: boolean
  error?: string | undefined
  onRetry?: () => void
  /** Opens the member's own tab inside the group — the host pushes it. */
  onOpen: (projectId: string) => void
  /** The member's project icon. */
  iconOf?: (projectId: string) => ReactNode
}

/**
 * Native peer of web's `GroupMemberTabList`: a group's Files, Git or Knowledge
 * tab, each member with one line about it in this tab. A row pushes the
 * member's own tab, so Back returns here.
 */
export default function GroupMemberTabList({
  rows,
  loaded,
  error,
  onRetry,
  onOpen,
  iconOf,
}: GroupMemberTabListProps) {
  const { theme, status } = useNativeTheme()
  const toneColor: Record<GroupMemberTabRow['tone'], string> = {
    neutral: theme.text.secondary,
    attention: status.working.softFg,
    muted: theme.text.muted,
  }
  if (error && rows.length === 0) {
    return (
      <View style={{ padding: nativeSpace[4], gap: nativeSpace[3] }}>
        <Alert variant="error">{error}</Alert>
        {onRetry ? (
          <Button variant="secondary" onPress={onRetry}>
            {GROUP_MEMBER_TAB_TEXT.retry}
          </Button>
        ) : null}
      </View>
    )
  }
  if (!loaded && rows.length === 0) {
    return (
      <View style={{ padding: nativeSpace[8], alignItems: 'center' }}>
        <Spinner size={16} label={GROUP_MEMBER_TAB_TEXT.loading} />
      </View>
    )
  }
  if (rows.length === 0) {
    return (
      <Text
        style={{
          padding: nativeSpace[8],
          textAlign: 'center',
          fontSize: 13,
          color: theme.text.secondary,
        }}
      >
        {GROUP_MEMBER_TAB_TEXT.empty}
      </Text>
    )
  }
  return (
    <View style={{ paddingHorizontal: nativeSpace[4] }}>
      {rows.map((row) => (
        <Pressable
          key={row.projectId}
          accessibilityRole="button"
          accessibilityLabel={row.title}
          onPress={() => onOpen(row.projectId)}
          style={({ pressed }) => ({
            flexDirection: 'row',
            alignItems: 'center',
            gap: nativeSpace[3],
            paddingVertical: nativeSpace[4],
            borderBottomWidth: 1,
            borderBottomColor: theme.border.subtle,
            backgroundColor: pressed ? theme.surface.muted : 'transparent',
          })}
        >
          {iconOf ? (
            <View style={{ width: 22, alignItems: 'center' }}>{iconOf(row.projectId)}</View>
          ) : null}
          <View style={{ flex: 1, minWidth: 0, gap: nativeSpace[1] }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: nativeSpace[2] }}>
              <Text
                numberOfLines={1}
                style={{
                  flexShrink: 1,
                  fontSize: 14,
                  fontWeight: '500',
                  color: theme.text.primary,
                }}
              >
                {row.title}
              </Text>
              {row.branch ? <BranchChip type="current" label={row.branch} /> : null}
            </View>
            <Text numberOfLines={2} style={{ fontSize: 12.5, color: toneColor[row.tone] }}>
              {row.detail}
            </Text>
          </View>
        </Pressable>
      ))}
    </View>
  )
}
