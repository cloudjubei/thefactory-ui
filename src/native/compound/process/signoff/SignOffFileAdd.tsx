import { useState } from 'react'
import { Text, View } from 'react-native'

import {
  HOST_PROOF_PICK_KEY,
  HOST_PROOF_TEXT,
  SIGN_OFF_FILE_TEXT,
  endGroupProofSettle,
  fileHostProof,
  hostProofLine,
  hostProofPickOf,
  hostProofSettles,
  hostProofSummary,
  hostProofUploads,
  picksWithout,
  startGroupProofSettle,
  type GroupProofSettleState,
  type HostProofDraft,
  type HostProofFeature,
  type HostProofPicking,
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
  /**
   * With features, each place also takes proof from the person's machine,
   * against one of them. With `picking`, one "Add proof" takes it against a
   * feature or "Needs you" item picked under its repo, filed where that goes.
   */
  proof?: { features: readonly HostProofFeature[] } | { picking: HostProofPicking }
  /** The place whose proof form starts open — `'pick'` for a picking sign-off's — as a showcase state shows it. */
  proofOpenFor?: string
  /** What that form starts with, as a showcase state shows it. */
  proofDraft?: HostProofDraft
  /** Where settling picked items starts, as a showcase state shows it. */
  settleState?: GroupProofSettleState
}

/** Native peer of web's `SignOffFileAdd`: a file of the person's own added at a sign-off, or proof against a feature or picked item. */
export default function SignOffFileAdd({
  places,
  files,
  pickFiles,
  proof,
  proofOpenFor,
  proofDraft,
  settleState,
}: SignOffFileAddProps) {
  const { theme } = useNativeTheme()
  const [proofFor, setProofFor] = useState<string | undefined>(proofOpenFor)
  const [proofError, setProofError] = useState<string | undefined>()
  const [settling, setSettling] = useState<GroupProofSettleState>(settleState ?? { hidden: [] })
  if (places.length === 0 || !pickFiles) return null
  const last = files.added.at(-1)
  const lastLine = last?.testRun ? hostProofLine(last) : undefined
  const line = files.adding
    ? SIGN_OFF_FILE_TEXT.adding(files.adding)
    : last
      ? `${SIGN_OFF_FILE_TEXT.added(last.name)}${lastLine ? ` ${lastLine}` : ''}`
      : undefined
  const picking = proof && 'picking' in proof ? proof.picking : undefined
  const features = proof && 'features' in proof ? proof.features : undefined
  const proofPlace = places.find((place) => place.key === proofFor)
  const pickOpen = picking !== undefined && proofFor === HOST_PROOF_PICK_KEY
  const shown = picking
    ? { groups: picksWithout(picking.groups, settling.hidden), loading: picking.loading }
    : undefined
  const offersPick = shown !== undefined && (shown.loading || shown.groups.length > 0)
  const settles = picking?.settle
    ? (draft: HostProofDraft) => hostProofSettles(hostProofPickOf(shown?.groups ?? [], draft.pick))
    : undefined

  const fileProof = (target: SignOffFileTarget, draft: HostProofDraft) => {
    setProofFor(undefined)
    setProofError(undefined)
    void fileHostProof(hostProofUploads(draft, {}), (file, filed) =>
      files.add(target, file, filed),
    ).then((done) => setProofError(done.ok ? undefined : done.error))
  }

  const filePick = (draft: HostProofDraft) => {
    const pick = picking ? hostProofPickOf(picking.groups, draft.pick) : undefined
    if (!picking || !pick) return
    setProofFor(undefined)
    setProofError(undefined)
    const target = picking.targetOf(pick)
    void fileHostProof(hostProofUploads(draft, pick.proof), (file, filed) =>
      files.add(target, file, filed),
    ).then((done) => setProofError(done.ok ? undefined : done.error))
  }

  const filePickAndSettle = (draft: HostProofDraft) => {
    const pick = picking ? hostProofPickOf(picking.groups, draft.pick) : undefined
    const settle = picking?.settle
    if (!picking || !pick || !settle || !hostProofSettles(pick)) return
    setProofFor(undefined)
    setProofError(undefined)
    setSettling((prev) => startGroupProofSettle(prev, pick))
    const summary = hostProofSummary(draft)
    const target = picking.targetOf(pick)
    void fileHostProof(
      hostProofUploads(draft, pick.proof),
      (file, filed) => files.add(target, file, filed),
      (evidenceIds) => settle(pick, evidenceIds, summary),
    ).then((done) =>
      setSettling((prev) => endGroupProofSettle(prev, pick, done.ok ? undefined : done.error)),
    )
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
        {offersPick ? (
          <Button
            size="sm"
            variant="secondary"
            disabled={files.adding !== null}
            onPress={() => setProofFor(pickOpen ? undefined : HOST_PROOF_PICK_KEY)}
          >
            <IconCheck size={14} color={theme.text.secondary} />
            {HOST_PROOF_TEXT.open}
          </Button>
        ) : null}
        {features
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
      {picking && pickOpen ? (
        <HostProofForm
          picks={shown ?? picking}
          {...(settles ? { settle: { offered: settles, onSubmit: filePickAndSettle } } : {})}
          pickFiles={pickFiles}
          submitLabel={HOST_PROOF_TEXT.submit}
          onSubmit={filePick}
          onCancel={() => setProofFor(undefined)}
          {...(proofDraft ? { initial: proofDraft } : {})}
        />
      ) : null}
      {features && proofPlace ? (
        <HostProofForm
          features={features}
          pickFiles={pickFiles}
          submitLabel={HOST_PROOF_TEXT.submit}
          onSubmit={(draft) => fileProof(proofPlace.target, draft)}
          onCancel={() => setProofFor(undefined)}
          {...(proofDraft ? { initial: proofDraft } : {})}
        />
      ) : null}
      {files.error ? <Alert variant="error">{files.error}</Alert> : null}
      {proofError ? <Alert variant="error">{proofError}</Alert> : null}
      {settling.line ? (
        <Text
          accessibilityLiveRegion="polite"
          style={{ fontSize: 11.5, color: theme.text.secondary }}
        >
          {settling.line}
        </Text>
      ) : null}
      {settling.error ? <Alert variant="error">{settling.error}</Alert> : null}
    </View>
  )
}
