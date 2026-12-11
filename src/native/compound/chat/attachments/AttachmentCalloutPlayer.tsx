import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Pressable, View } from 'react-native'
import type { AttachmentTilePlays } from '../../../../headless/utils/attachmentPointingTypes'
import { IconPlay, IconVolume, IconVolumeOff } from '../../../icons'
import { useMediaHost } from '../signoff/MediaHostContext'
import type { InlineVideoHandle } from '../signoff/signoffTypes'

export interface AttachmentCalloutPlayerProps {
  /** Reads the file's playable address once the callout shows. */
  getUri: () => Promise<string | null>
  /** What plays (a video or a sound), and its press's label either way. */
  plays: AttachmentTilePlays
  /** Shown until it plays, and where the host has no player or the file no address. */
  fallback: ReactNode
}

function resume(handle: InlineVideoHandle) {
  if (handle.play) handle.play()
  else handle.seek?.(handle.time?.() ?? 0)
}

/**
 * A video or a sound playing in an attachment tile's callout, in the host's player with its own
 * controls left out: muted at first, as on the web, with a corner button to sound it and mute it
 * again (it never plays or pauses); a press anywhere else pauses it and plays it again. Full
 * screen stays the callout's own button. Native peer of web's `AttachmentCalloutPlayer`.
 */
export default function AttachmentCalloutPlayer({
  getUri,
  plays,
  fallback,
}: AttachmentCalloutPlayerProps) {
  const { renderInlineVideo } = useMediaHost()
  const handle = useRef<InlineVideoHandle | null>(null)
  const [uri, setUri] = useState<string | null>(null)
  const [playing, setPlaying] = useState(false)
  const [muted, setMuted] = useState(true)

  useEffect(() => {
    let live = true
    getUri().then(
      (next) => {
        if (live) setUri(next)
      },
      () => {},
    )
    return () => {
      live = false
    }
  }, [getUri])

  const player = useMemo(
    () =>
      uri && renderInlineVideo
        ? renderInlineVideo({
            uri,
            handleRef: handle,
            controls: false,
            muted,
            onMetadata: () => {},
            onFailed: () => setPlaying(false),
            onPlayingChange: setPlaying,
          })
        : null,
    [renderInlineVideo, uri, muted],
  )
  if (!player) return <>{fallback}</>

  const toggle = () => {
    const current = handle.current
    if (!current) return
    if (playing) current.pause?.()
    else resume(current)
  }

  const fill = { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 } as const
  return (
    <View style={{ width: '100%', height: '100%', backgroundColor: '#000000' }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={playing ? plays.pause : plays.play}
        onPress={toggle}
        style={{ ...fill, alignItems: 'center', justifyContent: 'center' }}
      >
        <View pointerEvents="none" style={fill}>
          {player}
        </View>
        {plays.kind === 'audio' ? (
          <View pointerEvents="none" style={{ position: 'absolute' }}>
            {fallback}
          </View>
        ) : null}
        {playing ? null : (
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              width: 40,
              height: 40,
              borderRadius: 20,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: 'rgba(0,0,0,0.6)',
            }}
          >
            <IconPlay size={18} color="#ffffff" />
          </View>
        )}
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={muted ? plays.unmute : plays.mute}
        onPress={() => setMuted(!muted)}
        hitSlop={8}
        style={{
          position: 'absolute',
          right: 6,
          bottom: 6,
          width: 32,
          height: 32,
          borderRadius: 16,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: 'rgba(0,0,0,0.6)',
        }}
      >
        {muted ? (
          <IconVolumeOff size={16} color="#ffffff" />
        ) : (
          <IconVolume size={16} color="#ffffff" />
        )}
      </Pressable>
    </View>
  )
}
