import type { BranchCleanUpInput, BranchCleanUpRemoval } from 'thefactory-tools/types'
import { BRANCH_CLEAN_UP_COPY as COPY } from './branchCleanUpConstants'
import type {
  BranchCleanUpDoneView,
  BranchCleanUpListView,
  BranchCleanUpRow,
  BranchCleanUpState,
  BranchCleanUpView,
} from './branchCleanUpTypes'

function mergedDay(iso: string | undefined, now: number): string | undefined {
  const at = iso ? new Date(iso) : undefined
  if (!at || Number.isNaN(at.getTime())) return undefined
  return at.toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    ...(at.getFullYear() !== new Date(now).getFullYear() ? { year: 'numeric' } : {}),
  })
}

function place({ local, remote }: BranchCleanUpRemoval): string {
  if (!remote) return COPY.hereOnly
  return local ? COPY.hereAndRemote : COPY.remoteOnly
}

function removalRow(removal: BranchCleanUpRemoval, now: number): BranchCleanUpRow {
  const day = mergedDay(removal.mergedAt, now)
  return {
    branch: removal.branch,
    detail: [place(removal), ...(day ? [COPY.merged(day)] : [])].join(' · '),
  }
}

const keptRows = (kept: { branch: string; reason: string }[]): BranchCleanUpRow[] =>
  kept.map(({ branch, reason }) => ({ branch, detail: reason }))

function doneView({
  asked,
  result,
}: NonNullable<BranchCleanUpState['confirmed']>): BranchCleanUpDoneView {
  const deleted = result ? result.removed.length : asked
  const text = deleted > 0 ? COPY.done(deleted) : asked > 0 ? COPY.noneDeleted : COPY.started
  return { kind: 'done', text, kept: keptRows(result?.kept ?? []) }
}

const listView = (over: Partial<BranchCleanUpListView>): BranchCleanUpListView => ({
  kind: 'list',
  remove: [],
  keep: [],
  canRetry: false,
  ...over,
})

/** Whether the branches drawn are the ones listed, each at the same commit. */
export const isBranchCleanUpDrawn = (
  drawn: BranchCleanUpInput['branches'],
  listed: BranchCleanUpInput['branches'],
): boolean =>
  drawn.length === listed.length &&
  drawn.every(({ branch, tip }) =>
    listed.some((held) => held.branch === branch && held.tip === tip),
  )

/** The label of the fold over the branches that stay. */
export const branchCleanUpKeptLabel = (count: number, open: boolean): string =>
  open ? COPY.hideKept(count) : COPY.showKept(count)

/**
 * What the clean-up card shows, or nothing: the setting is off, the first list
 * was confirmed before and nothing stops the clean-up, or a list nobody waits for is still being read.
 */
export function branchCleanUpView(
  state: BranchCleanUpState,
  now: number,
): BranchCleanUpView | undefined {
  const { active, waiting, list, paused, readError, error, confirmed } = state
  if (!active) return undefined
  if (confirmed) return doneView(confirmed)
  if (paused && !list) {
    return { kind: 'paused', problem: readError ?? paused, retrying: !readError }
  }
  const failed = error ? { problem: error } : {}
  if (readError) return listView({ problem: error ?? readError, canRetry: true })
  if (!list) return waiting ? listView({ note: COPY.loading, ...failed }) : undefined
  if (!list.enabled) return undefined
  if (list.confirmed) {
    return list.problem ? { kind: 'paused', problem: list.problem, retrying: false } : undefined
  }
  const keep = keptRows(list.keep)
  if (list.problem) return listView({ problem: error ?? list.problem, keep, canRetry: true })
  const count = list.remove.length
  return listView({
    ...failed,
    ...(count === 0 ? { note: COPY.nothing } : {}),
    remove: list.remove.map((removal) => removalRow(removal, now)),
    keep,
    confirm: {
      label: count === 0 ? COPY.start : COPY.confirm(count),
      branches: list.remove.map(({ branch, tip }) => ({ branch, tip })),
    },
  })
}
