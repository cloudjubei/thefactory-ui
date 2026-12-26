import { useState } from 'react'
import { View } from 'react-native'
import {
  REMOTE_BROWSER_TEXT,
  SIGN_IN_SESSION_TEXT as TEXT,
  type RemoteBrowserInput,
} from '../../../headless'
import { nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { Button } from '../../primitives/Button'
import { Input } from '../../primitives/Input'
import { Switch } from '../../primitives/Switch'

export type PageTypeRowProps = {
  /** The page takes input now. */
  live: boolean
  onSend: (input: RemoteBrowserInput) => void
}

const KEYS: readonly { key: string; label: string }[] = [
  { key: 'Tab', label: TEXT.tab },
  { key: 'Enter', label: TEXT.enter },
  { key: 'Backspace', label: TEXT.backspace },
]

/**
 * The keys a phone does not have for a picture of a page: a line that types into whatever field the
 * person tapped, and the keys a form needs. The text goes to the page when sent and is kept
 * nowhere, and it can be hidden as it is typed.
 */
export default function PageTypeRow({ live, onSend }: PageTypeRowProps) {
  const { theme } = useNativeTheme()
  const [typed, setTyped] = useState('')
  const [hidden, setHidden] = useState(false)
  const type = () => {
    if (!typed || !live) return
    onSend({ kind: 'text', text: typed })
    setTyped('')
  }
  return (
    <View
      style={{
        gap: nativeSpace[2],
        paddingHorizontal: nativeSpace[2],
        paddingVertical: nativeSpace[2],
        borderTopWidth: 1,
        borderTopColor: theme.border.subtle,
        backgroundColor: theme.surface.raised,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: nativeSpace[2] }}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Input
            size="sm"
            accessibilityLabel={REMOTE_BROWSER_TEXT.typeOnPage}
            placeholder={REMOTE_BROWSER_TEXT.typeOnPage}
            value={typed}
            disabled={!live}
            secureTextEntry={hidden}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="off"
            returnKeyType="send"
            submitBehavior="submit"
            onChangeText={setTyped}
            onSubmitEditing={type}
          />
        </View>
        <Button size="sm" disabled={!typed || !live} onPress={type}>
          {TEXT.type}
        </Button>
      </View>
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: nativeSpace[2],
        }}
      >
        {KEYS.map(({ key, label }) => (
          <Button
            key={key}
            size="sm"
            variant="secondary"
            disabled={!live}
            onPress={() => onSend({ kind: 'key', key })}
          >
            {label}
          </Button>
        ))}
        <View style={{ flex: 1 }} />
        <Switch checked={hidden} onCheckedChange={setHidden} label={TEXT.typeHide} />
      </View>
    </View>
  )
}
