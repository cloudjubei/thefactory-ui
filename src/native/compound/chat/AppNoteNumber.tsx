import { Text, View } from 'react-native'
import { useNativeTheme } from '../../hooks/useNativeTheme'

export interface AppNoteNumberProps {
  number: number
  agent?: boolean
}

/** A note's number, as its row, badge and sent message show it; an agent's in the agent's colour. Native peer of web's `AppNoteNumber`. */
export default function AppNoteNumber({ number, agent = false }: AppNoteNumberProps) {
  const { theme, status } = useNativeTheme()
  return (
    <View
      style={{
        minWidth: 20,
        height: 20,
        borderRadius: 10,
        paddingHorizontal: 4,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: agent ? status.running.bg : theme.accent.primary,
      }}
    >
      <Text
        style={{
          fontSize: 11,
          fontWeight: '600',
          color: agent ? status.running.fg : theme.text.onAccent,
        }}
      >
        {number}
      </Text>
    </View>
  )
}
