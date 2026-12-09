import { Text, View } from 'react-native'
import type { ChatRecordingRef, VideoMarkedMoment } from 'thefactory-tools/types'
import type { ChatVideoAttachments } from '../../../headless'
import { useProjectsOptional } from '../../../headless/contexts/ProjectsContext'
import { recordingSentLine, sentRecordingTitle } from '../../../headless/utils/chatRecordingView'
import { CHAT_RECORDING_TEXT } from '../../../headless/utils/chatRecordingViewConstants'
import { nativeRadii, nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { IconVideo } from '../../icons'
import ChatVideoAttachment from './ChatVideoAttachment'

export interface SentRecordingsProps {
  recordings: readonly ChatRecordingRef[]
  /** The moments the message marked: those on a recording's clip show under its card. */
  videoMarks?: VideoMarkedMoment[]
  /** Where the chat's clips play from. Absent, a recording shows its heading and line only. */
  videoAttachments?: ChatVideoAttachments
  /** `end` under a person's message, `start` under an agent's reply. */
  align?: 'start' | 'end'
}

/**
 * The recordings a message carried, under it: each clip's card with its length and play, the
 * marks with their notes, then what was recorded, about which project, and what stayed in the
 * recording and what went in the message. Native peer of web's `SentRecordings`; mobile plays
 * the recordings the other clients send.
 */
export default function SentRecordings({
  recordings,
  videoMarks,
  videoAttachments,
  align = 'end',
}: SentRecordingsProps) {
  const { theme } = useNativeTheme()
  const projects = useProjectsOptional()?.allProjects
  const side = align === 'end' ? 'flex-end' : 'flex-start'
  return (
    <View
      accessibilityLabel={CHAT_RECORDING_TEXT.recordingsOnMessage}
      style={{ marginTop: nativeSpace[2], gap: nativeSpace[2], alignItems: side }}
    >
      {recordings.map((ref) => {
        const line = recordingSentLine(ref)
        const playable = !!ref.clip && !!videoAttachments
        return (
          <View
            key={ref.bundle}
            style={{ gap: nativeSpace[2], alignItems: side, maxWidth: '100%' }}
          >
            {ref.clip && videoAttachments ? (
              <ChatVideoAttachment
                path={ref.clip}
                chat={videoAttachments}
                place="sent"
                fallback={null}
                {...(videoMarks?.length ? { sentMarks: videoMarks } : {})}
              />
            ) : null}
            <View
              style={{
                width: 208,
                maxWidth: '100%',
                gap: 2,
                paddingHorizontal: nativeSpace[3],
                paddingVertical: nativeSpace[2],
                borderRadius: nativeRadii[3],
                borderWidth: 1,
                borderColor: theme.border.subtle,
                backgroundColor: theme.surface.overlay,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                {playable ? null : <IconVideo size={14} color={theme.text.muted} />}
                <Text
                  style={{
                    flexShrink: 1,
                    fontSize: 11,
                    fontWeight: '600',
                    color: theme.text.primary,
                  }}
                >
                  {sentRecordingTitle(ref, projects)}
                </Text>
              </View>
              {line ? (
                <Text style={{ fontSize: 11, color: theme.text.secondary }}>{line}</Text>
              ) : null}
            </View>
          </View>
        )
      })}
    </View>
  )
}
