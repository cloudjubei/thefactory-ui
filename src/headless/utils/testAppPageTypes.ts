import type { ChatContext } from '../api/generated'
import type { RemoteBrowserSession } from './remoteBrowserTypes'

/** `POST /api/v1/process-runs/:runId/test-session/browser`: the page, and the chat it is beside. */
export type TestAppPage = {
  session: RemoteBrowserSession
  context: ChatContext
  /** The project whose browsers hold it; absent for a group's. */
  projectId?: string
}

/**
 * Where the app of a run's test stands in Overseer's own browser: `opening` until the backend has
 * the page, `open`, `stopped` once the test is, `refused` when it did not open.
 */
export type TestAppPagePhase = 'opening' | 'open' | 'stopped' | 'refused'

export type TestAppPageState = {
  phase: TestAppPagePhase
  page?: TestAppPage
  /** The page has been seen live since it opened. */
  reached: boolean
  /** The test is still being taken down, so it cannot start again yet. */
  stopping: boolean
  /** The project of the part a person opens. */
  projectId?: string
}

/** What stands in place of the page, when something does. */
export type TestAppPageCover = { kind: 'opening' } | { kind: 'stopped'; busy: boolean }
