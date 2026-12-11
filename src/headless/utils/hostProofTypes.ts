import type { ReviewEvidenceTestRunResult } from 'thefactory-tools/types'

import type { ChatAttachmentFile } from '../api/chatAttachmentUploadTypes'
import type { SignOffFile, SignOffFileProof } from './signOffFileTypes'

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
