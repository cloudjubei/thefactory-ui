import { useMemo, useState } from 'react'
import {
  GROUP_REVIEW_HANDOFF_TEXT as copy,
  SIGN_OFF_ATTACHMENTS_TEXT as attachCopy,
  addableAttachments,
  uncitedAttachments,
  useSignOffAttachmentEdit,
  withAttaching,
  type GroupReviewHandoffAction,
  type GroupReviewHandoffView,
  type SignOffAttachmentEditTarget,
  type SignOffFiledItem,
  type SignOffFilePlace,
  type UseSignOffFiles,
} from '../../../../headless'
import { useGroupReviewHandoffConfirmation } from '../../../../headless/hooks/useGroupReviewHandoffConfirmation'
import Alert from '../../../primitives/Alert'
import { Button } from '../../../primitives/Button'
import Field from '../../../primitives/Field'
import { Input } from '../../../primitives/Input'
import { ConfirmDialog } from '../../../primitives/Modal'
import SignOffAttachedFiles from '../SignOffAttachedFiles'
import SignOffAttachmentFlags from '../SignOffAttachmentFlags'
import SignOffMessageEditor from '../SignOffMessageEditor'
import TicketInReviewLine from '../TicketInReviewLine'

/**
 * The Slack review handoff: the post word for word, its files — a file left
 * out of the sign-off is already gone from the view — Edit and Add, where it
 * goes, and Send or the confirm of a post made by hand. Native peer:
 * `native/compound/process/signoff/GroupReviewHandoff`.
 */
