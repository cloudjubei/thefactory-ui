import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Linking, Pressable, Text, View } from 'react-native'

import {
  GROUP_SIGN_OFF_TEXT,
  type GroupSignOffRecordingExtra,
  type GroupSignOffRecordingView,
} from '../../../../headless'
import type { ChatAttachmentFile } from '../../../../headless/api'
import { nativeRadii, nativeSpace } from '../../../../tokens/native'
import { useNativeTheme } from '../../../hooks/useNativeTheme'
import { IconChevronDown, IconChevronRight } from '../../../icons'
import Alert from '../../../primitives/Alert'
import { Button } from '../../../primitives/Button'
import { Input } from '../../../primitives/Input'
import ToneBadge from '../../chips/ToneBadge'

/** What the area can do. `pickVideo` is the host's picker the section already takes. */
export type GroupRecordingControls = {
  saving: boolean
  uploading: boolean
  /** An extra is being added, edited or removed. */
  extraBusy: boolean
  error?: string | null
  onSaveLink: (url: string) => Promise<boolean>
  onUpload: (file: ChatAttachmentFile) => Promise<boolean>
  onAddExtra: (url: string, label?: string) => Promise<boolean>
  onEditExtra: (id: string, url: string, label?: string) => Promise<boolean>
  onRemoveExtra: (id: string) => Promise<boolean>
  pickVideo?: () => Promise<ChatAttachmentFile[]>
}

function useScriptOpen(primary: string | undefined): [boolean, (open: boolean) => void] {
  const [open, setOpen] = useState(!primary)
  const hadPrimary = useRef(Boolean(primary))
  useEffect(() => {
    const hasPrimary = Boolean(primary)
    if (!hadPrimary.current && hasPrimary) setOpen(false)
    hadPrimary.current = hasPrimary
  }, [primary])
  return [open, setOpen]
}

function useRecordingLink(primary: string | undefined): [string, (url: string) => void] {
  const [url, setUrl] = useState(primary ?? '')
  useEffect(() => {
    if (primary) setUrl(primary)
  }, [primary])
  return [url, setUrl]
}

function Script({ recording }: { recording: GroupSignOffRecordingView }) {
  const { theme } = useNativeTheme()
  const [open, setOpen] = useScriptOpen(recording.primary)
  if (recording.script.length === 0) return null
  const Chevron = open ? IconChevronDown : IconChevronRight
  return (
    <View style={{ gap: nativeSpace[2] }}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(!open)}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}
      >
        <Chevron size={12} color={theme.text.muted} />
        <Text style={{ fontSize: 13, fontWeight: '500', color: theme.text.primary }}>
          {GROUP_SIGN_OFF_TEXT.recordingScript}
        </Text>
      </Pressable>
      {open ? (
        <View style={{ gap: nativeSpace[3], paddingLeft: nativeSpace[3] }}>
          {recording.script.map((leg) => (
            <View key={leg.projectId} style={{ gap: 4 }}>
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: '600',
                  letterSpacing: 0.6,
                  textTransform: 'uppercase',
                  color: theme.text.muted,
                }}
              >
                {leg.name}
              </Text>
              {leg.items.map((item) => (
                <View key={item.id} style={{ gap: 2 }}>
                  <Text style={{ fontSize: 13, fontWeight: '500', color: theme.text.primary }}>
                    {item.title}
                  </Text>
                  {item.open ? (
                    <Text style={{ fontSize: 12.5, color: theme.text.secondary }}>{item.open}</Text>
                  ) : null}
                  {item.steps.map((step) => (
                    <Text key={step} style={{ fontSize: 12.5, color: theme.text.secondary }}>
                      {step}
                    </Text>
                  ))}
                  {item.mustShow.length > 0 ? (
                    <Text style={{ fontSize: 12, color: theme.text.muted }}>
                      {item.mustShow.join(' · ')}
                    </Text>
                  ) : null}
                </View>
              ))}
            </View>
          ))}
        </View>
      ) : null}
    </View>
  )
}

function ExtraLink({ extra }: { extra: GroupSignOffRecordingExtra }) {
  const { theme } = useNativeTheme()
  return (
    <Pressable
      accessibilityRole="link"
      onPress={() => void Linking.openURL(extra.url)}
      style={{ flexGrow: 1, flexShrink: 1, gap: 2 }}
    >
      <Text style={{ fontSize: 13, fontWeight: '500', color: theme.accent.primary }}>
        {extra.label ?? extra.url}
      </Text>
      {extra.label ? (
        <Text style={{ fontSize: 12.5, color: theme.text.secondary }}>{extra.url}</Text>
      ) : null}
    </Pressable>
  )
}

