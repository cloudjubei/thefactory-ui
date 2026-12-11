import { useState } from 'react'
import { Text, View } from 'react-native'

import {
  HOST_PROOF_TEXT,
  SIGN_OFF_FILE_TEXT,
  fileHostProof,
  hostProofLine,
  hostProofUploads,
  type HostProofDraft,
  type HostProofFeature,
  type SignOffFilePlace,
  type SignOffFileTarget,
  type UseSignOffFiles,
} from '../../../../headless'
import type { ChatAttachmentFile } from '../../../../headless/api'
import { useNativeTheme } from '../../../hooks/useNativeTheme'
import { IconAttach, IconCheck } from '../../../icons'
import Alert from '../../../primitives/Alert'
import { Button } from '../../../primitives/Button'
import HostProofForm from './HostProofForm'

export type SignOffFileAddProps = {
  /** Where a file can go: one button each. Nothing shows without one, or without a picker. */
  places: readonly SignOffFilePlace[]
  files: UseSignOffFiles
  /** The app's file picker. */
  pickFiles?: () => Promise<ChatAttachmentFile[]>
  /** With it, each place also takes proof from the person's machine, against one of these features. */
  proof?: { features: readonly HostProofFeature[] }
  /** The place whose proof form starts open, as a showcase state shows it. */
  proofOpenFor?: string
  /** What that form starts with, as a showcase state shows it. */
  proofDraft?: HostProofDraft
}

/** Native peer of web's `SignOffFileAdd`: a file of the person's own added at a sign-off, or proof against a feature. */
export default function SignOffFileAdd({
  places,
  files,
  pickFiles,
  proof,
  proofOpenFor,
  proofDraft,
}: SignOffFileAddProps) {
  const { theme } = useNativeTheme()
  const [proofFor, setProofFor] = useState<string | undefined>(proofOpenFor)
  const [proofError, setProofError] = useState<string | undefined>()
  if (places.length === 0 || !pickFiles) return null
  const last = files.added.at(-1)
  const lastLine = last?.testRun ? hostProofLine(last) : undefined
  const line = files.adding
    ? SIGN_OFF_FILE_TEXT.adding(files.adding)
    : last
      ? `${SIGN_OFF_FILE_TEXT.added(last.name)}${lastLine ? ` ${lastLine}` : ''}`
      : undefined
  const proofPlace = places.find((place) => place.key === proofFor)

  const fileProof = (target: SignOffFileTarget, draft: HostProofDraft) => {
    setProofFor(undefined)
    setProofError(undefined)
    void fileHostProof(hostProofUploads(draft, {}), (file, filed) =>
      files.add(target, file, filed),
    ).then((done) => setProofError(done.ok ? undefined : done.error))
  }

  return (
    <View style={{ gap: 6 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {places.map((place) => (
          <Button
            key={place.key}
            size="sm"
            variant="secondary"
            disabled={files.adding !== null}
            onPress={() => {
              void pickFiles()
                .catch((): ChatAttachmentFile[] => [])
                .then(([file]) => (file ? files.add(place.target, file) : undefined))
            }}
          >
            <IconAttach size={14} color={theme.text.secondary} />
            {place.label}
          </Button>
        ))}
        {proof
          ? places.map((place) => (
              <Button
                key={`proof-${place.key}`}
                size="sm"
                variant="secondary"
                disabled={files.adding !== null}
                onPress={() => setProofFor(proofFor === place.key ? undefined : place.key)}
              >
                <IconCheck size={14} color={theme.text.secondary} />
                {place.repo ? HOST_PROOF_TEXT.openTo(place.repo) : HOST_PROOF_TEXT.open}
              </Button>
            ))
          : null}
      </View>
      {line ? (
        <Text
          accessibilityLiveRegion="polite"
          style={{ fontSize: 11.5, color: theme.text.secondary }}
        >
          {line}
        </Text>
      ) : null}
      {proof && proofPlace ? (
        <HostProofForm
          features={proof.features}
          pickFiles={pickFiles}
          submitLabel={HOST_PROOF_TEXT.submit}
          onSubmit={(draft) => fileProof(proofPlace.target, draft)}
          onCancel={() => setProofFor(undefined)}
          {...(proofDraft ? { initial: proofDraft } : {})}
        />
      ) : null}
      {files.error ? <Alert variant="error">{files.error}</Alert> : null}
      {proofError ? <Alert variant="error">{proofError}</Alert> : null}
    </View>
  )
}
