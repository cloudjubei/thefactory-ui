import { Pressable, Text, View } from 'react-native'
import { appNoteGroups } from '../../../headless/utils/appNoteGroups'
import { APP_NOTE_TEXT } from '../../../headless/utils/appNotesConstants'
import type { AppNote, AppNoteRow } from '../../../headless/utils/appNotesTypes'
import { sentNoteWhere } from '../../../headless/utils/chatRecordingView'
import { nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { IconChevronRight } from '../../icons'
import AppNoteGroupHead from './AppNoteGroupHead'
import AppNoteNumber from './AppNoteNumber'
import AppNotePicture from './AppNotePicture'
import type { NativeAttachmentImages } from './chatNativeTypes'

export interface SentAppNotesProps {
  notes: readonly AppNote[]
  /** Where a note's screenshot is read from: the chat's `attachmentImages.sourceOf`. */
  pictureSourceOf?: NativeAttachmentImages['sourceOf']
  align?: 'start' | 'end'
  /** Opens a note where it was made; left out, the rows only read. */
  onOpenNote?: (noteId: string) => void
  /** The sent note the chat last opened: its row is marked, so it reads as the one opened on return. */
  openNoteId?: string
}

/**
 * A message's notes under it: number, picture, what it points at, where on Overseer a note of
 * Overseer itself was made, and its note; an agent's in its colour. The notes sit in groups under
 * the name of the file or page they are on, each keeping its number. Where the chat opens notes, a
 * tap on a row opens it where it was made; the row of the note last opened is marked. Native peer of web's `SentAppNotes`.
 */
export default function SentAppNotes({
  notes,
  pictureSourceOf,
  align = 'end',
  onOpenNote,
  openNoteId,
}: SentAppNotesProps) {
  const { theme } = useNativeTheme()
  const byId = new Map(notes.map((note) => [note.id, note]))
  const groups = appNoteGroups(notes)
  const row = (item: AppNoteRow) => {
    const note = byId.get(item.id)
    const where = note ? sentNoteWhere(note) : ''
    const face = (
      <>
        <View accessibilityLabel={item.agent ? APP_NOTE_TEXT.agentNote(item.number) : undefined}>
          <AppNoteNumber number={item.number} agent={item.agent} />
        </View>
        <AppNotePicture
          row={item}
          size="small"
          source={item.screenshotFile ? pictureSourceOf?.(item.screenshotFile) : undefined}
        />
        <Text style={{ flex: 1, flexShrink: 1, fontSize: 13, color: theme.text.primary }}>
          <Text style={{ fontWeight: '600' }}>{item.label}</Text>
          {where ? (
            <Text style={{ fontSize: 11, color: theme.text.muted }}>{` ${where}`}</Text>
          ) : null}
          {item.comment ? (
            <Text style={{ color: theme.text.secondary }}>{` — ${item.comment}`}</Text>
          ) : null}
        </Text>
        {onOpenNote ? <IconChevronRight size={14} color={theme.text.muted} /> : null}
      </>
    )
    const open = item.id === openNoteId
    const style = {
      flexDirection: 'row',
      alignItems: 'center',
      gap: nativeSpace[3],
      paddingHorizontal: nativeSpace[3],
      paddingVertical: nativeSpace[2],
      borderRadius: 8,
      borderWidth: 1,
      borderColor: open ? theme.accent.primary : theme.border.subtle,
      backgroundColor: open ? theme.accent.softBg : theme.surface.raised,
    } as const
    return onOpenNote ? (
      <Pressable
        key={item.id}
        accessibilityRole="button"
        accessibilityLabel={
          item.agent
            ? APP_NOTE_TEXT.openAgentNote(item.number)
            : APP_NOTE_TEXT.openNote(item.number)
        }
        accessibilityState={{ selected: open }}
        onPress={() => onOpenNote(item.id)}
        style={style}
      >
        {face}
      </Pressable>
    ) : (
      <View key={item.id} style={style}>
        {face}
      </View>
    )
  }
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
      {groups.map((group) => (
        <View
          key={group.key}
          accessibilityLabel={APP_NOTE_TEXT.group(group.name, group.count)}
          style={{ gap: 4 }}
        >
          <AppNoteGroupHead group={group} />
          {group.rows.map(row)}
        </View>
      ))}
    </View>
  )
}