function ExtraDraft({
  label,
  url,
  busy,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  label: string
  url: string
  busy: boolean
  submitLabel: string
  onSubmit: (url: string, label: string) => Promise<boolean>
  onCancel: () => void
}) {
  const { theme } = useNativeTheme()
  const [nextLabel, setNextLabel] = useState(label)
  const [nextUrl, setNextUrl] = useState(url)
  return (
    <View style={{ gap: nativeSpace[2] }}>
      <Text style={{ fontSize: 12, fontWeight: '500', color: theme.text.secondary }}>
        {GROUP_SIGN_OFF_TEXT.recordingExtraLabel}
      </Text>
      <Input
        size="sm"
        value={nextLabel}
        disabled={busy}
        accessibilityLabel={GROUP_SIGN_OFF_TEXT.recordingExtraLabel}
        onChangeText={setNextLabel}
      />
      <Text style={{ fontSize: 12, fontWeight: '500', color: theme.text.secondary }}>
        {GROUP_SIGN_OFF_TEXT.recordingExtraLink}
      </Text>
      <Input
        size="sm"
        value={nextUrl}
        disabled={busy}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
        accessibilityLabel={GROUP_SIGN_OFF_TEXT.recordingExtraLink}
        onChangeText={setNextUrl}
      />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: nativeSpace[2] }}>
        <Button
          size="sm"
          variant="primary"
          disabled={busy || nextUrl.trim() === ''}
          onPress={() => void onSubmit(nextUrl, nextLabel)}
        >
          {submitLabel}
        </Button>
        <Button size="sm" variant="secondary" disabled={busy} onPress={onCancel}>
          {GROUP_SIGN_OFF_TEXT.cancelExtra}
        </Button>
      </View>
    </View>
  )
}

function ExtraEditor({
  recording,
  controls,
}: {
  recording: GroupSignOffRecordingView
  controls: GroupRecordingControls
}) {
  const [adding, setAdding] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const busy = controls.saving || controls.uploading || controls.extraBusy
  return (
    <View style={{ gap: nativeSpace[2] }}>
      {recording.extras.map((extra) =>
        editingId === extra.id ? (
          <ExtraDraft
            key={extra.id}
            label={extra.label ?? ''}
            url={extra.url}
            busy={busy}
            submitLabel={GROUP_SIGN_OFF_TEXT.saveExtra}
            onCancel={() => setEditingId(null)}
            onSubmit={async (url, label) => {
              const ok = await controls.onEditExtra(extra.id, url, label)
              if (ok) setEditingId(null)
              return ok
            }}
          />
        ) : (
          <View
            key={extra.id}
            style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}
          >
            <ExtraLink extra={extra} />
            <Button
              size="sm"
              variant="secondary"
              disabled={busy}
              onPress={() => setEditingId(extra.id)}
            >
              {GROUP_SIGN_OFF_TEXT.editExtra}
            </Button>
            <Button
              size="sm"
              variant="danger"
              disabled={busy}
              onPress={() => void controls.onRemoveExtra(extra.id)}
            >
              {GROUP_SIGN_OFF_TEXT.removeExtra}
            </Button>
          </View>
        ),
      )}
      <View style={{ alignItems: 'flex-start' }}>
        <Button size="sm" variant="secondary" disabled={busy} onPress={() => setAdding(true)}>
          {GROUP_SIGN_OFF_TEXT.addAnotherRecording}
        </Button>
      </View>
      {adding ? (
        <ExtraDraft
          label=""
          url=""
          busy={busy}
          submitLabel={GROUP_SIGN_OFF_TEXT.addExtra}
          onCancel={() => setAdding(false)}
          onSubmit={async (url, label) => {
            const ok = await controls.onAddExtra(url, label)
            if (ok) setAdding(false)
            return ok
          }}
        />
      ) : null}
    </View>
  )
}

function Extras({
  recording,
  controls,
}: {
  recording: GroupSignOffRecordingView
  controls?: GroupRecordingControls
}) {
  if (recording.editable && recording.primary && controls) {
    return <ExtraEditor recording={recording} controls={controls} />
  }
  if (recording.extras.length === 0) return null
  return (
    <View style={{ gap: nativeSpace[2] }}>
      {recording.extras.map((extra) => (
        <ExtraLink key={extra.id} extra={extra} />
      ))}
    </View>
  )
}

