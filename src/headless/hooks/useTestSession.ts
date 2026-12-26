import { useEffect, useMemo, useRef, useSyncExternalStore } from 'react'
import { useApi, useOptionalApi } from '../api/ApiContext'
import { useAuthToken } from '../api/AuthContext'
import type { ChatContext } from '../api'
import { testAppOpensHere } from '../utils/testAppPage'
import { testSessionDisplay } from '../utils/testSessionView'
import { TEST_SESSION_EVENT } from '../utils/testSessionViewConstants'
import type { LaunchAgentPickMetadata } from '../utils/launchAgentPickTypes'
import type { TestSessionDisplay } from '../utils/testSessionViewTypes'
import { testAppRefusals } from './testAppRefusals'
import { TestSessionStore } from './testSessionStore'

const RUN_UPDATE_EVENT = 'process:run-update'

export type UseTestSession = {
  /** The block to show; undefined until read, and for a run the backend does not know. */
  display: TestSessionDisplay | undefined
  /** Start the session and its helper on the agent picked, shown at once; resolves to whether the backend took it. */
  start: (agent?: LaunchAgentPickMetadata) => Promise<boolean>
  /** Stop the session, shown at once; resolves to whether the backend took it. */
  stop: () => Promise<boolean>
  /** Whether the app opens in this device's own browser: only on the backend's own machine. */
  opensHere: boolean
  /** The chat to open the app beside, on any other device; undefined, with why on the block, when it does not open, and once the block is gone. */
  openApp: () => Promise<ChatContext | undefined>
}

/** Keep a session's store current: read as it mounts, pushed as it changes, read again as its run moves on. */
export function useTestSessionUpdates(store: TestSessionStore, runId: string | undefined): void {
  const token = useAuthToken()
  const ws = useOptionalApi()?.ws

  useEffect(() => {
    if (token && runId) void store.refresh()
  }, [token, runId, store])

  useEffect(() => {
    if (!token || !runId || !ws) return
    const offSession = ws.on(TEST_SESSION_EVENT, store.onUpdate)
    const offRun = ws.on(RUN_UPDATE_EVENT, (data: unknown) => {
      if ((data as { runId?: string } | null)?.runId === runId) void store.refresh()
    })
    const offReconnect = ws.onReconnect(() => void store.refresh())
    return () => {
      offSession()
      offRun()
      offReconnect()
    }
  }, [ws, token, runId, store])
}

/**
 * A run's "Test with me" session at its sign-off, kept current as the session changes and the
 * run moves on. A leg of a group run shares its group's session.
 */
export function useTestSession(runId: string | undefined): UseTestSession {
  const { apiBaseUrl } = useApi()
  const store = useMemo(() => new TestSessionStore(runId ?? ''), [runId])
  const state = useSyncExternalStore(store.subscribe, store.getState, store.getState)
  const refusal = () => testAppRefusals.of(runId ?? '')
  const refused = useSyncExternalStore(testAppRefusals.subscribe, refusal, refusal)
  useTestSessionUpdates(store, runId)
  const shown = useRef<TestSessionStore | null>(null)
  useEffect(() => {
    shown.current = store
    return () => {
      shown.current = null
    }
  }, [store])

  return useMemo(() => {
    const error = state.error ?? refused
    return {
      display: testSessionDisplay(error ? { ...state, error } : state),
      start: store.start,
      stop: store.stop,
      opensHere: testAppOpensHere(apiBaseUrl),
      openApp: async () => {
        const context = await store.openApp()
        return shown.current === store ? context : undefined
      },
    }
  }, [state, refused, store, apiBaseUrl])
}
