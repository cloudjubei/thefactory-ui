import type { AppRunCounts } from './badgeViewTypes'

export const NO_APP_RUNS: AppRunCounts = {
  running: 0,
  waiting: 0,
  failed: 0,
  unread: 0,
  finished: 0,
  signInExpired: [],
}

/** What the App row says in the Template view, where nothing is called a run. */
export const APP_RUNS_COPY = {
  needsYou: 'needs you',
  failed: 'something went wrong',
  working: 'the app is working',
  finished: 'something new is ready',
} as const
