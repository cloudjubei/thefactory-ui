import type { ProcessRunSummary } from 'thefactory-tools/types'

import type { BadgeState } from './badgeAggregationTypes'
import type { ProjectBadgeView } from './badgeViewTypes'
import { isProcessRunCurrent } from './processRunCurrent'
import { projectShowsShellTab } from './shellNav'

type FinishedRun = Parameters<typeof isProcessRunCurrent>[0] &
  Pick<ProcessRunSummary, 'projectId' | 'endedAt'>

/**
 * A project's own runs that ended well after its App was last opened, with
 * nothing of them left to decide — news for the App tab. None while the App was
 * never opened: what ran before is not news. Pure.
 */
export function finishedRunCount(
  runs: readonly FinishedRun[],
  projectId: string,
  sinceIso: string | undefined,
): number {
  const since = sinceIso ? Date.parse(sinceIso) : NaN
  if (Number.isNaN(since)) return 0
  return runs.filter(
    (run) =>
      run.projectId === projectId &&
      !run.parentRunId &&
      run.status === 'succeeded' &&
      (run.endedAt ?? 0) > since &&
      !isProcessRunCurrent(run),
  ).length
}

/**
 * A project row's badge state in the view the project is shown in. Dev is as
 * counted. Template leaves out what only a tab it hides could clear — git
 * changes, chats — and counts runs that finished as new results of its App. Pure.
 */
export function badgeStateInView<T extends BadgeState>(
  state: T,
  { view, metadata, finishedRuns }: ProjectBadgeView,
): T {
  if (view === 'dev') return state
  const shows = (tab: 'git' | 'chat' | 'tests') => projectShowsShellTab(tab, metadata, view)
  return {
    ...state,
    ...(shows('git') ? {} : { git: { incoming: 0, uncommitted: 0 } }),
    ...(shows('tests') ? {} : { tests: { failing: 0 } }),
    ...(shows('chat') ? {} : { chat_messages: { unread: 0, waiting: 0, thinking: false } }),
    activity: { ...state.activity, unseen: state.activity.unseen + finishedRuns },
  }
}
