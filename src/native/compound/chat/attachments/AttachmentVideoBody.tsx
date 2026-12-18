import { useEffect, useMemo, useRef, useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import type { AttachmentPointing } from '../../../../headless/hooks/useAttachmentPointing'
import {
  attachmentVideoFlagNote,
  attachmentVideoFlags,
  momentClock,
} from '../../../../headless/utils/attachmentPointing'
import { ATTACHMENT_POINTING_TEXT } from '../../../../headless/utils/attachmentPointingConstants'
import type { AttachmentFileNotes } from '../../../../headless/utils/attachmentPointingTypes'
import type { VideoFrame } from '../../../../headless/utils/videoPlaybackTypes'
import { useNativeTheme } from '../../../hooks/useNativeTheme'
import { IconPause, IconPlay } from '../../../icons'
import { useMediaHost } from '../signoff/MediaHostContext'
import type { InlineVideoHandle } from '../signoff/signoffTypes'
import AttachmentPointedMedia from './AttachmentPointedMedia'
import { recordingPageStrip } from '../../../../headless/utils/recordingPages'
import RecordingPageStrip from './RecordingPageStrip'
import {
  ATTACHMENT_FLAG_ROOM,
  ATTACHMENT_PAGE_STRIP_HEIGHT,
  ATTACHMENT_SCRUBBER_HEIGHT,
  ATTACHMENT_VIEWER_GUTTER,
} from './attachmentViewerConstants'
import type { AttachmentDrawnNote } from './attachmentViewerTypes'
import { attachmentContainSize } from './attachmentViewerUtils'

export interface AttachmentVideoBodyProps {
  pointing: AttachmentPointing
  /** The video's signed address. */
  uri: string
  drawn: readonly AttachmentDrawnNote[]
  /** The notes drawn with their rows, for the scrubber's flags: one per second, with its count. */
  notes: AttachmentFileNotes
  /** Where the video stands, for the bar's where line. */
  onPlayhead?: (at: { timeSec: number; paused: boolean }) => void
  /** Its length, when the host's player is not there to say (scenes). */
  durationSec?: number
}

type Size = { width: number; height: number }

const SEEK_SLACK_SEC = 0.25

/**
 * A video in the host's player, drawn without the player's own controls, with the viewer's bar
 * under it: Play or Pause, the clock, and the scrubber with the notes' moments as flags (the
 * agent's in its colour; notes at one second share a flag with their count) that seek to the
 * moment and show its notes in turn. In Mark the video pauses at a
 * touch, a drag marks an area of the paused frame and a press the whole moment; in Capture a drag
 * crops the frame. A recording of the in-app browser has the pages it visited as a strip under
 * the scrubber.
 */
export default function AttachmentVideoBody({
  pointing,
  uri,
  drawn,
  notes,
  onPlayhead,
  durationSec,
}: AttachmentVideoBodyProps) {
  const { theme, status } = useNativeTheme()
  const { renderInlineVideo } = useMediaHost()
  const handle = useRef<InlineVideoHandle | null>(null)
  const [room, setRoom] = useState<Size>({ width: 0, height: 0 })
  const [frame, setFrame] = useState<VideoFrame | null>(null)
  const [time, setTime] = useState(pointing.place.timeSec ?? 0)
  const [duration, setDuration] = useState(durationSec ?? 0)
  const [paused, setPaused] = useState(true)
  const [track, setTrack] = useState({ x: 0, width: 0 })
  const timeRef = useRef(time)
  timeRef.current = time
  const startAt = useRef(pointing.place.timeSec)

  const wanted = pointing.place.timeSec
  useEffect(() => {
    if (wanted === undefined || Math.abs(wanted - timeRef.current) < SEEK_SLACK_SEC) return
    handle.current?.seek?.(wanted)
    handle.current?.pause?.()
    setTime(wanted)
  }, [wanted])

  useEffect(() => {
    onPlayhead?.({ timeSec: time, paused })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [time, paused])

  const player = useMemo(
    () =>
      renderInlineVideo
        ? renderInlineVideo({
            uri,
            ...(startAt.current !== undefined ? { startAtSec: startAt.current } : {}),
            handleRef: handle,
            controls: false,
            onMetadata: setFrame,
            onFailed: () => {},
            onPlayingChange: (playing) => setPaused(!playing),
            onTimeChange: setTime,
            onDuration: setDuration,
          })
        : null,
    [renderInlineVideo, uri],
  )

  const pages = recordingPageStrip(pointing.attachment.pagesVisited ?? [], duration, time)
  const stripRoom = pages.length ? ATTACHMENT_PAGE_STRIP_HEIGHT : 0
  const natural = frame ?? { width: 16, height: 9 }
  const size = attachmentContainSize(
    {
      width: room.width - ATTACHMENT_VIEWER_GUTTER * 2,
      height: room.height - ATTACHMENT_VIEWER_GUTTER * 2 - ATTACHMENT_SCRUBBER_HEIGHT - stripRoom,
    },
    frame ?? { width: room.width, height: (room.width * 9) / 16 },
  )
  const seek = (atSec: number) => {
    handle.current?.seek?.(atSec)
    handle.current?.pause?.()
    setTime(atSec)
    pointing.setPlace({ ...pointing.place, timeSec: atSec })
  }
  const flags = attachmentVideoFlags(notes, duration, pointing.shownNoteId)
  const share = (sec: number) => (duration > 0 ? Math.min(Math.max(sec / duration, 0), 1) : 0)

  return (
    <View
      style={{ flex: 1, backgroundColor: '#000000' }}
      onLayout={(event) =>
        setRoom({
          width: event.nativeEvent.layout.width,
          height: event.nativeEvent.layout.height,
        })
      }
    >
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        {size.width > 0 ? (
          <AttachmentPointedMedia
            pointing={pointing}
            drawn={drawn}
            shown={{
              drawnWidth: size.width,
              drawnHeight: size.height,
              naturalWidth: natural.width,
              naturalHeight: natural.height,
            }}
            place={{ ...pointing.place, timeSec: time }}
            wholeOnPress={pointing.mode === 'mark' || pointing.mode === 'capture'}
            onDrawStart={() => {
              handle.current?.pause?.()
              pointing.setPlace({ ...pointing.place, timeSec: timeRef.current })
            }}
          >
            <View style={{ width: size.width, height: size.height }}>{player}</View>
          </AttachmentPointedMedia>
        ) : null}
      </View>
      <View
        style={{
          height: ATTACHMENT_SCRUBBER_HEIGHT,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
          paddingHorizontal: ATTACHMENT_VIEWER_GUTTER,
          backgroundColor: 'rgba(0,0,0,0.85)',
        }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            paused ? ATTACHMENT_POINTING_TEXT.play : ATTACHMENT_POINTING_TEXT.pause
          }
          onPress={() => (paused ? handle.current?.play?.() : handle.current?.pause?.())}
          hitSlop={6}
          style={{ width: 28, height: 28, alignItems: 'center', justifyContent: 'center' }}
        >
          {paused ? (
            <IconPlay size={16} color="#ffffff" fill="#ffffff" />
          ) : (
            <IconPause size={16} color="#ffffff" />
          )}
        </Pressable>
        <Text style={{ fontSize: 12, color: '#ffffff', fontVariant: ['tabular-nums'] }}>
          {`${momentClock(time)} / ${momentClock(duration)}`}
        </Text>
        <View
          style={{ flex: 1, height: ATTACHMENT_SCRUBBER_HEIGHT, justifyContent: 'center' }}
          onLayout={(event) =>
            setTrack({ x: event.nativeEvent.layout.x, width: event.nativeEvent.layout.width })
          }
        >
          <Pressable
            accessibilityRole="adjustable"
            accessibilityLabel={momentClock(time)}
            onPress={(event) => {
              if (track.width > 0 && duration > 0)
                seek((event.nativeEvent.locationX / track.width) * duration)
            }}
            style={{ height: 24, justifyContent: 'center' }}
          >
            <View style={{ height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.3)' }}>
              <View
                style={{
                  width: `${share(time) * 100}%`,
                  height: 4,
                  borderRadius: 2,
                  backgroundColor: theme.accent.primary,
                }}
              />
            </View>
          </Pressable>
          {flags.map((flag) => (
            <View
              key={flag.timeSec}
              pointerEvents="box-none"
              style={{
                position: 'absolute',
                left: flag.at * track.width - ATTACHMENT_FLAG_ROOM / 2,
                top: 0,
                width: ATTACHMENT_FLAG_ROOM,
                alignItems: 'center',
              }}
            >
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={flag.label}
                onPress={() => {
                  seek(flag.timeSec)
                  pointing.showNote(attachmentVideoFlagNote(flag, pointing.shownNoteId))
                }}
                hitSlop={6}
                style={{
                  minWidth: 20,
                  height: 20,
                  borderRadius: 10,
                  paddingHorizontal: 4,
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderWidth: 2,
                  borderColor: '#ffffff',
                  backgroundColor: flag.agent ? status.running.bg : theme.accent.primary,
                }}
              >
                <Text
                  numberOfLines={1}
                  style={{ fontSize: 11, fontWeight: '600', color: '#ffffff' }}
                >
                  {flag.badge}
                </Text>
              </Pressable>
            </View>
          ))}
        </View>
      </View>
      {pages.length ? (
        <View
          style={{
            height: ATTACHMENT_PAGE_STRIP_HEIGHT,
            paddingLeft: track.x,
            paddingRight: Math.max(0, room.width - track.x - track.width),
            backgroundColor: 'rgba(0,0,0,0.85)',
          }}
        >
          <RecordingPageStrip blocks={pages} onSeek={seek} />
        </View>
      ) : null}
    </View>
  )
}
