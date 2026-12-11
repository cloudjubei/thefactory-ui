import { useState } from 'react'
import { Linking, Pressable, Text, View } from 'react-native'

import {
  GROUP_SIGN_OFF_ATTACHMENT_REMOVE_TEXT,
  GROUP_SIGN_OFF_TEXT,
  type GroupSignOffAttachmentRow,
} from '../../../../headless'
import { nativeRadii, nativeSpace } from '../../../../tokens/native'
import { useNativeTheme } from '../../../hooks/useNativeTheme'
import Alert from '../../../primitives/Alert'
import { Button } from '../../../primitives/Button'
import { ConfirmDialog } from '../../../primitives/Modal'

function OpenLink({ label, url }: { label: string; url: string }) {
  const { theme } = useNativeTheme()
  return (
    <Pressable accessibilityRole="link" onPress={() => void Linking.openURL(url)}>
      <Text style={{ fontSize: 13, fontWeight: '500', color: theme.accent.primary }}>{label}</Text>
    </Pressable>
  )
}

/**
 * Native peer of web's `SignOffAttachmentList`: what a sign-off attaches to its
 * pull requests and Slack post, each with its download or link and — with
 * `onRemove` — Remove, which asks first and takes it out at once.
 */
export default function SignOffAttachmentList({
  rows,
  onDownload,
  onRemove,
  confirming: initialConfirming,
}: {
  rows: readonly GroupSignOffAttachmentRow[]
  onDownload?: ((row: GroupSignOffAttachmentRow) => void) | undefined
  /** Leave one out of the sign-off, by evidence id, once confirmed; no Remove without it. */
  onRemove?: (evidenceId: string) => Promise<boolean>
  /** Open the remove confirm on this attachment — for a fixed showcase state. */
  confirming?: string
}) {
  const { theme } = useNativeTheme()
  const [confirming, setConfirming] = useState(initialConfirming)
  const asked = rows.find((row) => row.key === confirming)
  if (rows.length === 0) {
    return (
      <Text style={{ fontSize: 13, color: theme.text.muted }}>
        {GROUP_SIGN_OFF_TEXT.attachNone}
      </Text>
    )
  }
  return (
    <View
      style={{
        borderWidth: 1,
        borderColor: theme.border.subtle,
        borderRadius: nativeRadii[2],
        backgroundColor: theme.surface.base,
      }}
    >
      {rows.map((row, i) => (
        <View
          key={row.key}
          style={{
            gap: 6,
            padding: 10,
            borderTopWidth: i === 0 ? 0 : 1,
            borderTopColor: theme.border.subtle,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: nativeSpace[2] }}>
            <View style={{ flex: 1, gap: 1 }}>
              <Text style={{ fontSize: 13, fontWeight: '500', color: theme.text.primary }}>
                {row.name}
              </Text>
              <Text style={{ fontSize: 12, color: theme.text.muted }}>
                {`${row.kindLabel} · ${row.projectName}`}
              </Text>
            </View>
            {row.link ? (
              <OpenLink label={row.link.label} url={row.link.url} />
            ) : row.attachment.downloadPath && onDownload ? (
              <Button
                size="sm"
                variant="secondary"
                loading={row.busy}
                onPress={() => onDownload(row)}
              >
                {GROUP_SIGN_OFF_TEXT.download}
              </Button>
            ) : null}
            {onRemove ? (
              <Button
                size="sm"
                variant="ghost"
                accessibilityLabel={GROUP_SIGN_OFF_ATTACHMENT_REMOVE_TEXT.label(row.name)}
                onPress={() => setConfirming(row.key)}
              >
                {GROUP_SIGN_OFF_ATTACHMENT_REMOVE_TEXT.remove}
              </Button>
            ) : null}
          </View>
          {row.error ? <Alert variant="error">{row.error}</Alert> : null}
        </View>
      ))}
      {onRemove ? (
        <ConfirmDialog
          isOpen={asked !== undefined}
          onClose={() => setConfirming(undefined)}
          onConfirm={() => {
            if (asked) void onRemove(asked.key)
          }}
          title={GROUP_SIGN_OFF_ATTACHMENT_REMOVE_TEXT.label(asked?.name ?? '')}
          description={GROUP_SIGN_OFF_ATTACHMENT_REMOVE_TEXT.confirm(asked?.name ?? '')}
          confirmLabel={GROUP_SIGN_OFF_ATTACHMENT_REMOVE_TEXT.remove}
          cancelLabel={GROUP_SIGN_OFF_ATTACHMENT_REMOVE_TEXT.keep}
          destructive
        />
      ) : null}
    </View>
  )
}
