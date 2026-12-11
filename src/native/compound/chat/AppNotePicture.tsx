import { useState } from 'react'
import { Image, Text, View } from 'react-native'
import { appNotePictureFit, appNotePictureRoom } from '../../../headless/utils/appNotePicture'
import { APP_NOTE_PICTURE_BORDER_PX } from '../../../headless/utils/appNotesConstants'
import type { AppNoteRow } from '../../../headless/utils/appNotesTypes'
import { useNativeTheme } from '../../hooks/useNativeTheme'

export interface AppNotePictureProps {
  row: AppNoteRow
  /** The note's screenshot, as the host reads chat attachments. */
  source?: { uri: string; headers?: Record<string, string> }
  size?: 'row' | 'small'
}

const SIZE = { row: { width: 52, height: 38 }, small: { width: 44, height: 28 } } as const

const ROOM = {
  row: appNotePictureRoom(SIZE.row, APP_NOTE_PICTURE_BORDER_PX),
  small: appNotePictureRoom(SIZE.small, APP_NOTE_PICTURE_BORDER_PX),
} as const

const RESIZE = { readable: 'cover', whole: 'contain' } as const

/**
 * What a note points at: its screenshot, or the element's words, or an area's dashed outline. A
 * large or tall screenshot of an app shows its top-left part at a readable scale; a picture of an
 * attached file (a crop, a frame, a page area) shows whole, centred. Native peer of web's `AppNotePicture`.
 */
export default function AppNotePicture({ row, source, size = 'row' }: AppNotePictureProps) {
  const { theme } = useNativeTheme()
  const [natural, setNatural] = useState<{ uri: string; width: number; height: number } | null>(
    null,
  )
  const drawn =
    source && natural?.uri === source.uri
      ? appNotePictureFit(natural, ROOM[size], row.pictureFit)
      : null
  return (
    <View
      testID="app-note-picture"
      style={{
        ...SIZE[size],
        borderRadius: 6,
        borderWidth: APP_NOTE_PICTURE_BORDER_PX,
        borderColor: theme.border.subtle,
        backgroundColor: theme.surface.muted,
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
      }}
    >
      {source ? (
        <Image
          source={source}
          onLoad={(event) => {
            const loaded = (event.nativeEvent as { source?: { width: number; height: number } })
              .source
            const keep = (width: number, height: number) =>
              setNatural({ uri: source.uri, width, height })
            if (loaded?.width && loaded.height) keep(loaded.width, loaded.height)
            else Image.getSize(source.uri, keep, () => {})
          }}
          resizeMode={RESIZE[row.pictureFit]}
          style={drawn ? { position: 'absolute', ...drawn } : { width: '100%', height: '100%' }}
        />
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
