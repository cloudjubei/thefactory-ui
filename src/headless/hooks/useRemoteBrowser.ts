import { useEffect, useMemo, useRef, useSyncExternalStore } from 'react'
import { useOptionalApi } from '../api/ApiContext'
import type { ChatContext } from '../api/generated'
import type { AppNote } from '../utils/appNotesTypes'
import { REMOTE_BROWSER_ROUTES } from '../api/remoteBrowserApi'
import { getChatContextKey } from 'thefactory-tools/utils'
import { RemoteBrowserStore } from '../utils/remoteBrowserStore'
import type {
  RemoteBrowserAgentActivity,
  RemoteBrowserApi,
  RemoteBrowserRecordingClient,
  RemoteBrowserRecordingStopped,
  RemoteBrowserSocket,
  RemoteBrowserState,
} from '../utils/remoteBrowserTypes'

export type UseRemoteBrowserOptions = {
  /**
   * The project the person's own page opens in. A project's chat passes its own. A group or
   * Overseer chat has none of its own, so the host passes the project the person chose for the
   * page beside the chat; the host decides it, never a silent first project. Pages the chat's
   * agent opens under the chat's other projects are followed too, each through its own project;
   * `store.showPage` shows one a note is on.
   */
  projectId: string
  /** The chat the browsers are beside: a project, group or Overseer chat. */
  context: ChatContext
  /** False while the view is closed or hidden: frames stop until it shows again. */
  visible: boolean
  /** Takes each note as it is added, for the chat's composer; without it notes stay staged. */
  onAddNotes?: (notes: AppNote[]) => void
  /** Takes each recording of a page as it stops and is kept: the composer adds it as a recording row. */
  onRecorded?: (stopped: RemoteBrowserRecordingStopped) => void
  /** The app that records; `web` when left out. */
  client?: RemoteBrowserRecordingClient
  /** Defaults to the backend's routes. */
  api?: RemoteBrowserApi
  /** Defaults to the app's socket. */
  socket?: RemoteBrowserSocket
  /** Defaults to whether the app's socket is open. */
  connected?: boolean
}

export type UseRemoteBrowserResult = {
  state: RemoteBrowserState
  store: RemoteBrowserStore
  /**
   * What the chat's agent is doing on one of its pages: its latest step, kept a moment after it is
   * done; absent while it does nothing.
   */
  agentActivity?: RemoteBrowserAgentActivity
}

/**
 * The browsers beside one chat, live while the view shows: one store per chat, started on mount
 * and stopped on unmount, its frames watched only while `visible`, and what the chat's agent is
 * doing on its pages as it says it.
 */
export function useRemoteBrowser({
  projectId,
  context,
  visible,
  onAddNotes,
  onRecorded,
  client,
  api,
  socket,
  connected,
}: UseRemoteBrowserOptions): UseRemoteBrowserResult {
  const app = useOptionalApi()
  const takeRef = useRef(onAddNotes)
  takeRef.current = onAddNotes
  const recordedRef = useRef(onRecorded)
  recordedRef.current = onRecorded
  const usedSocket = socket ?? app?.ws ?? SILENT_SOCKET
  const usedApi = api ?? REMOTE_BROWSER_ROUTES
  const takesNotes = !!onAddNotes
  const chatKey = getChatContextKey(context)
  const store = useMemo(
    () =>
      new RemoteBrowserStore({
        projectId,
        context,
        api: usedApi,
        socket: usedSocket,
        onAddNotes: takesNotes ? (notes) => takeRef.current?.(notes) : undefined,
        onRecorded: (stopped) => recordedRef.current?.(stopped),
        ...(client ? { client } : {}),
      }),
    [projectId, chatKey, usedApi, usedSocket, takesNotes, client],
  )

  useEffect(() => {
    store.start()
    return () => store.stop()
  }, [store])

  useEffect(() => {
    store.setVisible(visible)
  }, [store, visible])

  const open = connected ?? (app ? app.wsState === 'open' : true)
  useEffect(() => {
    store.setConnected(open)
  }, [store, open])

  const state = useSyncExternalStore(store.subscribe, store.getState, store.getState)
  return state.agentActivity
    ? { state, store, agentActivity: state.agentActivity }
    : { state, store }
}

const SILENT_SOCKET: RemoteBrowserSocket = {
  on: () => () => {},
  onReconnect: () => () => {},
  send: () => false,
}
