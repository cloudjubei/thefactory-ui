import type { ReviewEvidenceRef } from 'thefactory-tools/types'

import {
  HOST_PROOF_COMMIT_PATTERN,
  HOST_PROOF_LOG_NAME,
  HOST_PROOF_NEEDS_YOU_GROUP_KEY,
  HOST_PROOF_TEXT,
} from './hostProofConstants'
import type {
  GroupProofSettleState,
  GroupProofTargets,
  HostProofAdd,
  HostProofDraft,
  HostProofFiled,
  HostProofMode,
  HostProofPick,
  HostProofPickGroup,
  HostProofSettle,
  HostProofUpload,
} from './hostProofTypes'
import type { SignOffFileProof, SignOffFileTarget } from './signOffFileTypes'

/** A form with nothing in it yet, on `mode`. Pure. */
export function emptyHostProofDraft(mode: HostProofMode = 'files'): HostProofDraft {
  return {
    mode,
    files: [],
    label: '',
    featureId: '',
    pick: '',
    testCommand: '',
    testCommit: '',
    testResult: 'passed',
    testLog: '',
  }
}

/** Why the form cannot be filed yet — with `needsPick`, nothing picked first — or nothing when it can. Pure. */
export function hostProofProblem(draft: HostProofDraft, needsPick = false): string | undefined {
  if (needsPick && !draft.pick) return HOST_PROOF_TEXT.needsPick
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
 * What to file for the form, each with what it proves — `target`, the item or
 * feature it is for, else the feature chosen: each chosen file, labelled when
 * it is the only one; or a test run's log with its command, commit and result. Pure.
 */
export function hostProofUploads(
  draft: HostProofDraft,
  target: Pick<SignOffFileProof, 'featureId' | 'needsYouItemId'>,
): HostProofUpload[] {
  const label = draft.label.trim()
  const featureId = target.featureId ?? draft.featureId.trim()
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

/** The ids more than one leg has. */
function sharedIds(ids: readonly string[]): Set<string> {
  return new Set(ids.filter((id, index) => ids.indexOf(id) !== index))
}

/**
 * What a group's proof picker offers: each repo's features under its name, in
 * leg order, then every open "Needs you" item under one heading, named with
 * its repo when there is more than one. A pick names its leg only when another
 * leg has the same id; the route finds it otherwise. Repos with nothing to
 * prove are left out. Pure.
 */
export function groupProofPicks(
  targets: GroupProofTargets,
  repos: readonly { legId: string; name: string }[],
): HostProofPickGroup[] {
  const nameOf = (leg: GroupProofTargets['legs'][number]) =>
    repos.find((repo) => repo.legId === leg.legId)?.name ?? leg.projectId
  const sharedFeatures = sharedIds(targets.legs.flatMap((leg) => leg.features.map((f) => f.id)))
  const sharedItems = sharedIds(targets.legs.flatMap((leg) => leg.needsYou.map((i) => i.id)))
  const named = (legId: string, shared: boolean) => (shared ? { legId } : {})
  const features: HostProofPickGroup[] = targets.legs
    .filter((leg) => leg.features.length > 0)
    .map((leg) => ({
      key: leg.legId,
      label: nameOf(leg),
      picks: leg.features.map((feature) => ({
        key: `f:${leg.legId}:${feature.id}`,
        label: feature.title,
        proof: { featureId: feature.id },
        onLeg: leg.legId,
        ...named(leg.legId, sharedFeatures.has(feature.id)),
      })),
    }))
  const many = targets.legs.length > 1
  const items: HostProofPick[] = targets.legs.flatMap((leg) =>
    leg.needsYou.map((item) => ({
      key: `ny:${leg.legId}:${item.id}`,
      label: many ? HOST_PROOF_TEXT.itemIn(nameOf(leg), item.text) : item.text,
      proof: { needsYouItemId: item.id },
      onLeg: leg.legId,
      ...named(leg.legId, sharedItems.has(item.id)),
    })),
  )
  return items.length > 0
    ? [
        ...features,
        { key: HOST_PROOF_NEEDS_YOU_GROUP_KEY, label: HOST_PROOF_TEXT.needsYouGroup, picks: items },
      ]
    : features
}

/** The pick a key names, in any of `groups`; nothing for none. Pure. */
export function hostProofPickOf(
  groups: readonly HostProofPickGroup[],
  key: string,
): HostProofPick | undefined {
  return key ? groups.flatMap((group) => group.picks).find((pick) => pick.key === key) : undefined
}

/** Where a pick's proof goes at a group's sign-off: the route finds the leg, unless the pick names it. Pure. */
export function groupHostProofTarget(groupRunId: string, pick: HostProofPick): SignOffFileTarget {
  return { kind: 'group', groupRunId, ...(pick.legId ? { legId: pick.legId } : {}) }
}

/** Whether filing proof for a pick can also settle it: a "Needs you" item's. Pure. */
export function hostProofSettles(pick: HostProofPick | undefined): boolean {
  return Boolean(pick?.proof.needsYouItemId)
}

/** The picker without the picks `keys` names, and without a heading left empty. Pure. */
export function picksWithout(
  groups: readonly HostProofPickGroup[],
  keys: readonly string[],
): readonly HostProofPickGroup[] {
  if (keys.length === 0) return groups
  return groups
    .map((group) => ({ ...group, picks: group.picks.filter((pick) => !keys.includes(pick.key)) }))
    .filter((group) => group.picks.length > 0)
}

/** An item being settled: gone from the picker at once, said to be under way, an old refusal cleared. Pure. */
export function startGroupProofSettle(
  state: GroupProofSettleState,
  pick: HostProofPick,
): GroupProofSettleState {
  return { hidden: [...state.hidden, pick.key], line: HOST_PROOF_TEXT.settling(pick.label) }
}

/** An item's settling answered: kept out of the picker and said settled, or put back with why. Pure. */
export function endGroupProofSettle(
  state: GroupProofSettleState,
  pick: HostProofPick,
  error: string | undefined,
): GroupProofSettleState {
  if (!error) return { hidden: state.hidden, line: HOST_PROOF_TEXT.settled(pick.label) }
  return { hidden: state.hidden.filter((key) => key !== pick.key), error }
}
