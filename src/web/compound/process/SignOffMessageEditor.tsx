import {
  SIGN_OFF_ATTACHMENTS_TEXT as copy,
  type SignOffOutputDraftView,
  type UseSignOffAttachmentEdit,
} from '../../../headless'
import Alert from '../../primitives/Alert'
import { Button } from '../../primitives/Button'
import { Textarea } from '../../primitives/Textarea'
import SignOffAttachmentFlags from './SignOffAttachmentFlags'

export type SignOffMessageEditorProps = {
  label: string
  draft: SignOffOutputDraftView
  message: Pick<UseSignOffAttachmentEdit, 'words' | 'flags' | 'change' | 'save' | 'cancel'>
}

/**
 * A Slack preview's message being edited in place: the lines a removed
 * attachment left still speaking of it on top, then its words — the items it
 * attaches kept apart, so editing never takes one out — Save and Cancel. Native peer: `native/compound/process/SignOffMessageEditor`.
 */
export default function SignOffMessageEditor({ label, draft, message }: SignOffMessageEditorProps) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <span className="text-sm font-medium">{label}</span>
      <SignOffAttachmentFlags flags={message.flags} />
      <Textarea
        aria-label={label}
        rows={12}
        value={message.words}
        onChange={(e) => message.change(e.target.value)}
      />
      {draft.problem ? <Alert variant="error">{draft.problem}</Alert> : null}
      {draft.notice ? <Alert variant="info">{draft.notice.text}</Alert> : null}
      {draft.error ? <Alert variant="error">{draft.error}</Alert> : null}
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          loading={draft.saving}
          disabled={draft.saving}
          onClick={() => void message.save()}
        >
          {draft.saving ? copy.saving : copy.save}
        </Button>
        <Button size="sm" variant="secondary" disabled={draft.saving} onClick={message.cancel}>
          {copy.cancel}
        </Button>
      </div>
    </div>
  )
}
