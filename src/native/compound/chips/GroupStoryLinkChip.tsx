import { Text } from 'react-native'
import { CHAT_MADE_TEXT } from '../../../headless/utils/chatMadeLinksConstants'
import { useChatActions } from '../../../headless/contexts/ChatActionsContext'
import { useOptionalProjectsGroups } from '../../../headless/contexts/ProjectsGroupsContext'
import { nativeRadii } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'

export type GroupStoryLinkChipProps = {
  groupId: string
  groupStoryId: string
  /** Its title, when the call that made it said; else the chip names its group. */
  title?: string
  /** Opens it. Defaults to the chat's way to a group story; without either a tap opens nothing. */
  onOpen?: (groupId: string, groupStoryId: string) => void
}

/**
 * Native peer of web's `GroupStoryLinkChip`: a group story inline in the text,
 * in the reference chips' look — "Group story" and its title, or its group's
 * name for a link that says no more — opening the group story on a tap.
 */
export default function GroupStoryLinkChip({
  groupId,
  groupStoryId,
  title,
  onOpen,
}: GroupStoryLinkChipProps) {
  const { theme } = useNativeTheme()
  const chatOpen = useChatActions()?.openGroupStory
  const groupName = useOptionalProjectsGroups()?.groups.find((g) => g.id === groupId)?.title
  const open = onOpen ?? chatOpen
  const name = title ?? groupName
  return (
    <Text
      accessibilityRole={open ? 'link' : 'text'}
      accessibilityLabel={
        open
          ? CHAT_MADE_TEXT.openGroupStory(name ?? groupStoryId)
          : [CHAT_MADE_TEXT.groupStory, name].filter(Boolean).join(' ')
      }
      {...(open ? { onPress: () => open(groupId, groupStoryId) } : {})}
      style={{
        fontSize: 13,
        color: open ? theme.accent.primary : theme.text.secondary,
        backgroundColor: theme.surface.muted,
        borderRadius: nativeRadii[2],
      }}
    >
      {` ${CHAT_MADE_TEXT.groupStory}`}
      {name ? <Text style={{ color: theme.text.primary }}>{` ${name}`}</Text> : null}{' '}
    </Text>
  )
}
