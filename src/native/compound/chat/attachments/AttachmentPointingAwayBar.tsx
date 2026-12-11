import { Text, View } from 'react-native'
import { ATTACHMENT_POINTING_TEXT } from '../../../../headless/utils/attachmentPointingConstants'
import { nativeSpace } from '../../../../tokens/native'
import { useNativeTheme } from '../../../hooks/useNativeTheme'
import { Button } from '../../../primitives/Button'
import { PointingLiveDot } from '../pointing/PointingDock'
import type { AttachmentPointingAway } from './attachmentViewerTypes'

export interface AttachmentPointingAwayBarProps {
  away: AttachmentPointingAway
}

/**
 * Over the composer while a file is still pointed at but its viewer is away (after Chat · notes):
 * what is pointed at, cut to one line, and Show file to go back to it.
 */
export default function AttachmentPointingAwayBar({ away }: AttachmentPointingAwayBarProps) {
  const { theme } = useNativeTheme()
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: nativeSpace[3],
        paddingHorizontal: nativeSpace[4],
        paddingVertical: nativeSpace[2],
        borderTopWidth: 2,
        borderTopColor: theme.accent.primary,
        backgroundColor: theme.accent.softBg,
      }}
    >
      <PointingLiveDot />
      <Text
        numberOfLines={1}
        style={{ flex: 1, fontSize: 14, fontWeight: '600', color: theme.accent.softFg }}
      >
        {ATTACHMENT_POINTING_TEXT.pointingAt(away.attachment.title)}
      </Text>
      <Button
        size="sm"
        variant="secondary"
        accessibilityLabel={ATTACHMENT_POINTING_TEXT.showFile}
        onPress={away.onShowFile}
      >
        {ATTACHMENT_POINTING_TEXT.showFile}
      </Button>
    </View>
  )
}
