import { Text, View } from 'react-native'

import type { LooseDiscardNote } from '../../../../headless/utils/discardNotesTypes'
import { nativeRadii } from '../../../../tokens/native'
import { useNativeTheme } from '../../../hooks/useNativeTheme'
import { Button } from '../../../primitives/Button'

/** Web's `LooseDiscardNotes`: the places a discard left behind that no shown line stands for, and the decided ones with their undo. */
export function LooseDiscardNotes({
  notes,
  error,
  onAct,
}: {
  notes: readonly LooseDiscardNote[]
  error?: string | undefined
  onAct: (id: string) => void
}) {
  const { theme, status } = useNativeTheme()
  if (notes.length === 0 && !error) return null
  return (
    <View style={{ gap: 10 }}>
      {notes.map((note) => (
        <View key={note.id} style={{ gap: 6 }}>
          <Text style={{ fontSize: 12, color: theme.text.secondary }}>{note.text}</Text>
          {note.code ? (
            <Text
              style={{
                fontFamily: 'Menlo',
                fontSize: 11,
                padding: 6,
                borderRadius: nativeRadii[2],
                backgroundColor: theme.surface.muted,
                color: theme.text.primary,
              }}
            >
              {note.code}
            </Text>
          ) : null}
          <View style={{ flexDirection: 'row' }}>
            <Button size="sm" variant="secondary" onPress={() => onAct(note.id)}>
              {note.action}
            </Button>
          </View>
        </View>
      ))}
      {error ? <Text style={{ fontSize: 12, color: status.stuck.softFg }}>{error}</Text> : null}
    </View>
  )
}
