import { useEffect, useState } from 'react'
import { Image, View } from 'react-native'
import type { AttachmentPointing } from '../../../../headless/hooks/useAttachmentPointing'
import { useNativeTheme } from '../../../hooks/useNativeTheme'
import AttachmentPointedMedia from './AttachmentPointedMedia'
import { ATTACHMENT_VIEWER_GUTTER } from './attachmentViewerConstants'
import type { AttachmentDrawnNote, AttachmentImageSource } from './attachmentViewerTypes'
import { attachmentContainSize } from './attachmentViewerUtils'

export interface AttachmentImageBodyProps {
  pointing: AttachmentPointing
  source: AttachmentImageSource
  drawn: readonly AttachmentDrawnNote[]
  /** The picture's own size once read, for the bar's where line. */
  onNaturalSize?: (size: { width: number; height: number }) => void
}

type Size = { width: number; height: number }

/**
 * An image as large as the screen allows, with its notes drawn in its own pixels; in Mark a drag
 * marks an area, in Capture a drag crops it and a press takes the whole picture.
 */
export default function AttachmentImageBody({
  pointing,
  source,
  drawn,
  onNaturalSize,
}: AttachmentImageBodyProps) {
  const { theme } = useNativeTheme()
  const [room, setRoom] = useState<Size>({ width: 0, height: 0 })
  const [natural, setNatural] = useState<Size | null>(null)
  useEffect(() => {
    let live = true
    Image.getSize(
      source.uri,
      (width, height) => {
        if (!live) return
        setNatural({ width, height })
        onNaturalSize?.({ width, height })
      },
      () => {},
    )
    return () => {
      live = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source.uri])
  const drawnSize = natural
    ? attachmentContainSize(
        {
          width: room.width - ATTACHMENT_VIEWER_GUTTER * 2,
          height: room.height - ATTACHMENT_VIEWER_GUTTER * 2,
        },
        natural,
      )
    : null
  return (
    <View
      style={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: theme.surface.muted,
      }}
      onLayout={(event) =>
        setRoom({
          width: event.nativeEvent.layout.width,
          height: event.nativeEvent.layout.height,
        })
      }
    >
      {natural && drawnSize && drawnSize.width > 0 ? (
        <AttachmentPointedMedia
          pointing={pointing}
          drawn={drawn}
          shown={{
            drawnWidth: drawnSize.width,
            drawnHeight: drawnSize.height,
            naturalWidth: natural.width,
            naturalHeight: natural.height,
          }}
          place={pointing.place}
          wholeOnPress={pointing.mode === 'capture'}
        >
          <Image
            source={source}
            resizeMode="contain"
            accessibilityIgnoresInvertColors
            style={{ width: drawnSize.width, height: drawnSize.height }}
          />
        </AttachmentPointedMedia>
      ) : null}
    </View>
  )
}
