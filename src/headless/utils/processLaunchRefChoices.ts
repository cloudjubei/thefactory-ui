import type { GitLogCommit, GitUnifiedBranch } from '../api/generated/types.gen'
import {
  PROCESS_LAUNCH_REF_COMMITS,
  PROCESS_LAUNCH_REF_COPY,
  PROCESS_LAUNCH_REF_SHORT_SHA,
} from './processLaunchRefChoicesConstants'
import type {
  ProcessLaunchRefBranch,
  ProcessLaunchRefChoice,
  ProcessLaunchRefCommit,
  ProcessLaunchRefRow,
  ProcessLaunchRefSource,
} from './processLaunchRefChoicesTypes'
import { ticketFeedbackTime } from './ticketFeedback'

function branchRank(branch: GitUnifiedBranch): number {
  if (branch.current) return 0
  if (branch.isDefault) return 1
  return branch.isLocal ? 2 : 3
}

function branchesOf(branches: readonly GitUnifiedBranch[]): ProcessLaunchRefBranch[] {
  const byName = new Map<string, GitUnifiedBranch>()
  for (const branch of branches) {
    const name = branch.name.trim()
    if (!name) continue
    const held = byName.get(name)
    byName.set(
      name,
      held
        ? {
            ...held,
            isLocal: held.isLocal || branch.isLocal,
            isRemote: held.isRemote || branch.isRemote,
            ...(held.current || branch.current ? { current: true } : {}),
            ...(held.isDefault || branch.isDefault ? { isDefault: true } : {}),
          }
        : { ...branch, name },
    )
  }
  return [...byName.values()]
    .sort((a, b) => branchRank(a) - branchRank(b) || a.name.localeCompare(b.name))
    .map((branch) => {
      const tag = branch.current
        ? PROCESS_LAUNCH_REF_COPY.current
        : branch.isLocal
          ? undefined
          : PROCESS_LAUNCH_REF_COPY.remote
      return {
        kind: 'branch',
        key: `branch:${branch.name}`,
        value: branch.name,
        name: branch.name,
        ...(tag ? { tag } : {}),
      }
    })
}

function commitsOf(commits: readonly GitLogCommit[], now: number): ProcessLaunchRefCommit[] {
  const seen = new Set<string>()
  return commits
    .filter((commit) => {
      if (!commit.hash || seen.has(commit.hash)) return false
      seen.add(commit.hash)
      return true
    })
    .slice(0, PROCESS_LAUNCH_REF_COMMITS)
    .map((commit) => ({
      kind: 'commit',
      key: `commit:${commit.hash}`,
      value: commit.hash,
      sha: commit.hash.slice(0, PROCESS_LAUNCH_REF_SHORT_SHA),
      subject: commit.subject,
      when: ticketFeedbackTime(new Date(commit.authorDate).toISOString(), now),
    }))
}

/**
 * What a ref field offers from a repo's git: its branches first, local and
 * remote as one, the checked out one then the default then the local ones
 * then those only the remote has, each by name; then its recent commits,
 * newest first as git lists them, each once. Pure.
 */
export function processLaunchRefChoices(
  source: ProcessLaunchRefSource,
  now: number,
): ProcessLaunchRefChoice[] {
  return [...branchesOf(source.branches), ...commitsOf(source.commits, now)]
}

/**
 * The choices that match what is typed, in their order: any word of it found
 * in a branch's name, a commit's sha or its subject, case aside. Nothing
 * typed matches all. Pure.
 */
export function filterProcessLaunchRefChoices(
  choices: readonly ProcessLaunchRefChoice[],
  typed: string,
): ProcessLaunchRefChoice[] {
  const words = typed.trim().toLowerCase().split(/\s+/).filter(Boolean)
  if (words.length === 0) return [...choices]
  return choices.filter((choice) => {
    const text = (
      choice.kind === 'branch' ? choice.name : `${choice.value} ${choice.subject}`
    ).toLowerCase()
    return words.every((word) => text.includes(word))
  })
}

/** The choices as rows under their headings, each choice by where it sits among the choices. Pure. */
export function processLaunchRefRows(
  choices: readonly ProcessLaunchRefChoice[],
): ProcessLaunchRefRow[] {
  return choices.flatMap((choice, at): ProcessLaunchRefRow[] => {
    const row: ProcessLaunchRefRow = { kind: 'choice', key: choice.key, choice, at }
    if (choices[at - 1]?.kind === choice.kind) return [row]
    const text =
      choice.kind === 'branch' ? PROCESS_LAUNCH_REF_COPY.branches : PROCESS_LAUNCH_REF_COPY.commits
    return [{ kind: 'heading', key: `heading:${choice.kind}`, text }, row]
  })
}

/** Whether a choice is the ref a field holds: a branch by its name, a commit by its sha. Pure. */
export function isProcessLaunchRefPicked(choice: ProcessLaunchRefChoice, ref: string): boolean {
  const held = ref.trim()
  if (!held) return false
  if (choice.kind === 'branch') return choice.value === held
  return held.length >= PROCESS_LAUNCH_REF_SHORT_SHA && choice.value.startsWith(held)
}

/** The row the keyboard moves to from `at`, by `step`, round the ends; none when there are none. Pure. */
export function processLaunchRefStep(
  count: number,
  at: number | undefined,
  step: 1 | -1,
): number | undefined {
  if (count === 0) return undefined
  if (at === undefined) return step === 1 ? 0 : count - 1
  return (at + step + count) % count
}

/** What is typed, to use as it is when no choice is exactly it; none when nothing is typed. Pure. */
export function processLaunchRefTyped(
  choices: readonly ProcessLaunchRefChoice[],
  typed: string,
): string | undefined {
  const ref = typed.trim()
  if (!ref || choices.some((choice) => choice.value === ref)) return undefined
  return ref
}
