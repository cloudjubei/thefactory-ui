import { Pressable, Text, View } from 'react-native'
import { APP_NOTE_TEXT } from '../../../headless/utils/appNotesConstants'
import type { AppPageMark } from '../../../headless/utils/appNotesTypes'
import { useNativeTheme } from '../../hooks/useNativeTheme'

export interface AppPageNotesProps {
  marks: readonly AppPageMark[]
  numbers: boolean
  linkedNoteId?: string | null
  flashNoteId?: string | null
  onLinkNote?: (id: string | null) => void
}

const PAD = 4
const AGENT_BADGE_PREFIX = new RegExp(`^${APP_NOTE_TEXT.agentBadge}`)

/** Notes drawn over a page: outline and numbered badge each, the agent's in its colour; a press on a badge links its row. Native peer of web's `AppPageNotes`. */
export default function AppPageNotes({
  marks,
  numbers,
  linkedNoteId,
  flashNoteId,
  onLinkNote,
}: AppPageNotesProps) {
  const { theme, status } = useNativeTheme()
  return (
    <View
      pointerEvents="box-none"
      style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, overflow: 'hidden' }}
    >
      {marks.map((mark) => {
        const linked = linkedNoteId === mark.id
        const flashing = flashNoteId === mark.id
        if (!numbers && !linked && !flashing) return null
        const color = mark.dimmed
          ? theme.text.muted
          : mark.agent
            ? status.running.bg
            : theme.accent.primary
        const faint = mark.dimmed && !linked && !flashing
        const box =
          mark.kind === 'element'
            ? {
                left: mark.box.x - PAD,
                top: mark.box.y - PAD,
                width: mark.box.width + PAD * 2,
                height: mark.box.height + PAD * 2,
              }
            : { left: mark.box.x, top: mark.box.y, width: mark.box.width, height: mark.box.height }
        return (
          <View
            key={mark.id}
            testID={`note-mark-${mark.id}`}
            pointerEvents="box-none"
            style={faint ? { opacity: 0.6 } : undefined}
          >
            <View
              pointerEvents="none"
              style={{
                position: 'absolute',
                ...box,
                borderRadius: 6,
                borderWidth: linked || flashing ? 3 : 2,
                borderStyle: mark.kind === 'area' ? 'dashed' : 'solid',
                borderColor: color,
                opacity: flashing ? 0.85 : 1,
              }}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={
                mark.agent
                  ? APP_NOTE_TEXT.agentNote(Number(mark.badge.replace(AGENT_BADGE_PREFIX, '')))
                  : mark.badge
              }
              onPress={() => onLinkNote?.(linked ? null : mark.id)}
              style={{
                position: 'absolute',
                left: box.left + box.width - 11,
                top: box.top - 11,
                minWidth: 22,
                height: 22,
                borderRadius: 11,
                paddingHorizontal: 4,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: color,
                borderWidth: 2,
                borderColor: '#ffffff',
              }}
            >
              <Text style={{ fontSize: 12, fontWeight: '600', color: '#ffffff' }}>
                {mark.badge}
              </Text>
            </Pressable>
          </View>
        )
      })}
    </View>
  )
}
