import { Text, View } from 'react-native'
import { appNoteRows } from '../../../headless/utils/appNotes'
import { APP_NOTE_TEXT } from '../../../headless/utils/appNotesConstants'
import type { AppNote } from '../../../headless/utils/appNotesTypes'
import { sentNoteWhere } from '../../../headless/utils/chatRecordingView'
import { nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import AppNoteNumber from './AppNoteNumber'
import AppNotePicture from './AppNotePicture'
import type { NativeAttachmentImages } from './chatNativeTypes'

export interface SentAppNotesProps {
  notes: readonly AppNote[]
  /** Where a note's screenshot is read from: the chat's `attachmentImages.sourceOf`. */
  pictureSourceOf?: NativeAttachmentImages['sourceOf']
  align?: 'start' | 'end'
}

/** A message's notes under it: number, picture, what it points at, where on Overseer a note of Overseer itself was made, and its note; an agent's in its colour. Native peer of web's `SentAppNotes`. */
export default function SentAppNotes({ notes, pictureSourceOf, align = 'end' }: SentAppNotesProps) {
  const { theme } = useNativeTheme()
  const rows = appNoteRows(notes)
  return (
    <View
      accessibilityLabel={APP_NOTE_TEXT.notesOnMessage}
      style={{
        marginTop: nativeSpace[2],
        gap: 4,
        maxWidth: '88%',
        alignSelf: align === 'end' ? 'flex-end' : 'flex-start',
      }}
    >
      {rows.map((row, index) => {
        const where = notes[index] ? sentNoteWhere(notes[index]) : ''
        return (
          <View
            key={row.id}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: nativeSpace[3],
              paddingHorizontal: nativeSpace[3],
              paddingVertical: nativeSpace[2],
              borderRadius: 8,
              borderWidth: 1,
              borderColor: theme.border.subtle,
              backgroundColor: theme.surface.raised,
            }}
          >
            <View accessibilityLabel={row.agent ? APP_NOTE_TEXT.agentNote(row.number) : undefined}>
              <AppNoteNumber number={row.number} agent={row.agent} />
            </View>
            <AppNotePicture
              row={row}
              size="small"
              source={row.screenshotFile ? pictureSourceOf?.(row.screenshotFile) : undefined}
            />
            <Text style={{ flexShrink: 1, fontSize: 13, color: theme.text.primary }}>
              <Text style={{ fontWeight: '600' }}>{row.label}</Text>
              {where ? (
                <Text style={{ fontSize: 11, color: theme.text.muted }}>{` ${where}`}</Text>
              ) : null}
              {row.comment ? (
                <Text style={{ color: theme.text.secondary }}>{` — ${row.comment}`}</Text>
              ) : null}
            </Text>
          </View>
        )
      })}
    </View>
  )
}
