import { Text, View } from 'react-native'
import { REMOTE_BROWSER_TEXT, type RemoteBrowserLocalAddress } from '../../../headless'
import { nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { Button } from '../../primitives/Button'

export interface RemoteBrowserLocalAddressBarProps {
  asked: RemoteBrowserLocalAddress
  /** Left out where nothing can be allowed: only Cancel. */
  onAllow?: () => void
  onCancel: () => void
}

/**
 * Under the address, before a local address opens: one line saying it is local and opens freely
 * once allowed, "Allow this local address" and Cancel under it. Native peer of web's
 * `RemoteBrowserLocalAddressBar`.
 */
export default function RemoteBrowserLocalAddressBar({
  asked,
  onAllow,
  onCancel,
}: RemoteBrowserLocalAddressBarProps) {
  const { theme } = useNativeTheme()
  return (
    <View
      accessibilityRole="alert"
      style={{
        gap: nativeSpace[2],
        paddingHorizontal: nativeSpace[3],
        paddingVertical: nativeSpace[2],
        borderBottomWidth: 1,
        borderBottomColor: theme.border.subtle,
        backgroundColor: theme.accent.softBg,
      }}
    >
      <Text style={{ fontSize: 13, color: theme.accent.softFg }}>
        {REMOTE_BROWSER_TEXT.localAddress(asked.host)}
      </Text>
      <View style={{ flexDirection: 'row', gap: nativeSpace[2] }}>
        {onAllow ? (
          <Button variant="secondary" size="sm" onPress={onAllow}>
            {REMOTE_BROWSER_TEXT.allowLocalAddress}
          </Button>
        ) : null}
        <Button variant="secondary" size="sm" onPress={onCancel}>
          {REMOTE_BROWSER_TEXT.cancel}
        </Button>
      </View>
    </View>
  )
}
