import { useRef, useState } from 'react'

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
import { IconAttach, IconCheck } from '../../../icons'
import Alert from '../../../primitives/Alert'
import { Button } from '../../../primitives/Button'
import HostProofForm from './HostProofForm'

export type SignOffFileAddProps = {
  /** Where a file can go: one button each. Nothing shows without one. */
  places: readonly SignOffFilePlace[]
  files: UseSignOffFiles
  /** With it, each place also takes proof from the person's machine, against one of these features. */
  proof?: { features: readonly HostProofFeature[] }
  /** The place whose proof form starts open, as a showcase state shows it. */
  proofOpenFor?: string
  /** What that form starts with, as a showcase state shows it. */
  proofDraft?: HostProofDraft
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
}: SignOffFileAddProps) {
  const input = useRef<HTMLInputElement>(null)
  const chosen = useRef<SignOffFileTarget | null>(null)
  const [proofFor, setProofFor] = useState<string | undefined>(proofOpenFor)
  const [proofError, setProofError] = useState<string | undefined>()
  if (places.length === 0) return null
  const last = files.added.at(-1)
  const lastLine = last?.testRun ? hostProofLine(last) : undefined
  const proofPlace = places.find((place) => place.key === proofFor)

  const fileProof = (target: SignOffFileTarget, draft: HostProofDraft) => {
    setProofFor(undefined)
    setProofError(undefined)
    void fileHostProof(hostProofUploads(draft, {}), (file, filed) =>
      files.add(target, file, filed),
    ).then((done) => setProofError(done.ok ? undefined : done.error))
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
        {proof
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
      {proof && proofPlace ? (
        <HostProofForm
          features={proof.features}
          submitLabel={HOST_PROOF_TEXT.submit}
          onSubmit={(draft) => fileProof(proofPlace.target, draft)}
          onCancel={() => setProofFor(undefined)}
          {...(proofDraft ? { initial: proofDraft } : {})}
        />
      ) : null}
      {files.error ? <Alert variant="error">{files.error}</Alert> : null}
      {proofError ? <Alert variant="error">{proofError}</Alert> : null}
    </div>
  )
}
