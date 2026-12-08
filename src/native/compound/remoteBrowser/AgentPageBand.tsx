import { Text, View } from 'react-native'
import { agentPageCaption } from '../../../headless/utils/remoteBrowserAgent'
import { REMOTE_BROWSER_AGENT_TEXT } from '../../../headless/utils/remoteBrowserConstants'
import type {
  RemoteBrowserAgentActivity,
  RemoteBrowserSession,
} from '../../../headless/utils/remoteBrowserTypes'
import { shortAddress } from '../../../headless/utils/webAddress'
import { nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { IconClose } from '../../icons'
import { Button } from '../../primitives/Button'
import IconButton from '../../primitives/IconButton'

export type AgentPageBandProps = {
  /** The page the chat's agent uses. */
  page: RemoteBrowserSession
  /** The agent drives its page now, from `useAgentDriving`; otherwise its page is only left open. */
  working: boolean
  /** What the agent is doing, from `useRemoteBrowser`; a step on another page says nothing here. */
  activity?: RemoteBrowserAgentActivity | null
  /** Shows the page; left out while it shows. */
  onWatch?: () => void
  /** Closes the agent's page; offered once the agent is no longer at work. */
  onClose?: () => void
}

/**
 * A band right above the composer for the chat's agent's page: while it works, that it uses a page,
 * where and what it is doing now; once done with the page still open, a quiet band with Close.
 * Watch either way. Native peer of web's `AgentPageBand`.
 */
export default function AgentPageBand({
  page,
  working,
  activity,
  onWatch,
  onClose,
}: AgentPageBandProps) {
  const { theme, status } = useNativeTheme()
  const caption = working ? agentPageCaption(page, activity) : null
  const title = working ? REMOTE_BROWSER_AGENT_TEXT.usingPage : REMOTE_BROWSER_AGENT_TEXT.pageOpen
  return (
    <View
      accessibilityLabel={title}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        minHeight: 52,
        gap: nativeSpace[3],
        borderTopWidth: 2,
        borderTopColor: working ? status.running.bg : theme.border.default,
        backgroundColor: working ? status.running.softBg : theme.surface.muted,
        paddingHorizontal: nativeSpace[4],
        paddingVertical: nativeSpace[2],
      }}
    >
      {working ? (
        <View
          testID="agent-live"
          style={{
            width: 8,
            height: 8,
            borderRadius: 4,
            backgroundColor: status.running.bg,
            borderWidth: 2,
            borderColor: status.running.softBorder,
          }}
        />
      ) : null}
      <View style={{ flex: 1, minWidth: 0, justifyContent: 'center' }}>
        <Text numberOfLines={1} style={{ fontSize: 13, color: theme.text.secondary }}>
          <Text
            style={{
              fontWeight: '600',
              color: working ? status.running.softFg : theme.text.primary,
            }}
          >
            {title}
          </Text>
          {` · ${shortAddress(page.url)}`}
        </Text>
        {caption ? (
          <Text
            testID="agent-caption"
            numberOfLines={1}
            style={{ fontSize: 12, color: theme.text.secondary }}
          >
            {caption}
          </Text>
        ) : null}
      </View>
      {onWatch ? (
        <Button
          variant="secondary"
          size="sm"
          accessibilityLabel={REMOTE_BROWSER_AGENT_TEXT.watchLabel}
          onPress={onWatch}
        >
          {REMOTE_BROWSER_AGENT_TEXT.watch}
        </Button>
      ) : null}
      {!working && onClose ? (
        <IconButton accessibilityLabel={REMOTE_BROWSER_AGENT_TEXT.closeLabel} onPress={onClose}>
          <IconClose size={16} color={theme.text.secondary} />
        </IconButton>
      ) : null}
    </View>
  )
}
