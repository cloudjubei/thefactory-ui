import { useState } from 'react'
import { useEvidenceReference, type UseRunSignOffEvidence } from '../../../headless'
import EvidenceTargetOverlay from '../chat/EvidenceTargetOverlay'
import SignOffEvidenceSection from './signoff/SignOffEvidenceSection'

function OpenedEvidence({
  projectId,
  evidenceId,
  onClose,
}: {
  projectId: string
  evidenceId: string
  onClose: () => void
}) {
  const { view } = useEvidenceReference({ kind: 'evidence', projectId, evidenceId })
  return view?.open ? <EvidenceTargetOverlay target={view.open} onClose={onClose} /> : null
}

export interface RunSignoffEvidenceProps {
  /** The run's Evidence section, read where its sign-off is shown. */
  evidence: UseRunSignOffEvidence
  /** The project whose evidence store holds the run's files. */
  projectId: string
  /** Ask the run to capture a missing item again; no button without it. */
  onCapture?: (note: string) => void
}

/**
 * A run's Evidence section at its sign-off, when its project requires one: a
 * filed item opens in place, a missing one is asked for again. Nothing while
 * the setting is off. Native peer: `native/compound/process/RunSignoffEvidence`.
 */
export default function RunSignoffEvidence({
  evidence,
  projectId,
  onCapture,
}: RunSignoffEvidenceProps) {
  const [opened, setOpened] = useState<string | undefined>()
  if (!evidence.section) return null
  return (
    <>
      <SignOffEvidenceSection
        view={evidence.section}
        onReveal={evidence.reveal}
        revealing={evidence.revealing}
        error={evidence.error}
        onOpen={setOpened}
        {...(onCapture ? { onCapture } : {})}
      />
      {opened ? (
        <OpenedEvidence
          projectId={projectId}
          evidenceId={opened}
          onClose={() => setOpened(undefined)}
        />
      ) : null}
    </>
  )
}
