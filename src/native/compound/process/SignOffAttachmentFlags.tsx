import { Text, View } from 'react-native'
import { SIGN_OFF_ATTACHMENTS_TEXT as copy, type SignOffAttachmentFlag } from '../../../headless'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import Alert from '../../primitives/Alert'
import { Button } from '../../primitives/Button'

export type SignOffAttachmentFlagsProps = {
  flags: readonly SignOffAttachmentFlag[]
  /** Opens the message to reword the lines; left out, the lines are only named. */
  onEdit?: () => void
}

/** Native peer of web's `SignOffAttachmentFlags`: removed attachments whose lines still speak of them. */
export default function SignOffAttachmentFlags({ flags, onEdit }: SignOffAttachmentFlagsProps) {
  const { theme } = useNativeTheme()
  if (flags.length === 0) return null
  return (
    <Alert variant="info">
      <View style={{ gap: 6 }}>
        {flags.map((flag) => (
          <View key={flag.name} style={{ gap: 4 }}>
            <Text style={{ color: theme.text.primary }}>{copy.flagged(flag.name)}</Text>
            {flag.lines.map((line) => (
              <Text key={line} style={{ fontFamily: 'monospace', color: theme.text.primary }}>
                {line}
              </Text>
            ))}
          </View>
        ))}
        {onEdit ? (
          <View style={{ flexDirection: 'row' }}>
            <Button size="sm" variant="secondary" onPress={onEdit}>
              {copy.editMessage}
            </Button>
          </View>
        ) : null}
      </View>
    </Alert>
  )
}
