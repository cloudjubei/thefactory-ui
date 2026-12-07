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
import { Button } from '../../primitives/Button'

export type AgentPageBandProps = {
  /** The page the chat's agent uses. */
  page: RemoteBrowserSession
  /** What the agent is doing, from `useRemoteBrowser`; a step on another page says nothing here. */
  activity?: RemoteBrowserAgentActivity | null
  /** Shows the page; left out while it shows. */
  onWatch?: () => void
}

/**
 * A band right above the composer while the chat's agent uses a page: that it does, where, what it
 * is doing now, and Watch. Native peer of web's `AgentPageBand`.
 */
export default function AgentPageBand({ page, activity, onWatch }: AgentPageBandProps) {
  const { theme, status } = useNativeTheme()
  const caption = agentPageCaption(page, activity)
  return (
    <View
      accessibilityLabel={REMOTE_BROWSER_AGENT_TEXT.usingPage}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        minHeight: 52,
        gap: nativeSpace[3],
        borderTopWidth: 2,
        borderTopColor: status.running.bg,
        backgroundColor: status.running.softBg,
        paddingHorizontal: nativeSpace[4],
        paddingVertical: nativeSpace[2],
      }}
    >
      <View
        style={{
          width: 8,
          height: 8,
          borderRadius: 4,
          backgroundColor: status.running.bg,
          borderWidth: 2,
          borderColor: status.running.softBorder,
        }}
      />
      <View style={{ flex: 1, minWidth: 0, justifyContent: 'center' }}>
        <Text numberOfLines={1} style={{ fontSize: 13, color: theme.text.secondary }}>
          <Text style={{ fontWeight: '600', color: status.running.softFg }}>
            {REMOTE_BROWSER_AGENT_TEXT.usingPage}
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
    </View>
  )
}
