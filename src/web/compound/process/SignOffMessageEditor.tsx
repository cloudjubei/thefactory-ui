import {
  SIGN_OFF_ATTACHMENTS_TEXT as copy,
  type SignOffOutputDraftView,
  type UseSignOffAttachmentEdit,
} from '../../../headless'
import Alert from '../../primitives/Alert'
import { Button } from '../../primitives/Button'
import { Textarea } from '../../primitives/Textarea'

export type SignOffMessageEditorProps = {
  label: string
  draft: SignOffOutputDraftView
  message: Pick<UseSignOffAttachmentEdit, 'flag' | 'change' | 'save' | 'cancel'>
}

/**
 * A Slack preview's message being edited in place: the lines a removed
 * attachment left still speaking of it on top, then the words, Save and
 * Cancel. Native peer: `native/compound/process/SignOffMessageEditor`.
 */
export default function SignOffMessageEditor({ label, draft, message }: SignOffMessageEditorProps) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <span className="text-sm font-medium">{label}</span>
      {message.flag ? (
        <Alert variant="info">
          <span className="flex flex-col gap-1">
            <span>{copy.flagged(message.flag.name)}</span>
            {message.flag.lines.map((line) => (
              <code key={line} className="wrap-anywhere">
                {line}
              </code>
            ))}
          </span>
        </Alert>
      ) : null}
      <Textarea
        aria-label={label}
        rows={12}
        value={draft.text}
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
