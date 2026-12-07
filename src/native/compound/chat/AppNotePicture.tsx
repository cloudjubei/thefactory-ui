import { Image, Text, View } from 'react-native'
import type { AppNoteRow } from '../../../headless/utils/appNotesTypes'
import { useNativeTheme } from '../../hooks/useNativeTheme'

export interface AppNotePictureProps {
  row: AppNoteRow
  /** The note's screenshot, as the host reads chat attachments. */
  source?: { uri: string; headers?: Record<string, string> }
  size?: 'row' | 'small'
}

const SIZE = { row: { width: 52, height: 38 }, small: { width: 44, height: 28 } } as const

/** What a note points at: its screenshot, or the element's words, or an area's dashed outline. Native peer of web's `AppNotePicture`. */
export default function AppNotePicture({ row, source, size = 'row' }: AppNotePictureProps) {
  const { theme } = useNativeTheme()
  return (
    <View
      testID="app-note-picture"
      style={{
        ...SIZE[size],
        borderRadius: 6,
        borderWidth: 1,
        borderColor: theme.border.subtle,
        backgroundColor: theme.surface.muted,
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
      }}
    >
      {source ? (
        <Image source={source} style={{ width: '100%', height: '100%' }} />
      ) : row.pictureKind === 'area' ? (
        <View
          style={{
            width: '72%',
            height: '58%',
            borderWidth: 1.5,
            borderStyle: 'dashed',
            borderRadius: 3,
            borderColor: theme.accent.primary,
          }}
        />
      ) : (
        <Text
          numberOfLines={2}
          style={{
            fontSize: 8,
            textAlign: 'center',
            paddingHorizontal: 3,
            color: theme.text.secondary,
          }}
        >
          {row.pictureText}
        </Text>
      )}
    </View>
  )
}
