import { useState, type ReactNode } from 'react'
import { Image, Pressable, Text, View } from 'react-native'
import { ATTACHMENT_POINTING_TEXT } from '../../../../headless/utils/attachmentPointingConstants'
import type { AttachmentTile as AttachmentTileView } from '../../../../headless/utils/attachmentPointingTypes'
import { nativeLightStatus, nativeRadii, nativeSpace } from '../../../../tokens/native'
import { useNativeTheme } from '../../../hooks/useNativeTheme'
import { IconClose, IconMaximize, IconPlay, IconPointer } from '../../../icons'
import BottomSheet from '../../../primitives/BottomSheet'
import { Button } from '../../../primitives/Button'
import FileTypeIcon from '../../files/FileTypeIcon'
import AttachmentCalloutPlayer from './AttachmentCalloutPlayer'
import {
  ATTACHMENT_CALLOUT_PREVIEW_HEIGHT,
  ATTACHMENT_TILE_SIZE,
} from './attachmentViewerConstants'
import type { AttachmentImageSource } from './attachmentViewerTypes'

export interface AttachmentTileProps {
  tile: AttachmentTileView
  /** The picture of an image, when the host can read it. */
  imageSource?: AttachmentImageSource
  /** A PDF's first page as a picture (the backend's `?page=1`), when the host can read it. */
  pageSource?: AttachmentImageSource
  /** A video's poster (its digest's still), when the chat knows it. */
  posterUrl?: string | null
  /** Reads a video's or a sound's playable address: its callout plays it, a press pausing it. */
  getPlayUri?: () => Promise<string | null>
  /** Full screen: the file opens in its viewer. */
  onOpen: () => void
  /** Point at it: shown only when the tile offers it (the host points) and this is given. */
  onPointAt?: () => void
  /** Remove: shown only where the tile offers it (the composer, sign-off). */
  onRemove?: () => void
  /** In the tile's corner, as Save to project on a file an agent showed. */
  actions?: ReactNode
  /** Starts with its callout open, as a showcase state shows it. */
  defaultCalloutOpen?: boolean
  /** What is wrong with the file, under its name with a red border (sign-off's file no words cite). */
  warning?: string
}

/**
 * The one attachment tile, in the chat, the composer and sign-off: the file's picture (an image,
 * a PDF's first page, a video's poster) or icon,
 * its kind in the corner, its name cut to one line. A tap opens it full screen, as sign-off's tile
 * does; holding it opens its callout, the phone's hover: a larger picture (a video or a sound
 * playing, a press pausing it), the name, then Point at it (before Full screen, only where the
 * host points), Full screen and the host's Remove.
 */
