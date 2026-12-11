import { useMemo, useState } from 'react'
import { Linking, Text, View } from 'react-native'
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
  type SignOffAttachmentFlag,
  type SignOffFiledItem,
} from '../../../../headless'
import { useGroupReviewHandoffConfirmation } from '../../../../headless/hooks/useGroupReviewHandoffConfirmation'
import { useNativeTheme } from '../../../hooks/useNativeTheme'
import Alert from '../../../primitives/Alert'
import { Button } from '../../../primitives/Button'
import Field from '../../../primitives/Field'
import { Input } from '../../../primitives/Input'
import { ConfirmDialog } from '../../../primitives/Modal'
import SignOffAttachedFiles from '../SignOffAttachedFiles'
import type { SignOffAttachmentUpload } from '../SignOffAttachmentAdd'
import SignOffAttachmentFlags from '../SignOffAttachmentFlags'
import SignOffMessageEditor from '../SignOffMessageEditor'

export default function GroupReviewHandoff({
  view,
  busy,
  acting,
  onDeliver,
  onCopy,
  edit,
  initialFlags,
  filed,
  upload,
  addOpen,
}: {
  view: GroupReviewHandoffView
  busy: boolean
  acting: string | undefined
  onDeliver: ((action: GroupReviewHandoffAction, link?: string) => Promise<boolean>) | undefined
  onCopy: ((text: string) => unknown) | undefined
  /** The shared output's document and its edit: with it, the preview can be edited and its attachments removed. */
  edit?: SignOffAttachmentEditTarget
  /** Opens the edit flagged on these lines, for a showcase scene. */
  initialFlags?: readonly SignOffAttachmentFlag[]
  /** What was filed for this work: what Add offers that is not attached. */
  filed?: readonly SignOffFiledItem[]
  /** Where a file from the device is filed, the filing and the picker: Add offers it too. */
  upload?: SignOffAttachmentUpload
  /** Opens Add, for a showcase scene. */
  addOpen?: boolean
}) {
  const { theme } = useNativeTheme()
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
  const destination = view.destination
  const body = { color: theme.text.secondary, fontSize: 14 } as const
  const message = useSignOffAttachmentEdit(edit, initialFlags)
  const changeable = message.canEdit && !reviewUpdate && !pending
  const draft = message.editing ? message.draft : undefined
  const attached = view.attachments?.files
  const shown = useMemo(
    () => withAttaching(attached ?? [], message.attaching, message.removing),
    [attached, message.attaching, message.removing],
  )
  const uncited = useMemo(
    () => (message.text !== undefined ? uncitedAttachments(message.text, shown) : undefined),
    [message.text, shown],
  )
  const addable = useMemo(() => addableAttachments(filed ?? [], shown), [filed, shown])
  const removal = {
    removing: message.removing,
    attaching: message.attaching,
    ...(uncited ? { uncited } : {}),
    ...(changeable
      ? {
          onRemove: message.remove,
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
    <View style={{ gap: 10 }}>
      <Text accessibilityRole="header" style={{ color: theme.text.primary, fontWeight: '600' }}>
        {reviewUpdate ? copy.tracking : copy.heading}
      </Text>
      {recorded && !view.tracking ? <Alert variant="info">{copy.resumeDetail}</Alert> : null}
      {view.ownPostRecorded ? (
        <Alert variant="info">
          {view.ownPostRecorded === 'linked' ? copy.recordedLinked : copy.recordedUnlinked}
        </Alert>
      ) : null}
      {!reviewUpdate ? <Text style={body}>{copy.effect}</Text> : null}
      {destination ? (
        <Text
          accessibilityRole="link"
          style={{ ...body, textDecorationLine: 'underline' }}
          onPress={() => void Linking.openURL(destination.url)}
        >
          {`Destination: ${destination.label}`}
        </Text>
      ) : (
        <Text style={body}>{copy.noDestination}</Text>
      )}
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
        <Text accessibilityLiveRegion="polite" style={body}>
          {pending === 'send' ? copy.sending : copy.confirming}
        </Text>
      ) : null}
      {draft && changeable ? (
        <View style={{ gap: 8 }}>
          <SignOffMessageEditor label={copy.preview} draft={draft} message={message} />
          <SignOffAttachedFiles attachments={attachments} {...removal} />
        </View>
      ) : view.text !== undefined ? (
        <View style={{ gap: 6 }}>
          <Text style={{ ...body, fontWeight: '600' }}>
            {reviewUpdate ? copy.update : copy.preview}
          </Text>
          <Text
            selectable
            accessibilityState={{ busy: view.previewRefreshing === true }}
            style={{
              ...body,
              borderWidth: 1,
              borderColor: theme.border.subtle,
              borderRadius: 6,
              padding: 10,
              opacity: view.previewRefreshing ? 0.6 : 1,
            }}
          >
            {view.text}
          </Text>
          {changeable ? (
            <View style={{ alignSelf: 'flex-start' }}>
              <Button size="sm" variant="secondary" onPress={message.startEdit}>
                {attachCopy.edit}
              </Button>
            </View>
          ) : null}
          <SignOffAttachedFiles attachments={attachments} {...removal} />
          <SignOffAttachmentFlags
            flags={message.flags}
            {...(changeable ? { onEdit: message.startEdit } : {})}
          />
        </View>
      ) : null}
      {view.retryWithRisk && !pending ? <Alert variant="info">{copy.retryRisk}</Alert> : null}
      {view.action === 'resume-tracking' || pending === 'resume-tracking' ? (
        <Button
          disabled={disabled}
          accessibilityState={{ disabled, busy: pending === 'resume-tracking' }}
          onPress={() => void onDeliver?.('resume-tracking')}
        >
          {pending === 'resume-tracking' ? copy.resuming : copy.resume}
        </Button>
      ) : manual ? (
        <View style={{ gap: 8 }}>
          <Button
            variant="secondary"
            disabled={view.previewRefreshing === true}
            onPress={async () => {
              const text = view.text ?? ''
              try {
                const done = onCopy ? (await onCopy(text)) !== false : false
                setCopied({ text, message: done ? copy.copied : copy.copyFailed })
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
            onPress={confirmation.open}
          >
            {copy.confirm}
          </Button>
        </View>
      ) : !reviewUpdate &&
        (view.action === 'send' || view.delivery === 'blocked' || pending === 'send') ? (
        <View style={{ gap: 8 }}>
          <Button
            disabled={disabled || view.action !== 'send'}
            accessibilityState={{
              disabled: disabled || view.action !== 'send',
              busy: pending === 'send',
            }}
            onPress={() => void onDeliver?.('send')}
          >
            {pending === 'send'
              ? copy.sending
              : view.delivery === 'failed' || view.retryWithRisk
                ? copy.retry
                : copy.send}
          </Button>
          {view.ownPost ? (
            <Button variant="secondary" disabled={disabled} onPress={confirmation.open}>
              {copy.confirm}
            </Button>
          ) : null}
        </View>
      ) : null}
      {manual && feedback ? (
        <Text accessibilityLiveRegion="polite" style={body}>
          {feedback}
        </Text>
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
        <View style={{ marginTop: 12 }}>
          <Field
            label={copy.ownPostLink}
            hint={link.trim() ? copy.ownPostLinked : copy.ownPostUnlinked}
          >
            <Input
              accessibilityLabel={copy.ownPostLink}
              value={link}
              placeholder={copy.ownPostLinkPlaceholder}
              keyboardType="url"
              autoCapitalize="none"
              autoCorrect={false}
              onChangeText={setLink}
            />
          </Field>
        </View>
      </ConfirmDialog>
    </View>
  )
}
