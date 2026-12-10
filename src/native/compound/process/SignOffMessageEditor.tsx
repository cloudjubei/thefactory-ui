import { Text, View } from 'react-native'
import {
  SIGN_OFF_ATTACHMENTS_TEXT as copy,
  type SignOffOutputDraftView,
  type UseSignOffAttachmentEdit,
} from '../../../headless'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import Alert from '../../primitives/Alert'
import { Button } from '../../primitives/Button'
import { Textarea } from '../../primitives/Textarea'
import SignOffAttachmentFlags from './SignOffAttachmentFlags'

export type SignOffMessageEditorProps = {
  label: string
  draft: SignOffOutputDraftView
  message: Pick<UseSignOffAttachmentEdit, 'words' | 'flags' | 'change' | 'save' | 'cancel'>
}

/** Native peer of web's `SignOffMessageEditor`: a Slack preview's message edited in place. */
export default function SignOffMessageEditor({ label, draft, message }: SignOffMessageEditorProps) {
  const { theme } = useNativeTheme()
  return (
    <View style={{ gap: 8 }}>
      <Text style={{ fontSize: 14, fontWeight: '600', color: theme.text.primary }}>{label}</Text>
      <SignOffAttachmentFlags flags={message.flags} />
      <Textarea
        accessibilityLabel={label}
        rows={12}
        value={message.words}
        onChangeText={message.change}
      />
      {draft.problem ? <Alert variant="error">{draft.problem}</Alert> : null}
      {draft.notice ? <Alert variant="info">{draft.notice.text}</Alert> : null}
      {draft.error ? <Alert variant="error">{draft.error}</Alert> : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        <Button
          size="sm"
          loading={draft.saving}
          disabled={draft.saving}
          onPress={() => void message.save()}
        >
          {draft.saving ? copy.saving : copy.save}
        </Button>
        <Button size="sm" variant="secondary" disabled={draft.saving} onPress={message.cancel}>
          {copy.cancel}
        </Button>
      </View>
    </View>
  )
}
