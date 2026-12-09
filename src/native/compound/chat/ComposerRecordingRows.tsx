import { useMemo, useState, type ReactNode } from 'react'
import { Image, Pressable, Text, View } from 'react-native'
import type { ChatRecordingRef } from 'thefactory-tools/types'
import {
  composerVideoMarkRows,
  useChatVideoMedia,
  useVideoDigest,
  useVideoTimeline,
  videoAttachmentView,
  type ChatVideoAttachments,
} from '../../../headless'
import {
  recordingDraftLine,
  recordingMarksOf,
  recordingTickRows,
  recordingTitle,
  replaceRecording,
  withRecordingTick,
  withoutRecording,
} from '../../../headless/utils/chatRecordingView'
import { CHAT_RECORDING_TEXT } from '../../../headless/utils/chatRecordingViewConstants'
import { videoMarkKey } from '../../../headless/utils/videoMarks'
import { nativeRadii, nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { IconCheck, IconChevronDown, IconClose, IconVideo } from '../../icons'
import ComposerVideoMarks from './ComposerVideoMarks'

export interface ComposerRecordingRowsProps {
  recordings: readonly ChatRecordingRef[]
  /** Absent, the rows are read-only: no ticks to change, no Remove. */
  onChangeRecordings?: (recordings: ChatRecordingRef[]) => void
  /** Where the chat's clips read their poster, length and marks. Absent, a row shows no picture. */
  videoAttachments?: ChatVideoAttachments
  /** Opens every row's fold, for a showcase scene. */
  initialExpanded?: boolean
}

interface RowProps {
  recording: ChatRecordingRef
  onChange?: (next: ChatRecordingRef) => void
  onRemove?: () => void
  initialExpanded: boolean
  posterUrl?: string | null
  length?: string
  markCount: number
  marks?: ReactNode
}

function RecordingRow({
  recording,
  onChange,
  onRemove,
  initialExpanded,
  posterUrl,
  length,
  markCount,
  marks,
}: RowProps) {
  const { theme } = useNativeTheme()
  const [expanded, setExpanded] = useState(initialExpanded)
  const toggleLabel = expanded ? CHAT_RECORDING_TEXT.collapse : CHAT_RECORDING_TEXT.expand
  const facts = [length, markCount ? CHAT_RECORDING_TEXT.marks(markCount) : '']
    .filter(Boolean)
    .join(CHAT_RECORDING_TEXT.separator)
  const iconButton = {
    width: 36,
    height: 36,
    borderRadius: nativeRadii[3],
    borderWidth: 1,
    borderColor: theme.border.default,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.surface.raised,
  } as const
  return (
    <View
      style={{
        gap: nativeSpace[3],
        padding: nativeSpace[3],
        borderRadius: 10,
        borderWidth: 1,
        borderColor: theme.border.subtle,
        backgroundColor: theme.surface.raised,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: nativeSpace[3] }}>
        <View
          style={{
            width: 72,
            height: 44,
            overflow: 'hidden',
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: nativeRadii[2],
            backgroundColor: theme.surface.muted,
          }}
        >
          {posterUrl ? (
            <Image
              source={{ uri: posterUrl }}
              resizeMode="cover"
              accessibilityIgnoresInvertColors
              style={{ position: 'absolute', width: '100%', height: '100%' }}
            />
          ) : (
            <IconVideo size={20} color={theme.text.muted} />
          )}
          {length ? (
            <Text
              style={{
                position: 'absolute',
                right: 2,
                bottom: 2,
                paddingHorizontal: 3,
                borderRadius: 2,
                fontSize: 10,
                color: '#fff',
                backgroundColor: 'rgba(0,0,0,0.7)',
              }}
            >
              {length}
            </Text>
          ) : null}
        </View>
        <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
          <Text
            numberOfLines={1}
            style={{ fontSize: 14, fontWeight: '600', color: theme.text.primary }}
          >
            {recordingTitle(recording.source)}
          </Text>
          {facts ? <Text style={{ fontSize: 11, color: theme.text.muted }}>{facts}</Text> : null}
          <Text style={{ fontSize: 12, color: theme.text.secondary }}>
            {recordingDraftLine(recording)}
          </Text>
        </View>
        <View style={{ gap: 4 }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={toggleLabel}
            accessibilityState={{ expanded }}
            onPress={() => setExpanded(!expanded)}
            style={iconButton}
          >
            <View style={{ transform: [{ rotate: expanded ? '180deg' : '0deg' }] }}>
              <IconChevronDown size={16} color={theme.text.secondary} />
            </View>
          </Pressable>
          {onRemove ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={CHAT_RECORDING_TEXT.remove}
              onPress={onRemove}
              style={iconButton}
            >
              <IconClose size={16} color={theme.text.secondary} />
            </Pressable>
          ) : null}
        </View>
      </View>
      {expanded ? (
        <View
          style={{
            gap: nativeSpace[3],
            borderTopWidth: 1,
            borderTopColor: theme.border.subtle,
            paddingTop: nativeSpace[3],
          }}
        >
          {marks}
          <Text style={{ fontSize: 12, fontWeight: '600', color: theme.text.secondary }}>
            {CHAT_RECORDING_TEXT.inMessageHeading}
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: nativeSpace[2] }}>
            {recordingTickRows(recording).map((row) => (
              <Pressable
                key={row.stream}
                accessibilityRole="checkbox"
                accessibilityLabel={row.label}
                accessibilityState={{ checked: row.ticked, disabled: !onChange || row.fixed }}
                disabled={!onChange || row.fixed}
                onPress={() => onChange?.(withRecordingTick(recording, row.stream))}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 4,
                  paddingHorizontal: nativeSpace[3],
                  paddingVertical: nativeSpace[1],
                  borderRadius: nativeRadii.round,
                  borderWidth: 1,
                  borderColor: row.ticked ? theme.accent.primary : theme.border.subtle,
                  backgroundColor: row.ticked ? theme.accent.softBg : 'transparent',
                }}
              >
                {row.ticked ? <IconCheck size={12} color={theme.accent.primary} /> : null}
                <Text
                  style={{
                    fontSize: 12,
                    color: row.ticked ? theme.text.primary : theme.text.secondary,
                  }}
                >
                  {row.name}
                </Text>
              </Pressable>
            ))}
          </View>
          <Text style={{ fontSize: 11, color: theme.text.muted }}>
            {CHAT_RECORDING_TEXT.keptNote}
          </Text>
        </View>
      ) : null}
    </View>
  )
}

