import type { ReviewEvidenceTestRunResult } from 'thefactory-tools/types'

import type { ChatAttachmentFile } from '../api/chatAttachmentUploadTypes'
import type { SignOffFile, SignOffFileProof, SignOffFileTarget } from './signOffFileTypes'

/** Proof a person files from their own machine: files, or a test run's log. */
export type HostProofMode = 'files' | 'test-run'

/** Host proof as its form holds it, every field as typed. */
export type HostProofDraft = {
  mode: HostProofMode
  /** With `files`: what the person chose. */
  files: ChatAttachmentFile[]
  /** What it shows, in their words; listed and cited by. */
  label: string
  /** The feature it proves, `''` for none. */
  featureId: string
  /** With a picker of picks: the key of the one chosen, `''` for none yet. */
  pick: string
  testCommand: string
  testCommit: string
  testResult: ReviewEvidenceTestRunResult
  /** The run's output, pasted; filed as its log. */
  testLog: string
}

/** One file to file, with what it proves. */
export type HostProofUpload = { file: ChatAttachmentFile; proof: SignOffFileProof }

/** How filing host proof went: what was filed, and why it stopped when it did. */
export type HostProofFiled =
  | { ok: true; evidenceIds: string[] }
  | { ok: false; error: string; evidenceIds: string[] }

/** Files one upload, answering the item it was filed as, or nothing when it was not. */
export type HostProofAdd = (
  file: ChatAttachmentFile,
  proof: SignOffFileProof,
) => Promise<Pick<SignOffFile, 'evidenceId'> | undefined>

/** Settles what the proof is for, citing the filed ids: whether it was recorded. */
export type HostProofSettle = (evidenceIds: string[]) => Promise<boolean>

/** A feature proof can be filed against, as a picker lists it. */
export type HostProofFeature = { id: string; title: string }

/** One thing proof at a group's sign-off can be filed against, as its picker offers it. */
export type HostProofPick = {
  key: string
  label: string
  proof: Pick<SignOffFileProof, 'featureId' | 'needsYouItemId'>
  /** The leg it is on. */
  onLeg: string
  /** The leg it is on, named to the route only when another leg has the same id. */
  legId?: string
}

/** Picks under one heading: a repo's features, or the open "Needs you" items. */
export type HostProofPickGroup = { key: string; label: string; picks: HostProofPick[] }

/** What a group's proof can be filed against, leg by leg, as its route answers it. */
export type GroupProofTargets = {
  legs: {
    legId: string
    projectId: string
    features: { id: string; title: string }[]
    needsYou: { id: string; text: string }[]
  }[]
}

/** A group's proof picker: what it offers, whether that is still on its way, and where a pick's proof goes. */
export type HostProofPicking = {
  groups: readonly HostProofPickGroup[]
  loading: boolean
  targetOf: (pick: HostProofPick) => SignOffFileTarget
  /** Settles a picked "Needs you" item on its leg's run, citing the proof filed: whether it was recorded. */
  settle?: (pick: HostProofPick, evidenceIds: string[], summary: string) => Promise<boolean>
}

/** Settling items from a group's proof picker: the picks hidden as settled or settling, what is under way or done, and why the last was refused. */
export type GroupProofSettleState = {
  hidden: string[]
  line?: string
  error?: string
}
