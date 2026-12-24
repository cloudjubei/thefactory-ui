import { Linking, Text, type StyleProp, type TextStyle } from 'react-native'
import { linkedTextParts } from '../../headless/utils/linkedTextUtils'
import { useNativeTheme } from '../hooks/useNativeTheme'

export type LinkedTextProps = {
  /** Words that may name web pages, such as a failed sign-in's reason. */
  text: string
  /** How the words are written, such as an alert's text style. */
  style?: StyleProp<TextStyle>
}

/**
 * Text whose web pages are links, each named by the site it opens, opening in
 * the device's own browser: a failed sign-in that names the page to verify an
 * account on shows that page as a link the person presses. A link reads in the
 * accent's soft colour, which stays readable on an error alert.
 */
export default function LinkedText({ text, style }: LinkedTextProps) {
  const { theme } = useNativeTheme()
  return (
    <Text style={style}>
      {linkedTextParts(text).map((part, index) =>
        part.kind === 'text' ? (
          part.text
        ) : (
          <Text
            key={index}
            accessibilityRole="link"
            onPress={() => void Linking.openURL(part.url).catch(() => undefined)}
            style={{ color: theme.accent.softFg, textDecorationLine: 'underline' }}
          >
            {part.label}
          </Text>
        ),
      )}
    </Text>
  )
}
