import { useMemo, useRef } from 'react'
import { PanResponder, Pressable, ScrollView, Text, View } from 'react-native'
import { APP_NOTE_TEXT } from '../../../../headless/utils/appNotesConstants'
import type { AppNote, AppNoteRow } from '../../../../headless/utils/appNotesTypes'
import { NOTES_EDGE_SWIPE, NOTES_PANEL_TEXT } from '../../../../headless/utils/notesPanelConstants'
import type { NotesPanelView } from '../../../../headless/utils/notesPanelTypes'
import { nativeAlpha, nativeRadii, nativeSpace } from '../../../../tokens/native'
import { useNativeTheme } from '../../../hooks/useNativeTheme'
import { IconChevronLeft, IconClose, IconEye, IconPin } from '../../../icons'
import AppNoteNumber from '../AppNoteNumber'
import AppNotePicture from '../AppNotePicture'
import NoteCommentInput from '../NoteCommentInput'
import type { NativeAttachmentImages } from '../chatNativeTypes'
import { NOTES_PANEL_PHONE_WIDTH_SHARE, NOTES_TAB_WIDTH } from './attachmentViewerConstants'

export interface AttachmentNotesPanelProps {
  view: NotesPanelView
  onReveal: () => void
  onHide: () => void
  onTogglePin?: () => void
  onSelect: (noteId: string | null) => void
  /** Goes to the note on the file and flashes it. */
  onShowNote: (noteId: string) => void
  /** The composer's notes, so the person's own rows can be changed and removed here. */
  notes?: readonly AppNote[]
  onChangeNotes?: (notes: AppNote[]) => void
  pictureSourceOf?: NativeAttachmentImages['sourceOf']
}

/**
 * The one notes panel of a file's viewer on the phone: while hidden, a tab with the count in its
 * own column on the right edge, so it never lies over the file (its ticks, flags and badges); a
 * tap on it, or the viewer's swipe in from the edge, slides the notes over the file. Its
 * sections are the person's (editable and removable while in the composer) and the agent's (in its
 * colour, read only). A tap on the file, Hide or a swipe back puts it away. Where the panel offers
 * Pin (a wide screen), pinned it takes its own space beside the file.
 */
