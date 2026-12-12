import { useRef, useState } from 'react'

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
import { IconAttach, IconCheck } from '../../../icons'
import Alert from '../../../primitives/Alert'
import { Button } from '../../../primitives/Button'
import HostProofForm from './HostProofForm'

export type SignOffFileAddProps = {
  /** Where a file can go: one button each. Nothing shows without one. */
  places: readonly SignOffFilePlace[]
  files: UseSignOffFiles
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

/**
 * "Add a file" at a sign-off: a screenshot, an email render or any file of the
 * person's own, filed as theirs so the sign-off and the ticket update see it.
 * Says at once which file is on its way. With `proof`, "Add proof" files
 * screenshots or a test run from the person's machine against the feature it
 * proves. Native peer: `native/…/SignOffFileAdd`.
 */
export default function SignOffFileAdd({
  places,
  files,
  proof,
  proofOpenFor,
  proofDraft,
  settleState,
}: SignOffFileAddProps) {
  const input = useRef<HTMLInputElement>(null)
  const chosen = useRef<SignOffFileTarget | null>(null)
  const [proofFor, setProofFor] = useState<string | undefined>(proofOpenFor)
  const [proofError, setProofError] = useState<string | undefined>()
  const [settling, setSettling] = useState<GroupProofSettleState>(settleState ?? { hidden: [] })
  if (places.length === 0) return null
  const last = files.added.at(-1)
  const lastLine = last?.testRun ? hostProofLine(last) : undefined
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

  const onFile = (file: File | undefined) => {
    if (input.current) input.current.value = ''
    const target = chosen.current
    if (!file || !target) return
    void files.add(target, { name: file.name, size: file.size, blob: file })
  }

  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <div className="flex flex-wrap items-center gap-2">
        {places.map((place) => (
          <Button
            key={place.key}
            size="sm"
            variant="secondary"
            disabled={files.adding !== null}
            onClick={() => {
              chosen.current = place.target
              input.current?.click()
            }}
          >
            <IconAttach className="size-3.5" />
            {place.label}
          </Button>
        ))}
        {offersPick ? (
          <Button
            size="sm"
            variant="secondary"
            aria-expanded={pickOpen}
            disabled={files.adding !== null}
            onClick={() => setProofFor(pickOpen ? undefined : HOST_PROOF_PICK_KEY)}
          >
            <IconCheck className="size-3.5" />
            {HOST_PROOF_TEXT.open}
          </Button>
        ) : null}
        {features
          ? places.map((place) => (
              <Button
                key={`proof-${place.key}`}
                size="sm"
                variant="secondary"
                aria-expanded={proofFor === place.key}
                disabled={files.adding !== null}
                onClick={() => setProofFor(proofFor === place.key ? undefined : place.key)}
              >
                <IconCheck className="size-3.5" />
                {place.repo ? HOST_PROOF_TEXT.openTo(place.repo) : HOST_PROOF_TEXT.open}
              </Button>
            ))
          : null}
        <input
          ref={input}
          type="file"
          hidden
          aria-hidden
          tabIndex={-1}
          onChange={(e) => onFile(e.target.files?.[0])}
        />
      </div>
      {files.adding ? (
        <span className="text-[11.5px] text-(--text-secondary)" aria-live="polite">
          {SIGN_OFF_FILE_TEXT.adding(files.adding)}
        </span>
      ) : last ? (
        <span className="text-[11.5px] text-(--text-secondary)" aria-live="polite">
          {SIGN_OFF_FILE_TEXT.added(last.name)}
          {lastLine ? ` ${lastLine}` : ''}
        </span>
      ) : null}
      {picking && pickOpen ? (
        <HostProofForm
          picks={shown ?? picking}
          {...(settles ? { settle: { offered: settles, onSubmit: filePickAndSettle } } : {})}
          submitLabel={HOST_PROOF_TEXT.submit}
          onSubmit={filePick}
          onCancel={() => setProofFor(undefined)}
          {...(proofDraft ? { initial: proofDraft } : {})}
        />
      ) : null}
      {features && proofPlace ? (
        <HostProofForm
          features={features}
          submitLabel={HOST_PROOF_TEXT.submit}
          onSubmit={(draft) => fileProof(proofPlace.target, draft)}
          onCancel={() => setProofFor(undefined)}
          {...(proofDraft ? { initial: proofDraft } : {})}
        />
      ) : null}
      {files.error ? <Alert variant="error">{files.error}</Alert> : null}
      {proofError ? <Alert variant="error">{proofError}</Alert> : null}
      {settling.line ? (
        <span className="text-[11.5px] text-(--text-secondary)" aria-live="polite">
          {settling.line}
        </span>
      ) : null}
      {settling.error ? <Alert variant="error">{settling.error}</Alert> : null}
    </div>
  )
}
