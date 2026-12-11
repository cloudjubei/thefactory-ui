import type { ReviewEvidenceRef } from 'thefactory-tools/types'

import {
  HOST_PROOF_COMMIT_PATTERN,
  HOST_PROOF_LOG_NAME,
  HOST_PROOF_TEXT,
} from './hostProofConstants'
import type {
  HostProofAdd,
  HostProofDraft,
  HostProofFiled,
  HostProofMode,
  HostProofSettle,
  HostProofUpload,
} from './hostProofTypes'
import type { SignOffFileProof } from './signOffFileTypes'

/** A form with nothing in it yet, on `mode`. Pure. */
export function emptyHostProofDraft(mode: HostProofMode = 'files'): HostProofDraft {
  return {
    mode,
    files: [],
    label: '',
    featureId: '',
    testCommand: '',
    testCommit: '',
    testResult: 'passed',
    testLog: '',
  }
}

/** Why the form cannot be filed yet, or nothing when it can. Pure. */
export function hostProofProblem(draft: HostProofDraft): string | undefined {
  if (draft.mode === 'files') return draft.files.length > 0 ? undefined : HOST_PROOF_TEXT.needsFile
  if (!draft.testCommand.trim()) return HOST_PROOF_TEXT.needsCommand
  const commit = draft.testCommit.trim()
  return commit && !HOST_PROOF_COMMIT_PATTERN.test(commit) ? HOST_PROOF_TEXT.badCommit : undefined
}

/** A test run's log as a file: what was pasted, else its command and how it ended. Pure. */
function testRunLog(draft: HostProofDraft): HostProofUpload['file'] {
  const text = draft.testLog.trim()
    ? draft.testLog
    : `$ ${draft.testCommand.trim()}\n${draft.testResult}\n`
  const blob = new Blob([text], { type: 'text/plain' })
  return { name: HOST_PROOF_LOG_NAME, size: blob.size, blob }
}

/**
 * What to file for the form, each with what it proves — `target`, the item it
 * is for, and the feature chosen: each chosen file, labelled when it is the
 * only one; or a test run's log with its command, commit and result. Pure.
 */
export function hostProofUploads(
  draft: HostProofDraft,
  target: Pick<SignOffFileProof, 'needsYouItemId'>,
): HostProofUpload[] {
  const label = draft.label.trim()
  const featureId = draft.featureId.trim()
  const base: SignOffFileProof = {
    ...(featureId ? { featureId } : {}),
    ...(target.needsYouItemId ? { needsYouItemId: target.needsYouItemId } : {}),
  }
  if (draft.mode === 'files') {
    const one = draft.files.length === 1
    return draft.files.map((file) => ({
      file,
      proof: { ...base, ...(one && label ? { label } : {}) },
    }))
  }
  const commit = draft.testCommit.trim().toLowerCase()
  return [
    {
      file: testRunLog(draft),
      proof: {
        ...base,
        ...(label ? { label } : {}),
        testRun: {
          command: draft.testCommand.trim(),
          ...(commit ? { commit } : {}),
          result: draft.testResult,
        },
      },
    },
  ]
}

/** The words a decision the proof settles records: its label, else what it is. Pure. */
export function hostProofSummary(draft: HostProofDraft): string {
  const label = draft.label.trim()
  if (label) return label
  return draft.mode === 'test-run'
    ? HOST_PROOF_TEXT.testRunSummary(draft.testCommand.trim(), draft.testResult)
    : HOST_PROOF_TEXT.filesSummary(draft.files.length)
}

/** A filed item's test run and where it ran, in a line; nothing when it says neither. Pure. */
export function hostProofLine(
  ref: Pick<ReviewEvidenceRef, 'testRun' | 'ranOn'>,
): string | undefined {
  const run = ref.testRun
    ? `\`${ref.testRun.command}\`${ref.testRun.commit ? ` at ${ref.testRun.commit.slice(0, 7)}` : ''}: ${ref.testRun.result}`
    : undefined
  const where = ref.ranOn === 'host' ? HOST_PROOF_TEXT.onHost : undefined
  const parts = [run, where].filter(Boolean)
  return parts.length > 0 ? parts.join(' · ') : undefined
}

/**
 * File each upload in turn, then settle what it is for citing every one filed;
 * stops at the first not filed, settling nothing. Without `settle`, files only.
 */
export async function fileHostProof(
  uploads: readonly HostProofUpload[],
  add: HostProofAdd,
  settle?: HostProofSettle,
): Promise<HostProofFiled> {
  const evidenceIds: string[] = []
  for (const upload of uploads) {
    const filed = await add(upload.file, upload.proof)
    if (!filed) return { ok: false, error: HOST_PROOF_TEXT.notFiled(upload.file.name), evidenceIds }
    evidenceIds.push(filed.evidenceId)
  }
  if (settle && !(await settle(evidenceIds))) {
    return { ok: false, error: HOST_PROOF_TEXT.notSettled, evidenceIds }
  }
  return { ok: true, evidenceIds }
}
