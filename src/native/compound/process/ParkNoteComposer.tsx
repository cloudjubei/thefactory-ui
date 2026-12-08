import { useState } from 'react'
import { Text, View } from 'react-native'

import {
  PARK_NOTE_CANCEL,
  PARK_NOTE_COPY,
  PARK_NOTE_MAX_LENGTH,
  REQUEST_PROOF_HEADING,
  parkDetailForNote,
  parkNoteCounter,
  parkNoteToSend,
  toggleRequestedProof,
  type AnswerFilesSource,
  type ParkNoteCopy,
  type ProcessParkChoice,
  type ProofKind,
  type RequestProofChoice,
} from '../../../headless'
import { nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { Button } from '../../primitives/Button'
import { Switch } from '../../primitives/Switch'
import { useCanonicalizeReferences } from '../../../headless/contexts/ReferenceRenderingContext'
import ReferenceTextarea from '../files/ReferenceTextarea'
import AnswerFiles from './AnswerFiles'
import type { ChatAttachmentFile } from '../../../headless/api'

export type ParkNoteComposerProps = {
  /** The composer's words, when they are not a gate's — an answer to a waiting agent. */
  copy?: ParkNoteCopy
  /** The note is the answer: it cannot be sent blank. */
  required?: boolean
  /** The proof a request for changes can require of its fix, offered as switches. */
  proofChoices?: readonly RequestProofChoice[]
  /** The proof switched on to start with. */
  proofPreset?: readonly ProofKind[]
  /** Where files handed to the waiting agent with the answer come from — offered only when given. */
  answerFiles?: AnswerFilesSource
  /** The files handed over to start with. */
  initialFiles?: readonly string[]
  /** The app's file picker, for files attached from this device. */
  pickAnswerFiles?: () => Promise<ChatAttachmentFile[]>
  /** What the field starts with — a drafted message to edit. */
  initialDraft?: string
  /** Every edit of the field, for an owner that keeps the words beyond this composer. */
  onDraftChange?: (draft: string) => void
  /** What the choice does, when a note changes it: shown under the field, following the note as it is typed. */
  detail?: Pick<ProcessParkChoice, 'detail' | 'detailWithNote'>
  onSend: (note: string | undefined, requestedProof?: ProofKind[], files?: string[]) => void
  onCancel: () => void
  /** The note was sent and is not answered yet: Send shows it, and nothing more is sent. */
  busy?: boolean
}

/** The note a choice like "Request changes" carries, written in place of the choice row. */
export default function ParkNoteComposer({
  copy: givenCopy,
  required = false,
  proofChoices,
  proofPreset,
  answerFiles,
  initialFiles,
  initialDraft,
  onDraftChange,
  pickAnswerFiles,
  detail,
  onSend,
  onCancel,
  busy = false,
}: ParkNoteComposerProps) {
  const { theme, status } = useNativeTheme()
  const [draft, setDraft] = useState(initialDraft ?? '')
  const [files, setFiles] = useState<string[]>(() => [...(initialFiles ?? [])])
  const [proof, setProof] = useState<ProofKind[]>(() => [...(proofPreset ?? [])])
  const copy = givenCopy ?? PARK_NOTE_COPY
  const counter = parkNoteCounter(draft)
  const note = parkNoteToSend(draft)
  const canonicalize = useCanonicalizeReferences()
  const edit = (text: string) => {
    setDraft(text)
    onDraftChange?.(text)
  }

  return (
    <View style={{ width: '100%', gap: nativeSpace[2] }}>
      <ReferenceTextarea
        rows={3}
        autoFocus
        value={draft}
        onChangeText={edit}
        placeholder={copy.prompt}
        textInputProps={{ maxLength: PARK_NOTE_MAX_LENGTH, accessibilityLabel: copy.prompt }}
      />
      {detail ? (
        <Text
          accessibilityLiveRegion="polite"
          style={{ fontSize: 12, lineHeight: 16, color: theme.text.secondary }}
        >
          {parkDetailForNote(detail.detail, detail, draft)}
        </Text>
      ) : null}
      {answerFiles ? (
        <AnswerFiles
          source={answerFiles}
          {...(pickAnswerFiles ? { pickDeviceFiles: pickAnswerFiles } : {})}
          files={files}
          onChange={setFiles}
        />
      ) : null}
      {proofChoices && proofChoices.length > 0 ? (
        <View style={{ gap: nativeSpace[2] }}>
          <Text
            accessibilityRole="header"
            style={{
              fontSize: 11,
              fontWeight: '600',
              textTransform: 'uppercase',
              letterSpacing: 0.6,
              color: theme.text.muted,
            }}
          >
            {REQUEST_PROOF_HEADING}
          </Text>
          {proofChoices.map((choice) => (
            <View key={choice.kind} style={{ gap: 2 }}>
              <Switch
                checked={proof.includes(choice.kind)}
                disabled={choice.unavailable !== undefined && !proof.includes(choice.kind)}
                onCheckedChange={(on) =>
                  setProof((kinds) => toggleRequestedProof(kinds, choice.kind, on))
                }
                label={choice.label}
              />
              {choice.unavailable ? (
                <Text style={{ fontSize: 10.5, color: status.review.softFg, paddingLeft: 40 }}>
                  {choice.unavailable}
                </Text>
              ) : null}
            </View>
          ))}
        </View>
      ) : null}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: nativeSpace[2] }}>
        <Button
          size="sm"
          variant="primary"
          disabled={required && note === undefined}
          loading={busy}
          onPress={() =>
            onSend(
              note === undefined ? undefined : canonicalize(note),
              proofChoices ? proof : undefined,
              answerFiles && files.length > 0 ? files : undefined,
            )
          }
        >
          {copy.submitLabel}
        </Button>
        <Button size="sm" variant="ghost" disabled={busy} onPress={onCancel}>
          {PARK_NOTE_CANCEL}
        </Button>
        {counter ? (
          <Text
            accessibilityLiveRegion="polite"
            style={{
              marginLeft: 'auto',
              fontSize: 11,
              fontVariant: ['tabular-nums'],
              color: theme.text.muted,
            }}
          >
            {counter}
          </Text>
        ) : null}
      </View>
    </View>
  )
}
