import { useState } from 'react'
import { Pressable, Text, TextInput, View } from 'react-native'
import { appNoteRows, appNotesSummary } from '../../../headless/utils/appNotes'
import { APP_NOTE_ROW_NARROW_PX, APP_NOTE_TEXT } from '../../../headless/utils/appNotesConstants'
import type { AppNote } from '../../../headless/utils/appNotesTypes'
import { nativeRadii, nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { IconChevronDown, IconClose, IconEye } from '../../icons'
import AppNoteNumber from './AppNoteNumber'
import AppNotePicture from './AppNotePicture'
import type { NativeAttachmentImages } from './chatNativeTypes'

export interface AppNoteRowsProps {
  notes: readonly AppNote[]
  onChangeNotes?: (notes: AppNote[]) => void
  pictures?: boolean
  /** Where a note's screenshot is read from: the chat's `attachmentImages.sourceOf`. */
  pictureSourceOf?: NativeAttachmentImages['sourceOf']
  onShowNote?: (id: string) => void
  linkedNoteId?: string | null
  onLinkNote?: (id: string | null) => void
}

/**
 * The notes waiting in the composer, as rows: number, picture, what it is and where it was made,
 * a note box that grows, Show on page and Remove; when narrow the note box takes a line of its own.
 * A chevron folds the list to one line. A press on a row links it with its badge on the page. Native peer of web's `AppNoteRows`.
 */
export default function AppNoteRows({
  notes,
  onChangeNotes,
  pictures = true,
  pictureSourceOf,
  onShowNote,
  linkedNoteId,
  onLinkNote,
}: AppNoteRowsProps) {
  const { theme } = useNativeTheme()
  const [collapsed, setCollapsed] = useState(false)
  const [width, setWidth] = useState(0)
  const narrow = width > 0 && width < APP_NOTE_ROW_NARROW_PX
  const rows = appNoteRows(notes)
  if (!rows.length) return null
  const toggleLabel = collapsed ? APP_NOTE_TEXT.expand : APP_NOTE_TEXT.collapse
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
      accessibilityLabel={APP_NOTE_TEXT.notesOnMessage}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      style={{ gap: nativeSpace[2] }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: nativeSpace[3] }}>
        <Text style={{ fontSize: 12, fontWeight: '600', color: theme.text.secondary }}>
          {APP_NOTE_TEXT.forAgent(APP_NOTE_TEXT.count(rows.length))}
        </Text>
        <Text numberOfLines={1} style={{ flex: 1, fontSize: 12, color: theme.text.muted }}>
          {collapsed ? appNotesSummary(rows) : ''}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={toggleLabel}
          accessibilityState={{ expanded: !collapsed }}
          onPress={() => setCollapsed(!collapsed)}
          hitSlop={8}
          style={{ transform: [{ rotate: collapsed ? '0deg' : '180deg' }] }}
        >
          <IconChevronDown size={16} color={theme.text.secondary} />
        </Pressable>
      </View>
      {collapsed
        ? null
        : rows.map((row) => {
            const linked = linkedNoteId === row.id
            const lead = (
              <>
                <View
                  accessibilityLabel={row.agent ? APP_NOTE_TEXT.agentNote(row.number) : undefined}
                  style={{ marginTop: 2 }}
                >
                  <AppNoteNumber number={row.number} agent={row.agent} />
                </View>
                {pictures ? (
                  <AppNotePicture
                    row={row}
                    source={row.screenshotFile ? pictureSourceOf?.(row.screenshotFile) : undefined}
                  />
                ) : null}
              </>
            )
            const head = (
              <>
                <Text
                  numberOfLines={1}
                  style={{ fontSize: 14, fontWeight: '600', color: theme.text.primary }}
                >
                  {row.label}
                </Text>
                <Text style={{ fontSize: 11, color: theme.text.muted }}>{row.where}</Text>
              </>
            )
            const note = (
              <TextInput
                accessibilityLabel={APP_NOTE_TEXT.noteFor(row.number)}
                placeholder={APP_NOTE_TEXT.notePlaceholder}
                placeholderTextColor={theme.text.muted}
                multiline
                value={row.comment}
                editable={!!onChangeNotes}
                onChangeText={(comment) =>
                  onChangeNotes?.(
                    notes.map((item) => (item.id === row.id ? { ...item, comment } : item)),
                  )
                }
                style={{
                  minHeight: 40,
                  fontSize: 14,
                  color: theme.text.primary,
                  borderWidth: 1,
                  borderColor: theme.border.subtle,
                  borderRadius: 6,
                  paddingHorizontal: 8,
                  paddingVertical: 6,
                  backgroundColor: theme.surface.base,
                }}
              />
            )
            const actions = (
              <View style={{ flexDirection: narrow ? 'row' : 'column', gap: 4 }}>
                {onShowNote && row.showable ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={APP_NOTE_TEXT.showOnPage}
                    onPress={() => onShowNote(row.id)}
                    style={iconButton}
                  >
                    <IconEye size={16} color={theme.text.secondary} />
                  </Pressable>
                ) : null}
                {onChangeNotes ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={APP_NOTE_TEXT.remove(row.number)}
                    onPress={() => onChangeNotes(notes.filter((item) => item.id !== row.id))}
                    style={iconButton}
                  >
                    <IconClose size={16} color={theme.text.secondary} />
                  </Pressable>
                ) : null}
              </View>
            )
            const line = {
              flexDirection: 'row',
              alignItems: 'flex-start',
              gap: nativeSpace[3],
            } as const
            return (
              <Pressable
                key={row.id}
                accessibilityLabel={row.label}
                onPress={() => onLinkNote?.(linked ? null : row.id)}
                style={{
                  gap: nativeSpace[3],
                  padding: nativeSpace[3],
                  borderRadius: 10,
                  borderWidth: linked ? 2 : 1,
                  borderColor: linked ? theme.accent.primary : theme.border.subtle,
                  backgroundColor: theme.surface.raised,
                }}
              >
                {narrow ? (
                  <>
                    <View style={line}>
                      {lead}
                      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>{head}</View>
                      {actions}
                    </View>
                    <View testID="app-note-line">{note}</View>
                  </>
                ) : (
                  <View style={line}>
                    {lead}
                    <View testID="app-note-body" style={{ flex: 1, minWidth: 0, gap: 4 }}>
                      {head}
                      {note}
                    </View>
                    {actions}
                  </View>
                )}
              </Pressable>
            )
          })}
    </View>
  )
}
