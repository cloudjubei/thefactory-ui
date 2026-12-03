import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  PanResponder,
  Pressable,
  Text,
  View,
  type GestureResponderEvent,
  type LayoutChangeEvent,
} from 'react-native'

import {
  fileNameSlug,
  formatBytes,
  useReviewEvidenceImage,
  useReviewEvidenceMediaUrl,
  VIDEO_PAIRS_COPY,
  WALKTHROUGH_SCRUBBER_TEXT,
  walkthroughScrubber,
  walkthroughScrubSeconds,
  walkthroughScrubStep,
  type EvidenceTile,
  type ProofVideoPairView,
  type WalkthroughBeat,
  type WalkthroughScrubber,
} from '../../../../headless'
import { nativeRadii } from '../../../../tokens/native'
import { useNativeTheme } from '../../../hooks/useNativeTheme'
import { IconDownload } from '../../../icons'
import { Button } from '../../../primitives/Button'
import { useMediaHost } from './MediaHostContext'
import type { InlineVideoHandle, SaveFileHandler } from './signoffTypes'
import TraceDownload from './TraceDownload'

export type WalkthroughTabProps = {
  projectId: string
  recordings: readonly EvidenceTile[]
  /** The before/after recordings a proof judged, each pair played side by side above the rest. */
  videoPairs?: readonly ProofVideoPairView[]
  /** Saves a recording; omitted when the host cannot put a file anywhere. */
  onSaveFile?: SaveFileHandler
  /** What each recording says under itself: whether it counts as proof. */
  renderFooter?: (tile: EvidenceTile) => ReactNode
}

const STAGE_HEIGHT = 210

function Stage({ children }: { children: React.ReactNode }) {
  const { theme } = useNativeTheme()
  return (
    <View
      style={{
        height: STAGE_HEIGHT,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        paddingHorizontal: 16,
        overflow: 'hidden',
        borderRadius: nativeRadii[2],
        borderWidth: 1,
        borderColor: theme.border.default,
        backgroundColor: 'rgba(0, 0, 0, 0.9)',
      }}
    >
      {children}
    </View>
  )
}

function StageNote({ children }: { children: string }) {
  return (
    <Text style={{ fontSize: 12, textAlign: 'center', color: 'rgba(255, 255, 255, 0.6)' }}>
      {children}
    </Text>
  )
}

type SeekHandler = (atSec: number, play: boolean) => void

/**
 * The bar itself. Its own responder, so a press on a beat mark — drawn above
 * it — is not taken as a scrub.
 */
function ScrubTrack({
  view,
  onSeek,
  onScrubStart,
  onScrubEnd,
}: {
  view: WalkthroughScrubber & { durationSec: number; playheadPercent: number }
  onSeek: SeekHandler
  onScrubStart?: () => void
  onScrubEnd?: () => void
}) {
  const { theme } = useNativeTheme()
  const widthRef = useRef(0)
  const seekFromX = (x: number) => {
    const width = widthRef.current
    const seconds = walkthroughScrubSeconds(width > 0 ? x / width : 0, view.durationSec)
    if (seconds !== undefined) onSeek(seconds, false)
  }
  const seekFromXRef = useRef(seekFromX)
  const startRef = useRef(onScrubStart)
  const endRef = useRef(onScrubEnd)
  seekFromXRef.current = seekFromX
  startRef.current = onScrubStart
  endRef.current = onScrubEnd
  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: (event: GestureResponderEvent) => {
          startRef.current?.()
          seekFromXRef.current(event.nativeEvent.locationX)
        },
        onPanResponderMove: (event: GestureResponderEvent) => {
          seekFromXRef.current(event.nativeEvent.locationX)
        },
        onPanResponderRelease: () => endRef.current?.(),
        onPanResponderTerminate: () => endRef.current?.(),
      }),
    [],
  )
  const onLayout = (event: LayoutChangeEvent) => {
    widthRef.current = event.nativeEvent.layout.width
  }
  const step = (direction: -1 | 1) => {
    const next = walkthroughScrubStep(view.atSec, view.durationSec, direction, false)
    if (next !== undefined) onSeek(next, false)
  }

  return (
    <View style={{ flex: 1, height: 22 }}>
      <View
        {...panResponder.panHandlers}
        onLayout={onLayout}
        accessibilityRole="adjustable"
        accessibilityLabel={WALKTHROUGH_SCRUBBER_TEXT.scrubber}
        accessibilityValue={{ min: 0, max: view.durationSec, now: view.atSec }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(event) =>
          step(event.nativeEvent.actionName === 'increment' ? 1 : -1)
        }
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 0,
          bottom: 0,
          justifyContent: 'center',
        }}
      >
        <View
          style={{
            height: 4,
            borderRadius: 2,
            backgroundColor: theme.border.default,
          }}
        >
          <View
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              bottom: 0,
              width: `${view.playheadPercent}%`,
              borderRadius: 2,
              backgroundColor: theme.accent.primary,
            }}
          />
        </View>
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: `${view.playheadPercent}%`,
            top: 5,
            width: 12,
            height: 12,
            marginLeft: -6,
            borderRadius: 6,
            borderWidth: 2,
            borderColor: theme.surface.raised,
            backgroundColor: theme.accent.primary,
          }}
        />
      </View>
      {view.marks.map((mark) =>
        mark.percent === undefined ? null : (
          <Pressable
            key={mark.key}
            // The chip under the bar names this moment. The mark only seeks
            // from a press, so a screen reader does not hear it twice.
            accessible={false}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            hitSlop={6}
            onPress={() => onSeek(mark.atSec, true)}
            style={{
              position: 'absolute',
              left: `${mark.percent}%`,
              top: 2,
              width: 12,
              height: 18,
              marginLeft: -6,
              alignItems: 'center',
            }}
          >
            <View
              style={{
                width: 4,
                height: 14,
                borderRadius: 2,
                backgroundColor: mark.current ? theme.accent.primary : theme.text.muted,
              }}
            />
          </Pressable>
        ),
      )}
    </View>
  )
}

