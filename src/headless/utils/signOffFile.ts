import { SIGN_OFF_FILE_TEXT } from './signOffFileConstants'
import type { SignOffFilePlace, SignOffFileTarget } from './signOffFileTypes'

/** Where a file goes for a target, its name escaped, under `/api/v1`. Pure. */
export function signOffFileUrl(target: SignOffFileTarget, name: string): string {
  const named = `name=${encodeURIComponent(name)}`
  return target.kind === 'run'
    ? `/api/v1/process-runs/${encodeURIComponent(target.runId)}/sign-off/files?${named}`
    : `/api/v1/process-group-runs/${encodeURIComponent(target.groupRunId)}/sign-off/files?${named}&legId=${encodeURIComponent(target.legId)}`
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
  }))
}
