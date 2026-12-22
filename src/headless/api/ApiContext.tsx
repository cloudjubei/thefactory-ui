import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import type { ProcessDecisionClient } from 'thefactory-tools/types'
import { useAuth } from './AuthContext'
import { askStartupStatus, createBackendStartupProbe } from './backendStartup'
import type { BackendStartup, BackendStartupStatus } from './backendStartupTypes'
import { client as sdkClient } from './generated/client.gen'
import { configureBackendClient } from './bootstrap'
import { WsClient, type WsConnectionState } from './WsClient'
import { sendChatAttachment } from './chatAttachmentUpload'
import type { SendFileFromUri, UploadChatFile } from './chatAttachmentUploadTypes'

/**
 * Configuration accepted by `configureBackendClient` — exported for callers
 * that want to wire the SDK manually (e.g. a non-React boot path). Inside
 * this package, `ApiProvider` handles the wiring on render.
 */
export interface ConfigureBackendClientOptions {
  baseUrl: string
  getToken: () => string | null
  onUnauthorized: () => void
  onAuthorized: () => void
  /** A call was refused because the backend is still starting; reports its progress. */
  onStarting: (startup: BackendStartup) => void
  /** The app this is, named on every request so the backend's request log can tell the apps apart. */
  client: ProcessDecisionClient
}

export interface ApiContextValue {
  ws: WsClient
  wsState: WsConnectionState
  /**
   * The configured HTTP base URL (mirror of the `apiBaseUrl` prop on
   * `ApiProvider`). `null` when the SDK hasn't been configured yet.
   * Exposed so consumers can construct URLs the SDK doesn't directly
   * generate — e.g. the App-view iframe `src` that has to be absolute on
   * desktop + mobile because they're cross-origin to the backend.
   */
  apiBaseUrl: string | null
  /** The app this is — what a decision taken in it says it was taken on. */
  client: ProcessDecisionClient
  /**
   * False until the backend says it is ready (`GET /health/startup`, asked every second while a
   * token is set): its initial search-index pass (it refuses every call until then) and its
   * knowledge maps' startup pass have both settled. Apps hold their data layer behind a loading
   * screen meanwhile. Turns false again if a call is refused as "starting" (the backend restarted).
   */
  backendReady: boolean
  /** The backend's startup progress while it is not ready yet, when known. */
  backendStartup: BackendStartup | null
  /** Send a file into a chat's attachment store as a raw stream, with progress. */
  uploadChatFile: UploadChatFile
  /** Native only: sends a file from its `uri` to any route that takes a raw body. */
  sendFileFromUri: SendFileFromUri | undefined
}

const ApiContext = createContext<ApiContextValue | null>(null)

export interface ApiProviderProps {
  /**
   * HTTP base URL for the generated SDK. `null` skips SDK configuration —
   * use this when the backend URL is user-configured and hasn't been
   * supplied yet (e.g. desktop's pre-login state).
   */
  apiBaseUrl: string | null
  /** WebSocket base URL. `null` keeps the socket idle. */
  wsBaseUrl: string | null
  /** The app this is: `web`, `desktop` or `mobile`. */
  client: ProcessDecisionClient
  /** Native only: sends a file from its `uri`, which headless has no way to read. */
  sendFileFromUri?: SendFileFromUri
  children: ReactNode
}

const NOT_YET_READY: BackendStartupStatus = { ready: false, startup: null }

/**
 * Providers nested on the one shared SDK client. The innermost one that is
 * still mounted is the one applied.
 *
 * A scene renders its provider before the scene it replaces runs its cleanup,
 * so the one leaving is no longer innermost. Dropping it immediately would
 * also drop a parent whose cleanup StrictMode runs while a child still holds
 * the client — that parent mounts again in the same pass and must keep its
 * place. Mark it instead, and remove it on the next turn unless that pass
 * mounted it again.
 */
type BackendClientEntry = {
  id: string
  options: ConfigureBackendClientOptions
  pendingRemoval: boolean
}

const backendClients: BackendClientEntry[] = []
let releaseBackendClient: (() => void) | null = null
let appliedBackendClientId: string | null = null
let flushPendingBackendClientsScheduled = false

function applyBackendClient(id: string, options: ConfigureBackendClientOptions): void {
  appliedBackendClientId = id
  releaseBackendClient = configureBackendClient(options)
}

function releaseAppliedBackendClient(): void {
  appliedBackendClientId = null
  releaseBackendClient?.()
  releaseBackendClient = null
}

/** The innermost provider that is still mounted, if any. */
function liveBackendClient(): BackendClientEntry | undefined {
  for (let index = backendClients.length - 1; index >= 0; index--) {
    const entry = backendClients[index]
    if (entry && !entry.pendingRemoval) return entry
  }
  return undefined
}

function activateBackendClient(id: string, options: ConfigureBackendClientOptions): void {
  const index = backendClients.findIndex((entry) => entry.id === id)
  if (index >= 0) backendClients[index] = { id, options, pendingRemoval: false }
  else backendClients.push({ id, options, pendingRemoval: false })
  if (backendClients[backendClients.length - 1]?.id === id) applyBackendClient(id, options)
}

function deactivateBackendClient(id: string): void {
  const index = backendClients.findIndex((entry) => entry.id === id)
  if (index < 0) return
  if (index !== backendClients.length - 1) {
    const entry = backendClients[index]
    if (entry) entry.pendingRemoval = true
    scheduleFlushPendingBackendClients()
    return
  }
  backendClients.pop()
  const live = liveBackendClient()
  if (live) applyBackendClient(live.id, live.options)
  else releaseAppliedBackendClient()
  if (backendClients.some((entry) => entry.pendingRemoval)) scheduleFlushPendingBackendClients()
}