function ClipRecordingRow({
  clip,
  chat,
  ...row
}: Omit<RowProps, 'posterUrl' | 'length' | 'markCount' | 'marks'> & {
  clip: string
  chat: ChatVideoAttachments
}) {
  const { digest } = useVideoDigest(chat, clip)
  const view = useMemo(() => videoAttachmentView(digest), [digest])
  const { stillUrl } = useChatVideoMedia(chat, clip, view.poster)
  const marked = chat.marks ? recordingMarksOf(chat.marks.items, row.recording) : []
  const timeline = useVideoTimeline(chat, clip, marked.length > 0)
  const marks = chat.marks
  return (
    <RecordingRow
      {...row}
      posterUrl={stillUrl}
      {...(view.length ? { length: view.length } : {})}
      markCount={marked.length}
      {...(marks && marked.length
        ? {
            marks: (
              <ComposerVideoMarks
                rows={composerVideoMarkRows(marks.items, clip, timeline)}
                onNote={marks.setNote}
                onRemove={marks.remove}
              />
            ),
          }
        : {})}
    />
  )
}

/**
 * The recordings waiting in the composer, as rows like its notes: the clip's picture and length,
 * what was recorded, the marks counted, and what goes in the message versus what stays in the
 * recording. The chevron opens the marks and a tick per stream; × takes the recording and its
 * marks off. Native peer of web's `ComposerRecordingRows`.
 */
export default function ComposerRecordingRows({
  recordings,
  onChangeRecordings,
  videoAttachments,
  initialExpanded = false,
}: ComposerRecordingRowsProps) {
  if (!recordings.length) return null
  const remove = (ref: ChatRecordingRef) => {
    const marks = videoAttachments?.marks
    if (marks)
      for (const mark of recordingMarksOf(marks.items, ref)) marks.remove(videoMarkKey(mark))
    onChangeRecordings?.(withoutRecording(recordings, ref.bundle))
  }
  return (
    <View
      accessibilityLabel={CHAT_RECORDING_TEXT.recordingsOnMessage}
      style={{ gap: nativeSpace[2] }}
    >
      {recordings.map((ref) => {
        const row = {
          recording: ref,
          initialExpanded,
          ...(onChangeRecordings
            ? {
                onChange: (next: ChatRecordingRef) =>
                  onChangeRecordings(replaceRecording(recordings, next)),
                onRemove: () => remove(ref),
              }
            : {}),
        }
        return ref.clip && videoAttachments ? (
          <ClipRecordingRow key={ref.bundle} clip={ref.clip} chat={videoAttachments} {...row} />
        ) : (
          <RecordingRow key={ref.bundle} markCount={0} {...row} />
        )
      })}
    </View>
  )
}