function Fields({
  recording,
  controls,
}: {
  recording: GroupSignOffRecordingView
  controls?: GroupRecordingControls
}) {
  const [url, setUrl] = useRecordingLink(recording.primary)
  const busy =
    controls?.saving === true || controls?.uploading === true || controls?.extraBusy === true
  const pick = async () => {
    const files = await controls?.pickVideo?.()
    const file = files?.[0]
    if (file && controls) await controls.onUpload(file)
  }
  return (
    <View style={{ gap: nativeSpace[2] }}>
      <Input
        size="sm"
        value={url}
        disabled={busy}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
        accessibilityLabel={GROUP_SIGN_OFF_TEXT.recordingLinkLabel}
        placeholder={GROUP_SIGN_OFF_TEXT.recordingLinkLabel}
        onChangeText={setUrl}
      />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: nativeSpace[2] }}>
        <Button
          size="sm"
          variant="primary"
          loading={controls?.saving === true}
          disabled={busy || !controls || url.trim() === ''}
          onPress={() => {
            if (controls && url.trim() !== '') void controls.onSaveLink(url)
          }}
        >
          {GROUP_SIGN_OFF_TEXT.saveLink}
        </Button>
        {controls?.pickVideo ? (
          <Button
            size="sm"
            variant="secondary"
            loading={controls.uploading}
            disabled={busy}
            onPress={() => void pick()}
          >
            {GROUP_SIGN_OFF_TEXT.uploadVideo}
          </Button>
        ) : null}
      </View>
    </View>
  )
}

/**
 * Native peer of web's `GroupRecordingPanel`: the ticket's one recording.
 * The script collapses after a link is saved; the link and the upload stay.
 * Upload uses the section's `pickLoomVideo`.
 */
export default function GroupRecordingPanel({
  recording,
  controls,
}: {
  recording: GroupSignOffRecordingView
  controls?: GroupRecordingControls
}): ReactNode {
  const { theme } = useNativeTheme()
  const pill = recording.needsLoomForSlack
    ? GROUP_SIGN_OFF_TEXT.recordingNeeded
    : recording.primary
      ? GROUP_SIGN_OFF_TEXT.recordingSaved
      : undefined
  return (
    <View
      accessibilityLabel={GROUP_SIGN_OFF_TEXT.recording}
      style={{
        gap: 10,
        paddingHorizontal: nativeSpace[4],
        paddingVertical: 14,
        borderWidth: 1,
        borderColor: theme.border.subtle,
        borderRadius: nativeRadii[3],
        backgroundColor: theme.surface.raised,
      }}
    >
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
        <Text
          style={{
            fontSize: 11,
            fontWeight: '600',
            letterSpacing: 0.6,
            textTransform: 'uppercase',
            color: theme.text.muted,
          }}
        >
          {GROUP_SIGN_OFF_TEXT.wholeTicket}
        </Text>
        <Text style={{ fontSize: 16, fontWeight: '600', color: theme.text.primary }}>
          {GROUP_SIGN_OFF_TEXT.recording}
        </Text>
        {pill ? (
          <ToneBadge tone={recording.needsLoomForSlack ? 'review' : 'done'} label={pill} />
        ) : null}
      </View>
      <Text style={{ fontSize: 13, color: theme.text.secondary }}>
        {recording.reportOnly
          ? GROUP_SIGN_OFF_TEXT.recordingReportOnly
          : GROUP_SIGN_OFF_TEXT.recordingHint}
      </Text>
      {recording.needsLoomForSlack ? (
        <Text style={{ fontSize: 13, fontWeight: '500', color: theme.text.primary }}>
          {GROUP_SIGN_OFF_TEXT.addLoomForSlack}
        </Text>
      ) : null}
      <Script recording={recording} />
      {recording.editable ? (
        <Fields recording={recording} {...(controls ? { controls } : {})} />
      ) : recording.primary ? (
        <Pressable
          accessibilityRole="link"
          onPress={() => void Linking.openURL(recording.primary!)}
        >
          <Text style={{ fontSize: 13, fontWeight: '500', color: theme.accent.primary }}>
            {recording.primary}
          </Text>
        </Pressable>
      ) : null}
      <Extras recording={recording} {...(controls ? { controls } : {})} />
      {recording.videos.map((video) => (
        <Text key={video.id} style={{ fontSize: 13, color: theme.text.secondary }}>
          {`${video.name} · ${GROUP_SIGN_OFF_TEXT.reportAttachment}`}
        </Text>
      ))}
      {controls?.error ? <Alert variant="error">{controls.error}</Alert> : null}
    </View>
  )
}
