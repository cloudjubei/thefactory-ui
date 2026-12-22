import type { ChatRecordingRef } from 'thefactory-tools/types'
import { attachmentDisplayName } from 'thefactory-tools/utils'
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Image, Pressable, ScrollView, Text, View } from 'react-native'
import { isVideoPath } from 'thefactory-video/utils'
import { IconAttach, IconMic, IconSend } from '../../icons'
import FileMentionsTextarea, {
  type FileMentionsTextareaHandle,
} from '../files/FileMentionsTextarea'
import {
  CHAT_UPLOAD_TEXT,
  chatUploadFailureText,
  formatBytes,
  isChatUploading,
  rankMentionMatches,
  useChatUploads,
  useNativeDictationTrigger,
  useSpeechToText,
  type ChatAttachmentUpload,
  type ChatUploads,
  type ChatVideoAttachments,
  type NativeDictationResult,
  type ReferenceSuggestion,
} from '../../../headless'
import { nativeRadii, nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { Modal } from '../../primitives/Modal'
import { Button } from '../../primitives/Button'
import DictationWave from './DictationWave'
import { isImageAttachment } from '../../../headless/utils/chatDrop'
import ChatUploadStrip from './ChatUploadStrip'
import ChatVideoAttachment from './ChatVideoAttachment'
import type { NativeAttachmentImages } from './chatNativeTypes'
import { COMPOSER_IMAGE_THUMB_SIZE } from './sentImageAttachmentConstants'
import VideoAttachmentCard from './VideoAttachmentCard'

import AppNoteRows from './AppNoteRows'
import ChatVideoTile from './attachments/ChatVideoTile'
import AttachmentPointingAwayBar from './attachments/AttachmentPointingAwayBar'
import AttachmentTile from './attachments/AttachmentTile'
import { useChatAttachments } from './attachments/ChatAttachmentsContext'
import { attachmentTileOf } from '../../../headless/utils/attachmentTile'
import ComposerEvidenceProject from './ComposerEvidenceProject'
import ComposerRecordingRows from './ComposerRecordingRows'
import type { EvidenceProjectOption } from '../../../headless/utils/chatRecordingViewTypes'
import AppPointingBar from './AppPointingBar'
import ComposerAddMenu from './ComposerAddMenu'
import { APP_NOTE_TEXT } from '../../../headless/utils/appNotesConstants'
import type { ChatComposerSendMeta } from '../../../headless/hooks/useChatComposer'
import type { AppNoteComposerProps } from '../../../headless/utils/appNotesTypes'

export type ChatInputAttachment = string

export interface ChatInputProps extends AppNoteComposerProps {
  value: string
  attachments?: ChatInputAttachment[]
  onChange: (val: string) => void
  onChangeAttachments?: (next: ChatInputAttachment[]) => void
  /** Recordings kept in the chat, waiting to go with the message (`useChatComposer`'s `recordings`). */
  recordings?: ChatRecordingRef[]
  /** Absent, the recordings are read-only: no ticks to change, no Remove, no Project to change. */
  onChangeRecordings?: (next: ChatRecordingRef[]) => void
  /** The projects the evidence of Overseer itself can be about. Absent, the app's projects. */
  evidenceProjects?: readonly EvidenceProjectOption[]
  /** Opens the folds of the recordings waiting, for a showcase scene. */
  recordingsExpanded?: boolean

  onSend: (
    message: string,
    attachments: ChatInputAttachment[],
    meta?: ChatComposerSendMeta,
  ) => void | boolean | Promise<void | boolean>
  onAbort?: () => void
  isThinking?: boolean
  isConfigured?: boolean
  /** When true, the backend WS is disconnected: sending is blocked but the
   *  input stays editable so the user can compose while the client
   *  reconnects. The host surfaces the "why" via its disconnected banner. */
  disconnected?: boolean
  /**
   * While thinking, Send stays enabled and goes through `onSend` — the host
   * queues it as a pending message.
   */
  queueWhileThinking?: boolean

  /** Suggested quick-reply chips from the last assistant turn. */
  suggestedActions?: string[]

  /** Mobile-only: opens a file picker provided by the host, which hands what is
   *  picked to `attachmentUploads`. When omitted the attach button is hidden. */
  onPickAttachment?: () => void
  /** This chat's uploads (`useChatComposer`'s `uploads`). */
  attachmentUploads?: ChatUploads
  /** Where this chat's videos read how they stand. When omitted, a video shows as a plain chip. */
  videoAttachments?: ChatVideoAttachments
  /** Shows image attachments as thumbnails — here and under sent messages. */
  attachmentImages?: NativeAttachmentImages

  /** `@`-file mention paths. When omitted the `@` autocomplete is disabled. */
  filePaths?: string[]
  /** `@` search in place of `filePaths` — a chat over several projects offers all their files. */
  searchFiles?: (token: string) => string[]
  /** An `@` suggestion as its row shows it — the path, and its project in a chat over several. */
  describeFile?: (value: string) => { path: string; project?: string }
  /** `#`-reference search. When omitted the `#` autocomplete is disabled. */
  onSearchReferences?: (token: string) => ReadonlyArray<ReferenceSuggestion>
  /** `&`-search over notes and the chat's attachments. When omitted the `&` autocomplete is disabled. */
  onSearchHandles?: (token: string) => ReadonlyArray<ReferenceSuggestion>
  /** Fires after the user accepts a `#`-reference suggestion. */
  onAcceptReference?: (value: string) => void

  autoFocus?: boolean
  clearOnSend?: boolean
  clearOnSuggestedAction?: boolean
  placeholder?: string

  /** Hints rendered beneath the input. Pass `null` to hide. */
  hints?: ReactNode | null
}

const NO_RECORDINGS: ChatRecordingRef[] = []

export default function ChatInput({
  value,
  appNotes = [],
  onChangeAppNotes,
  onPointAtApp,
  appName,
  onOpenWebsite,
  pointingProjects,
  pointing,
  agentBand,
  onShowNote,
  linkedNoteId,
  onLinkNote,
  attachments = [],
  onChange,
  onChangeAttachments,
  recordings = NO_RECORDINGS,
  onChangeRecordings,
  evidenceProjects,
  recordingsExpanded = false,
  onSend,
  onAbort,
  isThinking = false,
  isConfigured = true,
  disconnected = false,
  queueWhileThinking = false,
  suggestedActions,
  onPickAttachment,
  attachmentUploads,
  videoAttachments,
  attachmentImages,
  filePaths,
  searchFiles,
  describeFile,
  onSearchReferences,
  onSearchHandles,
  onAcceptReference,
  autoFocus = false,
  clearOnSend = true,
  clearOnSuggestedAction = true,
  placeholder,
  hints,
}: ChatInputProps) {
  const { theme } = useNativeTheme()
  const viewing = useChatAttachments()
  const inputRef = useRef<FileMentionsTextareaHandle>(null)
  const [submitting, setSubmitting] = useState(false)
  const draftRef = useRef({ value, attachments, appNotes, recordings })
  draftRef.current = { value, attachments, appNotes, recordings }
  const uploads = useChatUploads(attachmentUploads)
  const holdingForUpload = isChatUploading(uploads)

  // Dictation runs through one of two host-supplied paths — see the
  // web peer for the full rationale. On mobile today only the engine
  // path is wired (expoSpeechEngine); the native-trigger path is here
  // for parity so a future host (e.g. an iPad keyboard-mic affordance)
  // can plug in without touching this component.
  const speech = useSpeechToText()
  const nativeDictation = useNativeDictationTrigger()
  const hasNativeDictation = nativeDictation?.isSupported() ?? false
  const dictationAvailable = hasNativeDictation || speech.isSupported
  const isDictating =
    !hasNativeDictation &&
    (speech.status === 'listening' || speech.status === 'requesting-permission')
  const [nativeError, setNativeError] = useState<string | null>(null)

  const appendDictation = useCallback(
    (chunk: string) => {
      const trimmedBuffer = value.replace(/\s+$/, '')
      const separator = trimmedBuffer.length > 0 ? ' ' : ''
      onChange(`${trimmedBuffer}${separator}${chunk}`)
    },
    [value, onChange],
  )

  const lastAppendedFinalRef = useRef<string>('')
  useEffect(() => {
    if (!speech.finalTranscript) {
      lastAppendedFinalRef.current = ''
      return
    }
    if (speech.finalTranscript === lastAppendedFinalRef.current) return
    lastAppendedFinalRef.current = speech.finalTranscript
    appendDictation(speech.finalTranscript)
    speech.reset()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [speech.finalTranscript])

  const startDictation = useCallback(() => {
    setNativeError(null)
    if (nativeDictation) {
      void (async () => {
        try {
          const result: NativeDictationResult = await nativeDictation.trigger()
          if (result.status !== 'started') setNativeError(result.reason || 'unknown')
        } catch (err) {
          setNativeError(err instanceof Error ? err.message : String(err))
        }
      })()
      return
    }
    lastAppendedFinalRef.current = ''
    void speech.start()
  }, [nativeDictation, speech])

  const stopDictation = useCallback(() => {
    const pendingPartial = speech.partialTranscript.trim()
    if (pendingPartial && pendingPartial !== lastAppendedFinalRef.current) {
      lastAppendedFinalRef.current = pendingPartial
      appendDictation(pendingPartial)
    }
    void speech.stop()
  }, [speech, appendDictation])

  useEffect(() => {
    if (autoFocus) inputRef.current?.focus()
  }, [autoFocus])

  const hasContent =
    value.trim().length > 0 ||
    attachments.length > 0 ||
    appNotes.length > 0 ||
    recordings.length > 0
  const thinkingBlocks = isThinking && !queueWhileThinking
  const canSend = useMemo(
    () =>
      hasContent &&
      !thinkingBlocks &&
      !submitting &&
      isConfigured &&
      !disconnected &&
      !holdingForUpload,
    [hasContent, thinkingBlocks, submitting, isConfigured, disconnected, holdingForUpload],
  )

  const send = useCallback(
    async (text: string, meta?: Pick<ChatComposerSendMeta, 'reason'>) => {
      if (
        (!text.trim() &&
          attachments.length === 0 &&
          appNotes.length === 0 &&
          recordings.length === 0) ||
        thinkingBlocks ||
        submitting ||
        !isConfigured ||
        disconnected ||
        holdingForUpload
      )
        return
      setSubmitting(true)
      try {
        const sent = await onSend(text.trim(), attachments, {
          ...meta,
          ...(appNotes.length ? { appNotes } : {}),
          ...(recordings.length ? { recordings } : {}),
        })
        // False means the transport did not take the message. The composer has
        // already put the notes back; clearing them here would empty the chips.
        if (clearOnSend && sent !== false) {
          // Picks stay editable during the send. Only consume the unchanged submitted objects.
          const current = draftRef.current
          if (current.value === value) onChange('')
          onChangeAttachments?.(current.attachments.filter((path) => !attachments.includes(path)))
          onChangeAppNotes?.(current.appNotes.filter((pick) => !appNotes.includes(pick)))
          if (recordings.length)
            onChangeRecordings?.(current.recordings.filter((ref) => !recordings.includes(ref)))
        }
      } finally {
        setSubmitting(false)
      }
    },
    [
      onSend,
      value,
      appNotes,
      recordings,
      onChangeAppNotes,
      onChangeRecordings,
      disconnected,
      attachments,
      onChange,
      onChangeAttachments,
      thinkingBlocks,
      submitting,
      isConfigured,
      clearOnSend,
      holdingForUpload,
    ],
  )

  const onPressSend = () => void send(value, { reason: 'user' })

  const onSuggestion = (text: string) => {
    if (clearOnSuggestedAction) onChange('')
    if (isThinking) return
    void send(text, { reason: 'suggested_action' })
  }

  const onSearchFiles = useCallback(
    (token: string) =>
      searchFiles?.(token) ?? (filePaths ? rankMentionMatches(filePaths, token, 8) : []),
    [searchFiles, filePaths],
  )

  const resolvedPlaceholder =
    placeholder ??
    (appNotes.length > 0 || recordings.length > 0
      ? APP_NOTE_TEXT.messagePlaceholder
      : isConfigured
        ? 'Message…'
        : 'Configure a model in Settings to chat.')

  const failedUploads = uploads.filter((upload) => upload.status === 'failed')
  const runningUploads = uploads.filter((upload) => upload.status === 'uploading')
  const videos = videoAttachments && !viewing ? attachments.filter((path) => isVideoPath(path)) : []
  const others = attachments.filter((path) => !videos.includes(path))
  const removePath = (path: string) =>
    onChangeAttachments?.(attachments.filter((attached) => attached !== path))
  const pill = (path: string, key: string) => (
    <View
      key={key}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: nativeSpace[2],
        paddingHorizontal: nativeSpace[4],
        paddingVertical: nativeSpace[2],
        borderRadius: nativeRadii.round,
        backgroundColor: theme.surface.muted,
        borderWidth: 1,
        borderColor: theme.border.subtle,
      }}
    >
      <AttachmentThumb path={path} images={attachmentImages} />
      <Text style={{ fontSize: 12, color: theme.text.secondary }}>
        {attachmentDisplayName(path)}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Remove ${path}`}
        onPress={() => removePath(path)}
        hitSlop={4}
      >
        <Text style={{ fontSize: 12, color: theme.text.muted }}>×</Text>
      </Pressable>
    </View>
  )

  const tileOf = (path: string) => {
    const tile = viewing
      ? attachmentTileOf(path, { pointing: !!viewing.pointing, removable: !!onChangeAttachments })
      : null
    const attachment = tile?.attachment
    if (!viewing || !tile || !attachment) return null
    const source = attachmentImages?.sourceOf(path)
    const page = tile.preview === 'pdf' ? attachmentImages?.pageSourceOf?.(path, 1) : undefined
    const pointing = viewing.pointing
    const props = {
      tile,
      ...(source ? { imageSource: source } : {}),
      ...(page ? { pageSource: page } : {}),
      onOpen: () => viewing.onOpen(attachment),
      ...(pointing ? { onPointAt: () => pointing.onPointAt(attachment) } : {}),
      ...(onChangeAttachments ? { onRemove: () => removePath(path) } : {}),
    }
    return videoAttachments && isVideoPath(path) ? (
      <ChatVideoTile key={path} {...props} chat={videoAttachments} />
    ) : (
      <AttachmentTile key={path} {...props} />
    )
  }

  return (
    <>
      {agentBand ?? null}
      {pointing ? <AppPointingBar pointing={pointing} /> : null}
      {viewing?.away ? <AttachmentPointingAwayBar away={viewing.away} /> : null}
      {attachmentUploads ? (
        <ChatUploadStrip uploads={runningUploads} onStop={attachmentUploads.stop} />
      ) : null}
      <View
        style={{
          gap: nativeSpace[3],
          borderTopWidth: 1,
          borderTopColor: theme.border.subtle,
          backgroundColor: theme.surface.raised,
          paddingHorizontal: nativeSpace[5],
          paddingTop: nativeSpace[4],
          paddingBottom: nativeSpace[5],
        }}
      >
        <ComposerRecordingRows
          recordings={recordings}
          {...(onChangeRecordings ? { onChangeRecordings } : {})}
          {...(videoAttachments ? { videoAttachments } : {})}
          initialExpanded={recordingsExpanded}
        />
        <AppNoteRows
          notes={appNotes}
          {...(onChangeAppNotes ? { onChangeNotes: onChangeAppNotes } : {})}
          pictures={pointing?.options.pictures ?? true}
          {...(attachmentImages ? { pictureSourceOf: attachmentImages.sourceOf } : {})}
          {...(onShowNote ? { onShowNote } : {})}
          {...(linkedNoteId !== undefined ? { linkedNoteId } : {})}
          {...(onLinkNote ? { onLinkNote } : {})}
        />
        <ComposerEvidenceProject
          notes={appNotes}
          recordings={recordings}
          {...(onChangeAppNotes ? { onChangeNotes: onChangeAppNotes } : {})}
          {...(onChangeRecordings ? { onChangeRecordings } : {})}
          {...(evidenceProjects ? { projects: evidenceProjects } : {})}
        />
        {failedUploads.map((upload) => (
          <FailedUpload
            key={upload.id}
            upload={upload}
            onDismiss={() => attachmentUploads?.dismiss(upload.id)}
            onRetry={() => attachmentUploads?.retry(upload.id)}
          />
        ))}

        {videoAttachments
          ? videos.map((path) => (
              <ChatVideoAttachment
                key={path}
                path={path}
                chat={videoAttachments}
                place="composer"
                {...(onChangeAttachments ? { onRemove: () => removePath(path) } : {})}
                fallback={pill(path, path)}
              />
            ))
          : null}

        {others.length > 0 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: nativeSpace[2] }}
          >
            {others.map((path, i) => tileOf(path) ?? pill(path, `${i}-${path}`))}
          </ScrollView>
        )}

        {suggestedActions &&
          suggestedActions.length > 0 &&
          !isThinking &&
          isConfigured &&
          appNotes.length === 0 &&
          recordings.length === 0 && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: nativeSpace[2] }}
            >
              {suggestedActions.map((sa, i) => (
                <Pressable
                  key={`sa-${i}`}
                  accessibilityRole="button"
                  accessibilityLabel={sa}
                  onPress={() => onSuggestion(sa)}
                  disabled={isThinking}
                  style={({ pressed }) => ({
                    paddingHorizontal: nativeSpace[5],
                    paddingVertical: nativeSpace[3],
                    borderRadius: nativeRadii.round,
                    backgroundColor: pressed ? theme.surface.muted : theme.surface.overlay,
                    borderWidth: 1,
                    borderColor: theme.border.subtle,
                    opacity: isThinking ? 0.6 : 1,
                  })}
                >
                  <Text numberOfLines={1} style={{ fontSize: 13, color: theme.text.primary }}>
                    {sa}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          )}

        <View
          style={{
            flexDirection: 'row',
            alignItems: 'flex-end',
            gap: nativeSpace[3],
          }}
        >
          {/* Left slot — single button.
            - Dictating: animated soundwave (decorative).
            - isThinking with abort wired: stop-thinking control.
            - Otherwise: attachment picker (if the host provided one). */}
          {isDictating ? (
            <View
              style={{
                width: 36,
                height: 36,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <DictationWave height={22} />
            </View>
          ) : isThinking && onAbort ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Abort"
              onPress={onAbort}
              style={({ pressed }) => ({
                width: 36,
                height: 36,
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: nativeRadii[2],
                backgroundColor: theme.surface.muted,
                opacity: pressed ? 0.7 : 1,
              })}
            >
              <Text style={{ fontSize: 14, color: theme.text.primary }}>■</Text>
            </Pressable>
          ) : onPointAtApp || onOpenWebsite ? (
            <ComposerAddMenu
              {...(onPickAttachment && isConfigured && !disconnected
                ? { onAttachFile: onPickAttachment }
                : {})}
              {...(onPointAtApp ? { onPointAtApp } : {})}
              {...(appName ? { appName } : {})}
              {...(onOpenWebsite ? { onOpenWebsite } : {})}
              {...(pointingProjects ? { projects: pointingProjects } : {})}
            />
          ) : onPickAttachment ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Attach a file"
              onPress={onPickAttachment}
              disabled={!isConfigured || disconnected}
              style={({ pressed }) => ({
                width: 36,
                height: 36,
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: nativeRadii[2],
                backgroundColor: pressed ? theme.surface.muted : 'transparent',
                opacity: !isConfigured || disconnected ? 0.4 : 1,
              })}
            >
              <IconAttach size={18} color={theme.text.secondary} />
            </Pressable>
          ) : null}

          {/* Textarea is always visible — even mid-dictation it shows the
            buffered text plus the current partial. Just `disabled` so
            the user can't type while the engine is listening. */}
          <View style={{ flex: 1 }}>
            <FileMentionsTextarea
              ref={inputRef}
              value={
                isDictating
                  ? `${value}${value && speech.partialTranscript ? ' ' : ''}${speech.partialTranscript}`
                  : value
              }
              onChangeText={onChange}
              onSearchFiles={filePaths || searchFiles ? onSearchFiles : undefined}
              describeFile={describeFile}
              onSearchReferences={onSearchReferences}
              onSearchHandles={onSearchHandles}
              onAcceptReference={onAcceptReference}
              placeholder={
                isDictating
                  ? speech.status === 'requesting-permission'
                    ? 'Waiting for microphone…'
                    : 'Listening…'
                  : resolvedPlaceholder
              }
              rows={1}
              disabled={isDictating || !isConfigured || submitting}
            />
          </View>

          {/* Right slot — single button.
            - Dictating: Stop dictation.
            - Has text + idle: Send.
            - No text + idle + dictation supported: Dictate.
            - No text + idle + no dictation: Send (disabled). */}
          {isDictating ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Stop dictation"
              onPress={stopDictation}
              style={({ pressed }) => ({
                width: 36,
                height: 36,
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: nativeRadii[2],
                backgroundColor: theme.surface.muted,
                opacity: pressed ? 0.7 : 1,
              })}
            >
              <View
                style={{
                  width: 12,
                  height: 12,
                  borderRadius: 2,
                  backgroundColor: theme.accent.primary,
                }}
              />
            </Pressable>
          ) : !hasContent && dictationAvailable && !isThinking ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Dictate"
              onPress={startDictation}
              disabled={!isConfigured || disconnected}
              style={({ pressed }) => ({
                width: 36,
                height: 36,
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: nativeRadii[2],
                backgroundColor: pressed ? theme.surface.muted : 'transparent',
                opacity: !isConfigured || disconnected ? 0.4 : 1,
              })}
            >
              <IconMic size={18} color={theme.text.secondary} />
            </Pressable>
          ) : (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={isThinking ? 'Add to pending messages' : 'Send message'}
              onPress={onPressSend}
              disabled={!canSend}
              style={({ pressed }) => ({
                width: 36,
                height: 36,
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: nativeRadii[2],
                // No background swap between enabled / disabled — matches web's
                // `disabled:opacity-40` send button which keeps the icon in
                // place and only fades it when there's nothing to send.
                opacity: canSend ? (pressed ? 0.7 : 1) : 0.4,
              })}
            >
              <IconSend size={16} color={theme.accent.primary} />
            </Pressable>
          )}
        </View>

        {(() => {
          // Same dual-source error surface as the web peer — either the
          // engine path (`speech.status === 'error'`) or the native
          // trigger path (`nativeError`) drives one Modal.
          const errorCode = nativeError ?? (speech.status === 'error' ? speech.error : undefined)
          const open = errorCode !== undefined && errorCode !== null
          const dismiss = () => {
            setNativeError(null)
            if (speech.status === 'error') speech.reset()
          }
          return (
            <Modal
              isOpen={open}
              onClose={dismiss}
              title={dictationErrorTitle(errorCode ?? '')}
              size="sm"
            >
              <View style={{ gap: 12 }}>
                <Text style={{ color: theme.text.primary }}>
                  {dictationErrorMessage(errorCode ?? '')}
                </Text>
                {dictationErrorHint(errorCode ?? '') ? (
                  <Text style={{ fontSize: 12, color: theme.text.secondary }}>
                    {dictationErrorHint(errorCode ?? '')}
                  </Text>
                ) : null}
                <View style={{ flexDirection: 'row', justifyContent: 'flex-end' }}>
                  <Button onPress={dismiss}>OK</Button>
                </View>
              </View>
            </Modal>
          )
        })()}

        {holdingForUpload ? (
          <Text style={{ fontSize: 11, color: theme.text.muted }}>{CHAT_UPLOAD_TEXT.sendHeld}</Text>
        ) : null}

        {hints && (
          <View>
            {typeof hints === 'string' ? (
              <Text style={{ fontSize: 11, color: theme.text.muted }}>{hints}</Text>
            ) : (
              hints
            )}
          </View>
        )}
      </View>
    </>
  )
}

/** A file that did not reach the composer: why, with another go where one could work. */
function FailedUpload({
  upload,
  onDismiss,
  onRetry,
}: {
  upload: ChatAttachmentUpload
  onDismiss: () => void
  onRetry: () => void
}) {
  const { theme, status } = useNativeTheme()
  if (isVideoPath(upload.name)) {
    return (
      <VideoAttachmentCard
        name={upload.name}
        view={{
          state: 'failed',
          ...(upload.error ? { line: upload.error } : {}),
          ...(upload.sizeBytes !== undefined
            ? { size: formatBytes(upload.sizeBytes) ?? undefined }
            : {}),
          canSetUp: false,
          steps: [],
        }}
        onRemove={onDismiss}
        {...(upload.canRetry ? { onRetry } : {})}
      />
    )
  }
  return (
    <View
      accessibilityRole="alert"
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: nativeSpace[3],
        paddingHorizontal: nativeSpace[4],
        paddingVertical: nativeSpace[2],
        borderRadius: nativeRadii[3],
        borderWidth: 1,
        borderColor: status.stuck.softBorder,
        backgroundColor: status.stuck.softBg,
      }}
    >
      <Text style={{ flex: 1, fontSize: 12, color: theme.text.primary }}>
        {chatUploadFailureText(upload)}
      </Text>
      {upload.canRetry ? (
        <Pressable accessibilityRole="button" onPress={onRetry} hitSlop={6}>
          <Text style={{ fontSize: 12, color: theme.accent.primary }}>
            {CHAT_UPLOAD_TEXT.retry}
          </Text>
        </Pressable>
      ) : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={CHAT_UPLOAD_TEXT.dismiss(upload.name)}
        onPress={onDismiss}
        hitSlop={6}
      >
        <Text style={{ fontSize: 14, color: theme.text.muted }}>×</Text>
      </Pressable>
    </View>
  )
}

/**
 * Map the raw engine error codes (expo-speech-recognition's
 * `ExpoSpeechRecognitionErrorCode`s + the adapter's `'permission-denied'`
 * fallback) to user-readable copy. Mirrors the web copy so the two
 * platforms read the same when an error surfaces.
 */
function dictationErrorTitle(raw: string | undefined): string {
  switch (raw) {
    case 'permission-denied':
    case 'not-allowed':
    case 'service-not-allowed':
      return 'Microphone access needed'
    case 'accessibility-permission':
      return 'Accessibility permission needed'
    case 'no-speech':
      return 'No audio detected'
    case 'audio-capture':
      return 'Microphone unavailable'
    case 'not-macos':
      return 'Native dictation unavailable'
    case 'ipc-unavailable':
      return 'Dictation bridge missing'
    case 'network':
      return 'Speech recognition needs an internet connection'
    case 'unsupported':
      return 'Dictation not available on this device'
    default:
      return 'Dictation unavailable'
  }
}

function dictationErrorMessage(raw: string | undefined): string {
  switch (raw) {
    case undefined:
    case '':
      return 'Dictation failed for an unknown reason. Please try again.'
    case 'permission-denied':
    case 'not-allowed':
    case 'service-not-allowed':
      return 'Microphone access was denied for this app.'
    case 'no-speech':
      return "We didn't catch any audio. Speak closer to the microphone and try again."
    case 'audio-capture':
      return 'No microphone was found, or another app is using it.'
    case 'network':
      return 'On this device, speech recognition needs an internet connection and we couldn’t reach the service. Check your connection and try again.'
    case 'unsupported':
      return 'Speech recognition isn’t supported on this device.'
    case 'aborted':
      return 'Dictation was stopped before any audio was captured.'
    default:
      return `Dictation error: ${raw}`
  }
}

function dictationErrorHint(raw: string | undefined): string {
  switch (raw) {
    case 'permission-denied':
    case 'not-allowed':
    case 'service-not-allowed':
      return 'If you previously denied microphone access, allow it from your system settings and try again.'
    case 'audio-capture':
      return 'Check that no other app is holding the microphone.'
    default:
      return ''
  }
}

function AttachmentThumb({
  path,
  images,
}: {
  path: string
  images: NativeAttachmentImages | undefined
}) {
  const [failed, setFailed] = useState(false)
  const source = images && isImageAttachment(path) ? images.sourceOf(path) : undefined
  if (!source || failed) return null
  return (
    <Image
      source={source}
      onError={() => setFailed(true)}
      accessibilityIgnoresInvertColors
      style={{
        width: COMPOSER_IMAGE_THUMB_SIZE,
        height: COMPOSER_IMAGE_THUMB_SIZE,
        borderRadius: nativeRadii.round,
        marginLeft: -nativeSpace[2],
      }}
    />
  )
}