/**
 * The filed beats, on our own bar. A host player's own controls already scrub,
 * and they cannot show a mark for each moment the recording was filed with.
 */
function BeatScrubber({
  beats,
  atSec,
  durationSec,
  onSeek,
  onScrubStart,
  onScrubEnd,
}: {
  beats: readonly WalkthroughBeat[] | undefined
  atSec: number
  durationSec: number
  /** Plays from a moment. Absent when this host's player cannot seek. */
  onSeek?: SeekHandler
  onScrubStart?: () => void
  onScrubEnd?: () => void
}) {
  const { theme } = useNativeTheme()
  const view = walkthroughScrubber(beats, atSec, durationSec)
  if (!view) return null
  const time = { fontSize: 12, fontVariant: ['tabular-nums' as const], color: theme.text.secondary }
  const chip = (current: boolean) => ({
    maxWidth: 220,
    flexDirection: 'row' as const,
    alignItems: 'baseline' as const,
    gap: 6,
    borderWidth: 1,
    borderColor: current ? theme.accent.primary : theme.border.subtle,
    backgroundColor: current ? 'transparent' : theme.surface.muted,
    borderRadius: nativeRadii[2],
    paddingHorizontal: 8,
    paddingVertical: 2,
  })

  return (
    <View accessibilityLabel={WALKTHROUGH_SCRUBBER_TEXT.beats} style={{ gap: 6 }}>
      {onSeek && view.durationSec !== undefined && view.playheadPercent !== undefined ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Text style={time}>{view.atTime}</Text>
          <ScrubTrack
            view={{ ...view, durationSec: view.durationSec, playheadPercent: view.playheadPercent }}
            onSeek={onSeek}
            {...(onScrubStart ? { onScrubStart } : {})}
            {...(onScrubEnd ? { onScrubEnd } : {})}
          />
          <Text style={time}>{view.durationTime}</Text>
        </View>
      ) : null}
      {view.current ? (
        <Text style={{ fontSize: 12.5, color: theme.text.primary }}>
          <Text style={{ fontVariant: ['tabular-nums'], color: theme.text.secondary }}>
            {view.current.time}
          </Text>
          {` ${view.current.label}`}
        </Text>
      ) : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4 }}>
        {view.marks.map((mark) =>
          onSeek ? (
            <Pressable
              key={mark.key}
              accessibilityRole="button"
              accessibilityLabel={WALKTHROUGH_SCRUBBER_TEXT.playFrom(mark.time, mark.label)}
              accessibilityState={{ selected: mark.current }}
              onPress={() => onSeek(mark.atSec, true)}
              style={chip(mark.current)}
            >
              <Text
                style={{ fontSize: 12, fontVariant: ['tabular-nums'], color: theme.text.secondary }}
              >
                {mark.time}
              </Text>
              <Text
                numberOfLines={1}
                style={{
                  flexShrink: 1,
                  fontSize: 12,
                  color: mark.current ? theme.text.primary : theme.text.secondary,
                }}
              >
                {mark.label}
              </Text>
            </Pressable>
          ) : (
            <View key={mark.key} style={chip(false)}>
              <Text
                style={{ fontSize: 12, fontVariant: ['tabular-nums'], color: theme.text.secondary }}
              >
                {mark.time}
              </Text>
              <Text
                numberOfLines={1}
                style={{ flexShrink: 1, fontSize: 12, color: theme.text.secondary }}
              >
                {mark.label}
              </Text>
            </View>
          ),
        )}
      </View>
    </View>
  )
}

