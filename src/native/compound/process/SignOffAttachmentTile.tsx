import { useState, type ReactNode } from 'react'
import { Image, Linking, Pressable, ScrollView, Text, View } from 'react-native'
import {
  SIGN_OFF_ATTACHMENTS_TEXT as copy,
  VIDEO_PLAYBACK_TEXT,
  useReviewEvidenceMediaUrl,
  useSignOffAttachmentMedia,
  useSignOffAttachmentText,
  type TicketUpdateCardFile,
} from '../../../headless'
import { nativeRadii } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { IconPlay } from '../../icons'
import FullScreenOverlay from '../../primitives/FullScreenOverlay'
import { useMediaHost } from '../chat/signoff/MediaHostContext'
import FileTypeIcon from '../files/FileTypeIcon'
import ImageViewer from '../files/ImageViewer'

export type SignOffAttachmentTileProps = {
  file: TicketUpdateCardFile
  /** Shown in the tile's corner, as Remove, or Attach in a picker. */
  actions?: ReactNode
  /** Attached, but nothing in the message's words speaks of it: a red border and a line saying so. */
  uncited?: boolean
}

const TILE_WIDTH = 96
const TILE_MEDIA_HEIGHT = 72

/**
 * Native peer of web's `SignOffAttachmentTile`: the same small tile for every
 * file, with no callout — a tap opens it full screen at once: a picture in
 * the image viewer, a recording in the host's player, words as they are, and
 * a PDF or a sound in the device's own viewer.
 */
export default function SignOffAttachmentTile({
  file,
  actions,
  uncited = false,
}: SignOffAttachmentTileProps) {
  const { theme, status } = useNativeTheme()
  const { renderVideo } = useMediaHost()
  const { media } = useSignOffAttachmentMedia(file.link)
  const kind = file.kind
  const needsUrl = kind === 'pdf' || kind === 'audio' || kind === 'text'
  const content = useReviewEvidenceMediaUrl(
    needsUrl ? file.projectId : undefined,
    needsUrl ? file.evidenceId : undefined,
  )
  const text = useSignOffAttachmentText(kind === 'text' ? content.url : undefined)
  const [open, setOpen] = useState(false)
  const imageUrl = media.kind === 'image' ? media.url : undefined
  const videoUrl = media.kind === 'video' ? media.source.url : undefined

  const press = () => {
    if ((kind === 'pdf' || kind === 'audio') && content.url) {
      void Linking.openURL(content.url).catch(() => {})
      return
    }
    if (kind !== 'file') setOpen(true)
  }

  return (
    <>
      <View
        style={{
          width: TILE_WIDTH,
          overflow: 'hidden',
          borderRadius: nativeRadii[3],
          borderWidth: 1,
          borderColor: uncited ? status.stuck.softFg : theme.border.subtle,
          backgroundColor: theme.surface.raised,
        }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            kind === 'video' ? VIDEO_PLAYBACK_TEXT.play(file.name) : copy.open(file.name)
          }
          onPress={press}
          style={{
            width: TILE_WIDTH,
            height: TILE_MEDIA_HEIGHT,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: kind === 'video' ? '#000' : theme.surface.muted,
          }}
        >
          {kind === 'image' && imageUrl ? (
            <Image
              source={{ uri: imageUrl }}
              resizeMode="cover"
              accessibilityIgnoresInvertColors
              style={{ position: 'absolute', width: '100%', height: '100%' }}
            />
          ) : kind === 'video' ? (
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
              <IconPlay size={16} color="#fff" />
            </View>
          ) : (
            <FileTypeIcon path={file.name} type={file.mediaType ?? null} size={32} />
          )}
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
            <FileTypeIcon path={file.name} type={file.mediaType ?? null} size={14} />
          </View>
          {actions ? (
            <View style={{ position: 'absolute', right: 4, top: 4 }}>{actions}</View>
          ) : null}
        </Pressable>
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
          {file.name}
        </Text>
        {uncited ? (
          <Text
            style={{
              paddingHorizontal: 8,
              paddingBottom: 6,
              fontSize: 11,
              lineHeight: 15,
              color: status.stuck.softFg,
            }}
          >
            {copy.uncited}
          </Text>
        ) : null}
      </View>
      <FullScreenOverlay isOpen={open} onClose={() => setOpen(false)} title={file.name}>
        {kind === 'image' && imageUrl ? (
          <ImageViewer uri={imageUrl} />
        ) : kind === 'video' && videoUrl && renderVideo ? (
          <View style={{ flex: 1, justifyContent: 'center' }}>{renderVideo(videoUrl)}</View>
        ) : kind === 'text' ? (
          <ScrollView contentContainerStyle={{ padding: 16 }}>
            <Text selectable style={{ fontFamily: 'monospace', color: theme.text.primary }}>
              {text ?? ''}
            </Text>
          </ScrollView>
        ) : null}
      </FullScreenOverlay>
    </>
  )
}