function backendClientIsActive(id: string): boolean {
  return backendClients.some((entry) => entry.id === id && !entry.pendingRemoval)
}

function flushPendingBackendClients(): void {
  for (let index = backendClients.length - 1; index >= 0; index--) {
    if (backendClients[index]?.pendingRemoval) backendClients.splice(index, 1)
  }
  const top = backendClients[backendClients.length - 1]
  if ((top?.id ?? null) === appliedBackendClientId) return
  if (top) applyBackendClient(top.id, top.options)
  else releaseAppliedBackendClient()
}

function scheduleFlushPendingBackendClients(): void {
  if (flushPendingBackendClientsScheduled) return
  flushPendingBackendClientsScheduled = true
  queueMicrotask(() => {
    flushPendingBackendClientsScheduled = false
    flushPendingBackendClients()
  })
}

export function ApiProvider({
  apiBaseUrl,
  wsBaseUrl,
  client,
  sendFileFromUri,
  children,
}: ApiProviderProps) {
  const { token, markUnauthorized, clearUnauthorized } = useAuth()
  const [wsState, setWsState] = useState<WsConnectionState>('idle')
  const [startupStatus, setStartupStatus] = useState<BackendStartupStatus>(NOT_YET_READY)
  const startupStatusRef = useRef(startupStatus)
  startupStatusRef.current = startupStatus

  const authRef = useRef({ token, markUnauthorized, clearUnauthorized })
  authRef.current = { token, markUnauthorized, clearUnauthorized }

  // SDK is configured inline (not in a useEffect) so child providers mounted
  // in the same render cycle observe a configured SDK before their effects
  // fire HTTP calls. Effects run child-first, so a useEffect here would lose
  // the race the first time `apiBaseUrl` transitions from null → real.
  // `configureBackendClient` is idempotent (ejects prior interceptors before
  // installing new), so calling it on every change is safe. A nested provider
  // configures the same client; unmounting it puts the outer one back.
  const ownerId = useId()
  const configuredBaseUrlRef = useRef<string | null>(null)
  const optionsRef = useRef<ConfigureBackendClientOptions | null>(null)
  const backendOptions: ConfigureBackendClientOptions | null = apiBaseUrl
    ? {
        baseUrl: apiBaseUrl,
        getToken: () => authRef.current.token,
        onUnauthorized: () => authRef.current.markUnauthorized(),
        onAuthorized: () => authRef.current.clearUnauthorized(),
        onStarting: (startup) => setStartupStatus({ ready: false, startup }),
        client,
      }
    : null
  optionsRef.current = backendOptions
  if (backendOptions && apiBaseUrl !== configuredBaseUrlRef.current) {
    activateBackendClient(ownerId, backendOptions)
    configuredBaseUrlRef.current = apiBaseUrl
  }

  useLayoutEffect(() => {
    const options = optionsRef.current
    if (options && !backendClientIsActive(ownerId)) {
      activateBackendClient(ownerId, options)
      configuredBaseUrlRef.current = options.baseUrl
    }
    return () => deactivateBackendClient(ownerId)
  }, [ownerId])

  const ws = useMemo(
    () =>
      new WsClient({
        baseUrl: wsBaseUrl ?? '',
        getToken: () => authRef.current.token,
        onStateChange: setWsState,
      }),
    [wsBaseUrl],
  )

  useEffect(() => {
    if (!wsBaseUrl || !token) {
      ws.disconnect()
      return
    }
    ws.connect()
    return () => ws.disconnect()
  }, [token, ws, wsBaseUrl])

  useEffect(() => {
    setStartupStatus(NOT_YET_READY)
  }, [apiBaseUrl])

  useEffect(() => {
    if (!apiBaseUrl || !token || startupStatus.ready) return
    const probe = createBackendStartupProbe({
      knownStarting: startupStatusRef.current.startup !== null,
      fetchStatus: () =>
        askStartupStatus(() => sdkClient.get({ url: '/health/startup', throwOnError: true })),
      onChange: setStartupStatus,
    })
    probe.start()
    return () => probe.stop()
  }, [apiBaseUrl, token, startupStatus.ready])

  const uploadChatFile = useCallback<UploadChatFile>(
    (context, file, options) =>
      sendChatAttachment({
        context,
        file,
        ...(options ? { options } : {}),
        apiBaseUrl,
        token: authRef.current.token,
        sendFileFromUri,
      }),
    [apiBaseUrl, sendFileFromUri],
  )

  const value = useMemo<ApiContextValue>(
    () => ({
      ws,
      wsState,
      apiBaseUrl,
      client,
      backendReady: startupStatus.ready,
      backendStartup: startupStatus.startup,
      uploadChatFile,
      sendFileFromUri,
    }),
    [ws, wsState, apiBaseUrl, client, startupStatus, uploadChatFile, sendFileFromUri],
  )
  return <ApiContext.Provider value={value}>{children}</ApiContext.Provider>
}

/** The API when an `ApiProvider` is above — `null` where none is (a showcase, a static render). */
export function useOptionalApi(): ApiContextValue | null {
  return useContext(ApiContext)
}

export function useApi(): ApiContextValue {
  const ctx = useContext(ApiContext)
  if (!ctx) throw new Error('useApi must be used within ApiProvider')
  return ctx
}
