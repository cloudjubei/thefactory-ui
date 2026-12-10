import { useState } from 'react'
import { Linking, Text, View } from 'react-native'
import {
  GROUP_REVIEW_HANDOFF_TEXT as copy,
  type GroupReviewHandoffAction,
  type GroupReviewHandoffView,
} from '../../../../headless'
import { useGroupReviewHandoffConfirmation } from '../../../../headless/hooks/useGroupReviewHandoffConfirmation'
import { useNativeTheme } from '../../../hooks/useNativeTheme'
import Alert from '../../../primitives/Alert'
import { Button } from '../../../primitives/Button'
import { ConfirmDialog } from '../../../primitives/Modal'
import SignOffAttachedFiles from '../SignOffAttachedFiles'

export default function GroupReviewHandoff({
  view,
  busy,
  acting,
  onDeliver,
  onCopy,
}: {
  view: GroupReviewHandoffView
  busy: boolean
  acting: string | undefined
  onDeliver: ((action: GroupReviewHandoffAction) => Promise<boolean>) | undefined
  onCopy: ((text: string) => unknown) | undefined
}) {
  const { theme } = useNativeTheme()
  const confirmation = useGroupReviewHandoffConfirmation(view)
  const [copied, setCopied] = useState<{ text: string; message: string }>()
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
  return (
    <View style={{ gap: 10 }}>
      <Text accessibilityRole="header" style={{ color: theme.text.primary, fontWeight: '600' }}>
        {reviewUpdate ? copy.tracking : copy.heading}
      </Text>
      {recorded && !view.tracking ? <Alert variant="info">{copy.resumeDetail}</Alert> : null}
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
      {view.text !== undefined && !view.previewRefreshing ? (
        <View style={{ gap: 6 }}>
          <Text style={{ ...body, fontWeight: '600' }}>
            {reviewUpdate ? copy.update : copy.preview}
          </Text>
          <Text
            selectable
            style={{
              ...body,
              borderWidth: 1,
              borderColor: theme.border.subtle,
              borderRadius: 6,
              padding: 10,
            }}
          >
            {view.text}
          </Text>
          {view.attachments ? <SignOffAttachedFiles attachments={view.attachments} /> : null}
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
          if (confirmation.isCurrent && !disabled) await onDeliver?.('confirm-manual')
        }}
        title={copy.confirmTitle}
        description={copy.confirmDetail}
        confirmLabel={copy.confirmLabel}
      />
    </View>
  )
}