export default function GroupReviewHandoff({
  view,
  busy,
  acting,
  onDeliver,
  edit,
  filed,
  upload,
  addOpen,
}: {
  view: GroupReviewHandoffView
  busy: boolean
  acting: string | undefined
  onDeliver: ((action: GroupReviewHandoffAction, link?: string) => Promise<boolean>) | undefined
  /** The shared output's document and its edit: with it, the preview can be edited and filed items attached. */
  edit?: SignOffAttachmentEditTarget
  /** What was filed for this work: what Add offers that is not attached. */
  filed?: readonly SignOffFiledItem[]
  /** Where a file from the person's disk is filed, and the filing: Add offers it too. */
  upload?: { places: readonly SignOffFilePlace[]; files: UseSignOffFiles }
  /** Opens Add, for a showcase scene. */
  addOpen?: boolean
}) {
  const confirmation = useGroupReviewHandoffConfirmation(view)
  const [copied, setCopied] = useState<{ text: string; message: string }>()
  const [link, setLink] = useState('')
  const manual = view.delivery === 'manual-only'
  const recorded = view.delivery === 'posted' || view.delivery === 'manual-confirmed'
  const reviewUpdate = view.tracking || recorded
  const pending =
    view.pending ?? (acting === 'send' || acting === 'confirm-manual' ? acting : undefined)
  const disabled = busy || view.previewRefreshing || Boolean(pending) || !onDeliver || !view.action
  const feedback =
    copied && !view.previewRefreshing && copied.text === view.text ? copied.message : undefined
  const heading = reviewUpdate ? copy.tracking : copy.heading
  const message = useSignOffAttachmentEdit(edit)
  const changeable = message.canEdit && !reviewUpdate && !pending
  const draft = message.editing ? message.draft : undefined
  const attached = view.attachments?.files
  const shown = useMemo(
    () => withAttaching(attached ?? [], message.attaching),
    [attached, message.attaching],
  )
  const uncited = useMemo(
    () => (message.text !== undefined ? uncitedAttachments(message.text, shown) : undefined),
    [message.text, shown],
  )
  const addable = useMemo(() => addableAttachments(filed ?? [], shown), [filed, shown])
  const files = {
    attaching: message.attaching,
    ...(uncited ? { uncited } : {}),
    ...(changeable
      ? {
          add: {
            filed: addable,
            onAttach: message.attach,
            ...(upload && upload.places.length > 0 ? { upload } : {}),
            ...(addOpen ? { defaultOpen: true } : {}),
          },
        }
      : {}),
  }
  const attachments = view.attachments ?? { label: attachCopy.attached, files: [] }
  return (
    <section aria-label={heading} className="flex min-w-0 flex-col gap-2.5">
      <h3 className="m-0 text-sm font-semibold">{heading}</h3>
      {recorded && !view.tracking ? <Alert variant="info">{copy.resumeDetail}</Alert> : null}
      {view.ownPostRecorded ? (
        <Alert variant="info">
          {view.ownPostRecorded === 'linked' ? copy.recordedLinked : copy.recordedUnlinked}
        </Alert>
      ) : null}
      {!reviewUpdate ? <p className="m-0 text-sm text-(--text-secondary)">{copy.effect}</p> : null}
      <p className="m-0 text-sm">
        {view.destination ? (
          <>
            Destination:{' '}
            <a
              className="underline wrap-break-word"
              href={view.destination.url}
              target="_blank"
              rel="noreferrer"
            >
              {view.destination.label}
            </a>
          </>
        ) : (
          copy.noDestination
        )}
      </p>
      {view.problems.map((reason) => (
        <Alert key={reason} variant="error">
          {reason}
        </Alert>
      ))}
      {view.detail && !view.problems.includes(view.detail) ? (
        <Alert variant="error">{view.detail}</Alert>
      ) : null}
      {!view.tracking && !pending && view.delivery === 'uncertain' && !view.retryWithRisk ? (
        <Alert variant="info">{copy.uncertain}</Alert>
      ) : null}
      {!pending && view.delivery === 'failed' ? (
        <Alert variant="info">{copy.notPosted}</Alert>
      ) : null}
      {manual ? <Alert variant="info">{copy.manual}</Alert> : null}
      {pending && !reviewUpdate ? (
        <p role="status" className="m-0 text-sm">
          {pending === 'send' ? copy.sending : copy.confirming}
        </p>
      ) : null}
      {draft && changeable ? (
        <div className="flex min-w-0 flex-col gap-2">
          <SignOffMessageEditor label={copy.preview} draft={draft} message={message} />
          <SignOffAttachedFiles attachments={attachments} {...files} />
        </div>
      ) : view.text !== undefined ? (
        <details open={!reviewUpdate && !pending}>
          <summary className="cursor-pointer text-sm font-medium">
            {reviewUpdate ? copy.update : copy.preview}
          </summary>
          <pre
            aria-busy={view.previewRefreshing ? true : undefined}
            className={`m-0 mt-2 whitespace-pre-wrap wrap-anywhere rounded-md border border-(--border-subtle) p-3 text-sm transition-opacity ${view.previewRefreshing ? 'opacity-60' : ''}`}
          >
            {view.text}
          </pre>
          {changeable ? (
            <Button className="mt-2" size="sm" variant="secondary" onClick={message.startEdit}>
              {attachCopy.edit}
            </Button>
          ) : null}
          <div className="mt-2">
            <SignOffAttachedFiles attachments={attachments} {...files} />
          </div>
          {message.flags.length > 0 ? (
            <div className="mt-2">
              <SignOffAttachmentFlags
                flags={message.flags}
                {...(changeable ? { onEdit: message.startEdit } : {})}
              />
            </div>
          ) : null}
        </details>
      ) : null}
      {view.inReviewPlan ? <TicketInReviewLine view={view.inReviewPlan} /> : null}
      {view.retryWithRisk && !pending ? <Alert variant="info">{copy.retryRisk}</Alert> : null}
      {view.action === 'resume-tracking' || pending === 'resume-tracking' ? (
        <Button
          className="w-full sm:w-fit"
          disabled={disabled}
          aria-busy={pending === 'resume-tracking'}
          onClick={() => void onDeliver?.('resume-tracking')}
        >
          {pending === 'resume-tracking' ? copy.resuming : copy.resume}
        </Button>
      ) : manual ? (
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          <Button
            variant="secondary"
            disabled={view.previewRefreshing === true}
            onClick={async () => {
              const text = view.text ?? ''
              try {
                await navigator.clipboard.writeText(text)
                setCopied({ text, message: copy.copied })
              } catch {
                setCopied({ text, message: copy.copyFailed })
              }
            }}
          >
            {copy.copy}
          </Button>
          <Button
            disabled={disabled}
            loading={pending === 'confirm-manual'}
            onClick={confirmation.open}
          >
            {copy.confirm}
          </Button>
        </div>
      ) : !reviewUpdate &&
        (view.action === 'send' || view.delivery === 'blocked' || pending === 'send') ? (
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          <Button
            className="w-full sm:w-fit"
            disabled={disabled || view.action !== 'send'}
            aria-busy={pending === 'send'}
            onClick={() => void onDeliver?.('send')}
          >
            {pending === 'send'
              ? copy.sending
              : view.delivery === 'failed' || view.retryWithRisk
                ? copy.retry
                : copy.send}
          </Button>
          {view.ownPost ? (
            <Button
              className="w-full sm:w-fit"
              variant="secondary"
              disabled={disabled}
              onClick={confirmation.open}
            >
              {copy.confirm}
            </Button>
          ) : null}
        </div>
      ) : null}
      {manual && feedback ? (
        <p role="status" className="m-0 text-sm">
          {feedback}
        </p>
      ) : null}
      <ConfirmDialog
        isOpen={confirmation.isCurrent && !disabled}
        onClose={confirmation.close}
        onConfirm={async () => {
          if (confirmation.isCurrent && !disabled) {
            if (await onDeliver?.('confirm-manual', link)) setLink('')
          }
        }}
        title={copy.confirmTitle}
        description={copy.confirmDetail}
        confirmLabel={copy.confirmLabel}
      >
        <div className="mt-3">
          <Field
            label={copy.ownPostLink}
            hint={link.trim() ? copy.ownPostLinked : copy.ownPostUnlinked}
          >
            <Input
              type="url"
              inputMode="url"
              value={link}
              placeholder={copy.ownPostLinkPlaceholder}
              onChange={(event) => setLink(event.target.value)}
            />
          </Field>
        </div>
      </ConfirmDialog>
    </section>
  )
}