export default function AttachmentTile({
  tile,
  imageSource,
  pageSource,
  posterUrl,
  getPlayUri,
  onOpen,
  onPointAt,
  onRemove,
  actions,
  defaultCalloutOpen = false,
  warning,
}: AttachmentTileProps) {
  const { theme, status } = useNativeTheme()
  const [callout, setCallout] = useState(defaultCalloutOpen)
  const point = tile.point && onPointAt ? tile.point : null
  const remove = tile.remove && onRemove ? tile.remove : null
  const picture = (height: number, iconSize: number, posterFit: 'cover' | 'contain') =>
    tile.preview === 'image' && imageSource ? (
      <Image
        source={imageSource}
        resizeMode="cover"
        accessibilityIgnoresInvertColors
        style={{ position: 'absolute', width: '100%', height: '100%' }}
      />
    ) : tile.preview === 'pdf' && pageSource ? (
      <Image
        source={pageSource}
        resizeMode="contain"
        accessibilityIgnoresInvertColors
        style={{ position: 'absolute', width: '100%', height: '100%', backgroundColor: '#ffffff' }}
      />
    ) : tile.preview === 'video' ? (
      <>
        {posterUrl ? (
          <Image
            source={{ uri: posterUrl }}
            resizeMode={posterFit}
            accessibilityIgnoresInvertColors
            style={{ position: 'absolute', width: '100%', height: '100%' }}
          />
        ) : null}
        <View
          style={{
            width: 36,
            height: 36,
            borderRadius: 18,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: 'rgba(0,0,0,0.6)',
          }}
        >
          <IconPlay size={16} color="#ffffff" />
        </View>
      </>
    ) : (
      <FileTypeIcon path={tile.path} size={Math.min(iconSize, height)} />
    )
  const close = () => setCallout(false)
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={tile.fullScreen.label}
        accessibilityHint={point?.label}
        onPress={onOpen}
        onLongPress={() => setCallout(true)}
        style={{
          width: ATTACHMENT_TILE_SIZE.width,
          overflow: 'hidden',
          borderRadius: nativeRadii[3],
          borderWidth: 1,
          borderColor: warning
            ? status.stuck.softFg
            : callout
              ? theme.border.strong
              : theme.border.subtle,
          backgroundColor: theme.surface.raised,
        }}
      >
        <View
          style={{
            width: ATTACHMENT_TILE_SIZE.width,
            height: ATTACHMENT_TILE_SIZE.mediaHeight,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: tile.preview === 'video' ? '#000000' : theme.surface.muted,
          }}
        >
          {picture(ATTACHMENT_TILE_SIZE.mediaHeight, 32, 'cover')}
          <View
            style={{
              position: 'absolute',
              left: 4,
              top: 4,
              padding: 2,
              borderRadius: nativeRadii[1],
              backgroundColor: theme.surface.raised,
            }}
          >
            <FileTypeIcon path={tile.path} size={14} />
          </View>
          {actions ? (
            <View style={{ position: 'absolute', right: 4, top: 4 }}>{actions}</View>
          ) : null}
        </View>
        <Text
          numberOfLines={1}
          style={{
            paddingHorizontal: 8,
            paddingVertical: 6,
            fontSize: 11,
            lineHeight: 15,
            fontWeight: '500',
            color: theme.text.primary,
          }}
        >
          {tile.name}
        </Text>
        {warning ? (
          <Text
            style={{
              paddingHorizontal: 8,
              paddingBottom: 6,
              fontSize: 11,
              lineHeight: 15,
              color: status.stuck.softFg,
            }}
          >
            {warning}
          </Text>
        ) : null}
      </Pressable>
      <BottomSheet isOpen={callout} onClose={close} title={tile.name}>
        <View style={{ gap: nativeSpace[4], paddingBottom: nativeSpace[4] }}>
          <View
            style={{
              height: ATTACHMENT_CALLOUT_PREVIEW_HEIGHT,
              overflow: 'hidden',
              borderRadius: 6,
              borderWidth: 1,
              borderColor: theme.border.subtle,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: tile.preview === 'video' ? '#000000' : theme.surface.muted,
            }}
          >
            {tile.plays && getPlayUri ? (
              <AttachmentCalloutPlayer
                getUri={getPlayUri}
                plays={tile.plays}
                fallback={picture(ATTACHMENT_CALLOUT_PREVIEW_HEIGHT, 64, 'contain')}
              />
            ) : (
              picture(ATTACHMENT_CALLOUT_PREVIEW_HEIGHT, 64, 'contain')
            )}
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: nativeSpace[3] }}>
            {point ? (
              <Button
                variant="secondary"
                accessibilityLabel={point.label}
                onPress={() => {
                  close()
                  onPointAt?.()
                }}
              >
                <IconPointer size={16} color={theme.text.primary} />
                {point.title}
              </Button>
            ) : null}
            <Button
              variant="secondary"
              accessibilityLabel={tile.fullScreen.label}
              onPress={() => {
                close()
                onOpen()
              }}
            >
              <IconMaximize size={16} color={theme.text.primary} />
              {ATTACHMENT_POINTING_TEXT.fullScreen}
            </Button>
            {remove ? (
              <Button
                variant="danger"
                accessibilityLabel={remove.label}
                onPress={() => {
                  close()
                  onRemove?.()
                }}
              >
                <IconClose size={16} color={nativeLightStatus.stuck.bg} />
              </Button>
            ) : null}
          </View>
        </View>
      </BottomSheet>
    </>
  )
}