export default function AttachmentNotesPanel({
  view,
  onReveal,
  onHide,
  onTogglePin,
  onSelect,
  onShowNote,
  notes,
  onChangeNotes,
  pictureSourceOf,
}: AttachmentNotesPanelProps) {
  const { theme, status } = useNativeTheme()
  const latest = useRef(onHide)
  latest.current = onHide
  const back = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, { dx, dy }) => dx > 12 && Math.abs(dx) > Math.abs(dy),
        onPanResponderRelease: (_, { dx }) => {
          if (dx >= NOTES_EDGE_SWIPE.distancePx) latest.current()
        },
      }),
    [],
  )
  const pinned = view.shown === 'pinned'
  const open = view.shown !== 'hidden'

  const row = (item: AppNoteRow, editable: boolean, agent: boolean, faded = false) => {
    const selected = view.selectedNoteId === item.id
    const iconButton = {
      width: 32,
      height: 32,
      borderRadius: nativeRadii[3],
      borderWidth: 1,
      borderColor: theme.border.default,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.surface.raised,
    } as const
    const canEdit = editable && !!onChangeNotes && !!notes
    return (
      <Pressable
        key={item.id}
        accessibilityLabel={item.label}
        accessibilityState={{ selected }}
        onPress={() => onSelect(selected ? null : item.id)}
        style={{
          flexDirection: 'row',
          alignItems: 'flex-start',
          gap: nativeSpace[3],
          padding: nativeSpace[3],
          borderRadius: 10,
          borderWidth: selected ? 2 : 1,
          borderColor: selected
            ? agent
              ? status.running.bg
              : theme.accent.primary
            : theme.border.subtle,
          backgroundColor: theme.surface.raised,
          opacity: faded ? 0.6 : 1,
        }}
      >
        <View
          accessibilityLabel={agent ? APP_NOTE_TEXT.agentNote(item.number) : undefined}
          style={{ marginTop: 2 }}
        >
          <AppNoteNumber number={item.number} agent={agent} />
        </View>
        <AppNotePicture
          row={item}
          {...(item.screenshotFile && pictureSourceOf
            ? { source: pictureSourceOf(item.screenshotFile) }
            : {})}
        />
        <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
          {faded ? (
            <>
              <Text
                numberOfLines={1}
                style={{ fontSize: 14, fontWeight: '600', color: theme.text.primary }}
              >
                {item.label}
              </Text>
              <View testID="app-note-where-line">
                <Text style={{ fontSize: 11, color: theme.text.muted }}>{item.where}</Text>
              </View>
            </>
          ) : (
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
              <Text
                numberOfLines={1}
                style={{
                  flexShrink: 0,
                  maxWidth: '70%',
                  fontSize: 14,
                  fontWeight: '600',
                  color: theme.text.primary,
                }}
              >
                {item.label}
              </Text>
              <Text
                numberOfLines={1}
                style={{ flexShrink: 1, fontSize: 11, color: theme.text.muted }}
              >
                {item.where}
              </Text>
            </View>
          )}
          {canEdit ? (
            <NoteCommentInput
              label={APP_NOTE_TEXT.noteFor(item.number)}
              value={item.comment}
              minHeight={36}
              onChangeText={(comment) =>
                onChangeNotes(
                  notes.map((note) => (note.id === item.id ? { ...note, comment } : note)),
                )
              }
            />
          ) : item.comment ? (
            <Text style={{ fontSize: 14, color: theme.text.primary }}>{item.comment}</Text>
          ) : null}
        </View>
        <View style={{ gap: 4 }}>
          {item.showable ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={APP_NOTE_TEXT.showOnPage}
              onPress={() => onShowNote(item.id)}
              style={iconButton}
            >
              <IconEye size={14} color={theme.text.secondary} />
            </Pressable>
          ) : null}
          {canEdit ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={APP_NOTE_TEXT.remove(item.number)}
              onPress={() => onChangeNotes(notes.filter((note) => note.id !== item.id))}
              style={iconButton}
            >
              <IconClose size={14} color={theme.text.secondary} />
            </Pressable>
          ) : null}
        </View>
      </Pressable>
    )
  }

  const panel = (
    <View
      accessibilityLabel={view.title}
      {...(pinned ? {} : back.panHandlers)}
      style={{
        width: pinned ? 320 : `${NOTES_PANEL_PHONE_WIDTH_SHARE * 100}%`,
        ...(pinned
          ? { borderLeftWidth: 1 }
          : { position: 'absolute', top: 0, right: 0, bottom: 0, borderLeftWidth: 1 }),
        borderLeftColor: theme.border.subtle,
        backgroundColor: theme.surface.base,
        shadowColor: '#000000',
        shadowOpacity: pinned ? 0 : 0.18,
        shadowRadius: 16,
        elevation: pinned ? 0 : 8,
      }}
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: nativeSpace[3],
          paddingHorizontal: nativeSpace[4],
          paddingVertical: nativeSpace[3],
          borderBottomWidth: 1,
          borderBottomColor: theme.border.subtle,
        }}
      >
        <View style={{ flex: 1, minWidth: 0 }}>
          {view.caption ? (
            <Text
              numberOfLines={1}
              style={{
                fontSize: 10,
                fontWeight: '600',
                letterSpacing: 0.4,
                textTransform: 'uppercase',
                color: theme.text.secondary,
              }}
            >
              {view.caption}
            </Text>
          ) : null}
          <Text
            accessibilityRole="header"
            numberOfLines={1}
            style={{ fontSize: 14, fontWeight: '600', color: theme.text.primary }}
          >
            {`${view.title} · ${view.count}`}
          </Text>
        </View>
        {view.pin.shown && onTogglePin ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={view.pin.label}
            accessibilityState={{ selected: view.pin.pressed }}
            onPress={onTogglePin}
            style={{
              width: 30,
              height: 30,
              borderRadius: nativeRadii[2],
              borderWidth: 1,
              borderColor: view.pin.pressed ? theme.accent.primary : theme.border.default,
              backgroundColor: view.pin.pressed
                ? nativeAlpha(theme.accent.primary, 0.1)
                : theme.surface.raised,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <IconPin
              size={15}
              color={view.pin.pressed ? theme.accent.primary : theme.text.secondary}
            />
          </Pressable>
        ) : null}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={view.hideLabel}
          onPress={onHide}
          style={{
            width: 30,
            height: 30,
            borderRadius: nativeRadii[2],
            borderWidth: 1,
            borderColor: theme.border.default,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <IconClose size={14} color={theme.text.secondary} />
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={{ gap: nativeSpace[2], padding: nativeSpace[4] }}>
        {view.sections.map((section) => (
          <View key={section.id} style={{ gap: nativeSpace[2] }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 }}>
              {section.agent ? (
                <View
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: 4,
                    backgroundColor: status.running.bg,
                  }}
                />
              ) : null}
              <Text style={{ fontSize: 12, fontWeight: '600', color: theme.text.secondary }}>
                {section.title}
              </Text>
            </View>
            {(
              section.entries ?? section.rows.map((item) => ({ kind: 'note' as const, row: item }))
            ).map((entry) =>
              entry.kind === 'page' ? (
                <View
                  key={entry.key}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingTop: 4 }}
                >
                  <Text
                    style={{
                      fontSize: 11,
                      fontWeight: '600',
                      color: theme.text.secondary,
                      fontVariant: ['tabular-nums'],
                    }}
                  >
                    {entry.time}
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={{ flexShrink: 1, fontSize: 11, color: theme.text.primary }}
                  >
                    {entry.name}
                  </Text>
                  {entry.address !== entry.name ? (
                    <Text
                      numberOfLines={1}
                      style={{ flexShrink: 1, fontSize: 11, color: theme.text.muted }}
                    >
                      {`· ${entry.address}`}
                    </Text>
                  ) : null}
                  <View
                    style={{
                      flex: 1,
                      minWidth: 16,
                      height: 1,
                      backgroundColor: theme.border.subtle,
                    }}
                  />
                </View>
              ) : (
                row(entry.row, section.editable, section.agent, !!section.faded)
              ),
            )}
          </View>
        ))}
        {view.empty ? (
          <View
            style={{
              padding: nativeSpace[4],
              borderWidth: 1,
              borderStyle: 'dashed',
              borderColor: theme.border.default,
              borderRadius: 8,
            }}
          >
            <Text style={{ fontSize: 13, color: theme.text.muted }}>{view.empty}</Text>
          </View>
        ) : null}
      </ScrollView>
      {view.more ? (
        <Text
          style={{
            paddingHorizontal: nativeSpace[4],
            paddingVertical: nativeSpace[3],
            borderTopWidth: 1,
            borderTopColor: theme.border.subtle,
            fontSize: 12,
            color: theme.text.secondary,
          }}
        >
          {view.more}
        </Text>
      ) : null}
    </View>
  )

  if (pinned) return panel
  if (open)
    return (
      <View
        pointerEvents="box-none"
        style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }}
      >
        <Pressable
          accessibilityLabel={view.hideLabel}
          onPress={onHide}
          style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }}
        />
        {panel}
      </View>
    )
  if (!view.tab.shown) return null
  return (
    <View
      testID="notes-tab-column"
      style={{
        width: NOTES_TAB_WIDTH,
        justifyContent: 'center',
        borderLeftWidth: 1,
        borderLeftColor: theme.border.subtle,
        backgroundColor: theme.surface.raised,
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={view.tab.ariaLabel}
        onPress={onReveal}
        hitSlop={{ left: 8 }}
        style={{ alignItems: 'center', gap: 6, paddingVertical: 12 }}
      >
        <IconChevronLeft size={14} color={theme.text.secondary} />
        <View style={{ width: 16, height: 44, alignItems: 'center', justifyContent: 'center' }}>
          <Text
            style={{
              flexShrink: 0,
              width: 44,
              textAlign: 'center',
              fontSize: 12,
              fontWeight: '600',
              color: theme.text.primary,
              transform: [{ rotate: '-90deg' }],
            }}
          >
            {NOTES_PANEL_TEXT.tab}
          </Text>
        </View>
        <AppNoteNumber number={view.count} />
      </Pressable>
    </View>
  )
}