export type WalkthroughRecordingProps = {
  projectId: string
  /** The recording: its item's id and media type, its size when known, and what it is called. */
  tile: {
    ref: Pick<EvidenceTile['ref'], 'id' | 'mediaType' | 'beats'> & { bytes?: number }
    caption: string
  }
  /** Shown in place of the recording's own caption — a pair's "Before" or "After". */
  label?: string
  onSaveFile?: SaveFileHandler
  footer?: ReactNode
  /** Set while mounted, when the host's player can seek: plays on from a moment. */
  seekRef?: { current: ((atSec: number) => void) | null }
  /** Where the playhead is, and how long the recording runs, as the host's player says them. */
  onProgress?: (atSec: number, durationSec: number) => void
  /** Opens at this moment, in the host's seekable player when it has one. */
  startAt?: number
}

/**
 * One recording, played by the host's player. Asked to seek, it plays in the
 * host's seekable player when the host has one.
 */
export function WalkthroughRecording({
  projectId,
  tile,
  label,
  onSaveFile,
  footer,
  seekRef,
  onProgress,
  startAt,
}: WalkthroughRecordingProps) {
  const { theme } = useNativeTheme()
  const { renderVideo, renderInlineVideo } = useMediaHost()
  const hasBeats = (tile.ref.beats?.length ?? 0) > 0
  // Beats need a player that can jump to them, the same one a caller asks to seek.
  const seekable =
    (seekRef || startAt !== undefined || hasBeats) && renderInlineVideo
      ? renderInlineVideo
      : undefined
  const startRef = useRef(startAt)
  const playable = Boolean(seekable ?? renderVideo)
  const { url, loading } = useReviewEvidenceMediaUrl(playable ? projectId : undefined, tile.ref.id)
  const [failed, setFailed] = useState(false)
  const handleRef = useRef<InlineVideoHandle | null>(null)
  const [progress, setProgress] = useState({ atSec: startAt ?? 0, durationSec: 0 })
  const progressRef = useRef({ atSec: startAt ?? 0, durationSec: 0 })
  const scrubbingRef = useRef(false)
  const hasBeatsRef = useRef(hasBeats)
  hasBeatsRef.current = hasBeats
  const progressHandler = useRef(onProgress)
  useEffect(() => {
    progressHandler.current = onProgress
  }, [onProgress])
  const seekTo = (atSec: number) => {
    const clamped = Math.max(0, atSec)
    progressRef.current = { ...progressRef.current, atSec: clamped }
    if (hasBeatsRef.current) setProgress({ ...progressRef.current })
    // The host's seek plays on from that moment.
    handleRef.current?.seek?.(clamped)
  }
  const seekToRef = useRef(seekTo)
  seekToRef.current = seekTo
  useEffect(() => {
    if (!seekRef) return
    seekRef.current = (atSec) => seekToRef.current(atSec)
    return () => {
      seekRef.current = null
    }
  }, [seekRef])
  const player = useMemo(() => {
    if (!url) return null
    if (seekable) {
      const report = (next: Partial<{ atSec: number; durationSec: number }>) => {
        progressRef.current = { ...progressRef.current, ...next }
        if (hasBeatsRef.current && !scrubbingRef.current) setProgress({ ...progressRef.current })
        progressHandler.current?.(progressRef.current.atSec, progressRef.current.durationSec)
      }
      return seekable({
        uri: url,
        handleRef,
        onMetadata: () => {
          setFailed(false)
          const start = startRef.current
          if (start === undefined) return
          startRef.current = undefined
          handleRef.current?.seek?.(start)
        },
        onFailed: () => setFailed(true),
        onPlayingChange: () => {},
        onTimeChange: (atSec) => report({ atSec }),
        onDuration: (durationSec) => report({ durationSec }),
      })
    }
    return renderVideo ? renderVideo(url) : null
  }, [url, seekable, renderVideo])
  // Legacy hosts save bytes; fetch them only after an explicit save, never for playback.
  const [saving, setSaving] = useState(false)
  const [saveFailed, setSaveFailed] = useState(false)
  const { dataUri, error: saveError } = useReviewEvidenceImage(
    saving ? projectId : undefined,
    tile.ref.id,
    tile.ref.mediaType,
  )
  useEffect(() => {
    if (saving && saveError) {
      setSaving(false)
      setSaveFailed(true)
    }
  }, [saving, saveError])
  const ext = tile.ref.mediaType.split('/')[1] ?? 'mp4'
  useEffect(() => {
    if (dataUri && saving && onSaveFile) {
      setSaving(false)
      void onSaveFile({ name: `${fileNameSlug(tile.caption, 'walkthrough')}.${ext}`, dataUri })
    }
  }, [dataUri, saving, onSaveFile, tile.caption, ext])
  const size = formatBytes(tile.ref.bytes)

  return (
    <View
      style={{
        gap: 8,
        padding: 10,
        borderRadius: nativeRadii[2],
        borderWidth: 1,
        borderColor: theme.border.subtle,
        backgroundColor: theme.surface.raised,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Text
          numberOfLines={1}
          style={{
            flex: 1,
            fontSize: 10,
            fontWeight: '600',
            letterSpacing: 0.8,
            textTransform: 'uppercase',
            color: theme.text.muted,
          }}
        >
          {label ?? tile.caption}
        </Text>
        {onSaveFile ? (
          <Button
            variant="secondary"
            size="icon"
            accessibilityLabel="Save the recording"
            disabled={saving}
            onPress={() => {
              setSaveFailed(false)
              setSaving(true)
            }}
          >
            <IconDownload size={16} color={theme.text.primary} />
          </Button>
        ) : null}
      </View>
      {player && !failed ? (
        <View
          style={{
            height: STAGE_HEIGHT * 2,
            overflow: 'hidden',
            borderRadius: nativeRadii[2],
            borderWidth: 1,
            borderColor: theme.border.default,
            backgroundColor: '#000000',
          }}
        >
          {player}
        </View>
      ) : playable ? (
        <Stage>
          <StageNote>
            {loading && !failed ? 'Loading the recording…' : 'The recording could not be loaded.'}
          </StageNote>
        </Stage>
      ) : (
        <Stage>
          <Text style={{ fontSize: 12, color: 'rgba(255, 255, 255, 0.8)' }}>
            {`Recording · ${tile.ref.mediaType}${size ? ` · ${size}` : ''}`}
          </Text>
          <StageNote>
            Filed as evidence on this run. This app cannot play it — open the run on the web or
            desktop client to watch it.
          </StageNote>
        </Stage>
      )}
      <BeatScrubber
        beats={tile.ref.beats}
        atSec={progress.atSec}
        durationSec={progress.durationSec}
        {...(seekable && player && !failed
          ? {
              onSeek: (atSec: number, _play: boolean) => seekToRef.current(atSec),
              onScrubStart: () => {
                scrubbingRef.current = true
              },
              onScrubEnd: () => {
                scrubbingRef.current = false
              },
            }
          : {})}
      />
      {saveFailed ? (
        <Text accessibilityRole="alert" style={{ fontSize: 12, color: theme.text.secondary }}>
          The recording could not be saved. Try again.
        </Text>
      ) : null}
      {footer}
    </View>
  )
}

/** One side of a recording pair: the recording, or why it is not here. */
function PairSide({
  projectId,
  tile,
  label,
  absent,
  onSaveFile,
}: {
  projectId: string
  tile: EvidenceTile | undefined
  label: string
  absent: string | undefined
  onSaveFile?: SaveFileHandler
}) {
  const { theme } = useNativeTheme()
  if (tile) {
    return (
      <WalkthroughRecording
        projectId={projectId}
        tile={tile}
        label={label}
        {...(onSaveFile ? { onSaveFile } : {})}
      />
    )
  }
  return (
    <View style={{ gap: 8 }}>
      <Text
        style={{
          fontSize: 10,
          fontWeight: '600',
          letterSpacing: 0.8,
          textTransform: 'uppercase',
          color: theme.text.muted,
        }}
      >
        {label}
      </Text>
      <Stage>
        <StageNote>{absent ?? ''}</StageNote>
      </Stage>
    </View>
  )
}

/** A before and an after recording of one path, side by side — a new screen's after alone. */
function VideoPair({
  projectId,
  pair,
  onSaveFile,
}: {
  projectId: string
  pair: ProofVideoPairView
  onSaveFile?: SaveFileHandler
}) {
  const { theme, status } = useNativeTheme()
  const save = onSaveFile ? { onSaveFile } : {}
  return (
    <View
      accessibilityLabel={pair.subject}
      style={{
        gap: 8,
        padding: 10,
        borderRadius: nativeRadii[3],
        borderWidth: 1,
        borderColor: theme.border.subtle,
        backgroundColor: theme.surface.base,
      }}
    >
      <View style={{ gap: 2 }}>
        <Text
          numberOfLines={1}
          style={{ fontSize: 12.5, fontWeight: '600', color: theme.text.primary }}
        >
          {pair.subject}
        </Text>
        <Text
          style={{
            fontSize: 11.5,
            color: pair.counted ? status.done.softFg : theme.text.secondary,
          }}
        >
          {pair.verdict}
        </Text>
      </View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {pair.newScreen ? null : (
          <View style={{ flex: 1, minWidth: 0 }}>
            <PairSide
              projectId={projectId}
              tile={pair.before}
              label={VIDEO_PAIRS_COPY.before}
              absent={pair.beforeAbsent}
              {...save}
            />
          </View>
        )}
        <View style={{ flex: 1, minWidth: 0 }}>
          <PairSide
            projectId={projectId}
            tile={pair.after}
            label={VIDEO_PAIRS_COPY.after}
            absent={pair.afterAbsent}
            {...save}
          />
        </View>
      </View>
      {pair.note ? (
        <Text style={{ fontSize: 11.5, color: theme.text.secondary }}>{pair.note}</Text>
      ) : null}
    </View>
  )
}

/**
 * The verifier's screen recordings — proof of the PATH through the app, not
 * just its screens: the before/after pairs a proof judged first, each played
 * side by side, then every other recording. Played by the host's video player
 * (`MediaHostProvider`); a host without one names and sizes each recording
 * instead, and its bytes are not fetched unless they can be saved.
 */
export default function WalkthroughTab({
  projectId,
  recordings,
  videoPairs = [],
  onSaveFile,
  renderFooter,
}: WalkthroughTabProps) {
  const { theme } = useNativeTheme()
  return (
    <View style={{ gap: 8 }}>
      {videoPairs.length > 0 ? (
        <View style={{ gap: 8 }}>
          <View style={{ gap: 2 }}>
            <Text
              style={{
                fontSize: 10,
                fontWeight: '600',
                letterSpacing: 0.5,
                textTransform: 'uppercase',
                color: theme.text.muted,
              }}
            >
              {VIDEO_PAIRS_COPY.heading}
            </Text>
            <Text style={{ fontSize: 11.5, color: theme.text.secondary }}>
              {VIDEO_PAIRS_COPY.hint}
            </Text>
          </View>
          {videoPairs.map((pair) => (
            <VideoPair
              key={pair.key}
              projectId={projectId}
              pair={pair}
              {...(onSaveFile ? { onSaveFile } : {})}
            />
          ))}
        </View>
      ) : null}
      {recordings.map((tile) =>
        tile.ref.kind === 'trace' ? (
          <TraceDownload key={tile.ref.id} projectId={projectId} tile={tile} />
        ) : (
          <WalkthroughRecording
            key={tile.ref.id}
            projectId={projectId}
            tile={tile}
            {...(onSaveFile ? { onSaveFile } : {})}
            {...(renderFooter ? { footer: renderFooter(tile) } : {})}
          />
        ),
      )}
    </View>
  )
}
