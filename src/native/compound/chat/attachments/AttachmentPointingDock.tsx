import { Text, View } from 'react-native'
import type { AttachmentPointing } from '../../../../headless/hooks/useAttachmentPointing'
import { useNativeTheme } from '../../../hooks/useNativeTheme'
import PointingDock, { PointingCloseButton, PointingLiveDot } from '../pointing/PointingDock'

export interface AttachmentPointingDockProps {
  pointing: AttachmentPointing
  /** `PDF · page 2 of 4`, or `Website · left landing-v2.html` once an HTML file's page left it. */
  where: string
  onClose: () => void
  noteCount?: number
  onShowChat?: () => void
}

/**
 * The pointing dock under a file on the phone: what is pointed at and where, the red Close, the
 * modes that kind of file offers and Chat · notes.
 */
export default function AttachmentPointingDock({
  pointing,
  where,
  onClose,
  noteCount = 0,
  onShowChat,
}: AttachmentPointingDockProps) {
  const { theme } = useNativeTheme()
  return (
    <PointingDock
      head={
        <>
          <PointingLiveDot />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text
              numberOfLines={1}
              style={{ fontSize: 14, fontWeight: '600', color: theme.accent.softFg }}
            >
              {pointing.title}
            </Text>
            <Text numberOfLines={1} style={{ fontSize: 12, color: theme.text.secondary }}>
              {where}
            </Text>
          </View>
        </>
      }
      end={<PointingCloseButton onPress={onClose} compact />}
      modes={pointing.modes}
      mode={pointing.mode}
      onModeChange={pointing.setMode}
      noteCount={noteCount}
      {...(onShowChat ? { onShowChat } : {})}
    />
  )
}
