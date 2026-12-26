import { useEffect, useMemo, useRef, useSyncExternalStore } from 'react'
import { getChatContextKey } from 'thefactory-tools/utils'
import { useOptionalApi } from '../api/ApiContext'
import type { ChatContext } from '../api/generated'
import { testAppPageCover } from '../utils/testAppPage'
import type { TestAppPageCover } from '../utils/testAppPageTypes'
import { TEST_APP_SHOWN_EVENT } from '../utils/testSessionViewConstants'
import type { RemoteBrowserStore } from '../utils/remoteBrowserStore'
import type { RemoteBrowserState } from '../utils/remoteBrowserTypes'
import { TestAppPageStore } from './testAppPageStore'
import { TestSessionStore } from './testSessionStore'
import { useTestSessionUpdates } from './useTestSession'

export type UseTestAppPageOptions = {
  /** The run whose test's app is the page beside the chat; undefined while none is. */
  runId: string | undefined
  /** The browsers beside the chat (`useRemoteBrowser`): the page is shown there once it is open. */
  browser: { state: RemoteBrowserState; store: RemoteBrowserStore }
  /** It did not open: go back to the sign-off, which says why. */
  onRefused: () => void
}

export type UseTestAppPage = {
  /** What stands in place of the page; undefined once the page itself shows. */
  cover?: TestAppPageCover
  /** The project of the app a person opens, once known. */
  projectId?: string
  /** Start the test again; the page opens once it runs. */
  restart: () => void
}

/**
 * The app of a run's test as the page beside its chat, for a device that cannot reach where it is
 * served: opened on the backend's machine as this mounts with a run, and followed as the test
 * stops and starts again.
 */
export function useTestAppPage({
  runId,
  browser,
  onRefused,
}: UseTestAppPageOptions): UseTestAppPage {
  const sessions = useMemo(() => new TestSessionStore(runId ?? ''), [runId])
  const store = useMemo(() => new TestAppPageStore(runId ?? '', sessions), [runId, sessions])
  const state = useSyncExternalStore(store.subscribe, store.getState, store.getState)
  useTestSessionUpdates(sessions, runId)

  useEffect(() => {
    if (!runId) return
    store.start()
    return () => store.stop()
  }, [runId, store])

  const { page, phase } = state
  const { store: pages } = browser
  useEffect(() => {
    if (page) pages.showOpened(page.session, page.projectId ?? '')
  }, [page, pages])

  const live =
    !!page &&
    browser.state.status === 'live' &&
    browser.state.shownId === page.session.sessionId &&
    phase === 'open'
  useEffect(() => {
    if (live) store.noteReached()
  }, [live, store])

  const refused = useRef(onRefused)
  refused.current = onRefused
  useEffect(() => {
    if (runId && phase === 'refused') refused.current()
  }, [runId, phase])

  if (!runId) return { restart: noRestart }
  const cover = testAppPageCover(state, browser.state)
  return {
    ...(cover ? { cover } : {}),
    ...(state.projectId ? { projectId: state.projectId } : {}),
    restart: () => void store.restart(),
  }
}

const noRestart = (): void => {}

/** Have a chat show the app of a run's test as its agent opens it, named by its run. */
export function useTestAppShown(context: ChatContext, onShown: (runId: string) => void): void {
  const ws = useOptionalApi()?.ws
  const chatKey = getChatContextKey(context)
  const shown = useRef(onShown)
  shown.current = onShown
  useEffect(
    () =>
      ws?.on(TEST_APP_SHOWN_EVENT, (data: unknown) => {
        const asked = data as { runId?: string; chatKey?: string } | null
        if (asked?.runId && asked.chatKey === chatKey) shown.current(asked.runId)
      }),
    [ws, chatKey],
  )
}
