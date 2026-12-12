import { SIGN_OFF_FILE_TEXT } from './signOffFileConstants'
import type { SignOffFilePlace, SignOffFileProof, SignOffFileTarget } from './signOffFileTypes'

/** What a file proves as its upload's query: each given field, the test run flat. */
function proofQuery(proof: SignOffFileProof): string {
  const fields: [string, string | undefined][] = [
    ['featureId', proof.featureId],
    ['needsYouItemId', proof.needsYouItemId],
    ['label', proof.label],
    ['testCommand', proof.testRun?.command],
    ['testCommit', proof.testRun?.commit],
    ['testResult', proof.testRun?.result],
  ]
  return fields
    .filter((field): field is [string, string] => field[1] !== undefined)
    .map(([key, value]) => `&${key}=${encodeURIComponent(value)}`)
    .join('')
}

/** Where a file goes for a target, its name and what it proves escaped, under `/api/v1`. Pure. */
export function signOffFileUrl(
  target: SignOffFileTarget,
  name: string,
  proof: SignOffFileProof = {},
): string {
  const named = `name=${encodeURIComponent(name)}`
  const base =
    target.kind === 'run'
      ? `/api/v1/process-runs/${encodeURIComponent(target.runId)}/sign-off/files?${named}`
      : `/api/v1/process-group-runs/${encodeURIComponent(target.groupRunId)}/sign-off/files?${named}${target.legId ? `&legId=${encodeURIComponent(target.legId)}` : ''}`
  return `${base}${proofQuery(proof)}`
}

/**
 * Where a group's sign-off offers to add a file: each repo with a run, its
 * button naming the repo — or one plain button when there is one repo. Pure.
 */
export function groupSignOffFilePlaces(
  groupRunId: string,
  repos: readonly { legId: string; name: string; runId?: string }[],
): SignOffFilePlace[] {
  const withRun = repos.filter((repo) => repo.runId)
  return withRun.map((repo) => ({
    key: repo.legId,
    label: withRun.length === 1 ? SIGN_OFF_FILE_TEXT.add : SIGN_OFF_FILE_TEXT.addTo(repo.name),
    target: { kind: 'group', groupRunId, legId: repo.legId },
    ...(withRun.length === 1 ? {} : { repo: repo.name }),
  }))
}
