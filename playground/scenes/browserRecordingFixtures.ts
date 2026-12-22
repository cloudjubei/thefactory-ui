import { useEffect, useMemo, useRef, useState } from 'react'
import {
  REMOTE_BROWSER_EVENT,
  useAppPageCapture,
  useRemoteBrowser,
  type AppPageCapture,
  type RemoteBrowserApi,
  type RemoteBrowserRecordingStopped,
  type RemoteBrowserSocket,
  type RemoteBrowserState,
  type RemoteBrowserStore,
} from 'thefactory-ui/headless'
import type { ChatRecordingRef } from 'thefactory-tools/types'
import { getChatContextKey } from 'thefactory-tools/utils'
import {
  BROWSER_CONTEXT,
  BROWSER_PROJECT,
  BROWSER_VIEWPORT,
  FakeRemoteBrowser,
  PERSON_BROWSER,
  PRICING_URL,
} from './remoteBrowserFixtures'
import { sceneCaptureHost } from './pointingFixtures'
import { FAKE_BROWSER_RECORDING_MAX_SEC } from '../../src/fakeBackend/fixtures/remoteBrowserRecordingConstants'

/** A state of recording the in-app browser, or of asking before a local address opens. */
export type RecordingStep = 'idle' | 'recording' | 'warning' | 'capped' | 'stopped' | 'local'

export const LOCAL_HOST = '192.168.1.20:8080'
export const LOCAL_URL = `http://${LOCAL_HOST}/`
const ELAPSED_SEC: Partial<Record<RecordingStep, number>> = { recording: 134, warning: 552 }

const CLIP = '.factory/attachments/chat/browser-recording.webm'

export const BROWSER_RECORDING_STOPPED: RemoteBrowserRecordingStopped = {
  sessionId: PERSON_BROWSER.sessionId,
  file: CLIP,
  recording: `${CLIP}.recording`,
  ref: {
    clip: CLIP,
    bundle: `${CLIP}.recording`,
    streams: ['video', 'pages'],
    ticked: ['video', 'pages'],
    source: {
      kind: 'browser',
      sessionId: PERSON_BROWSER.sessionId,
      url: PRICING_URL,
      title: 'Acme pricing',
    },
    durationSec: 134,
  },
  durationSec: 134,
  pages: [{ timeSec: 0, url: PRICING_URL, title: 'Acme pricing' }],
}

/** The fake browser with recording and local addresses: a socket the scene can speak on, and the three routes. */
function useRecordingBrowser(device: 'desktop' | 'phone') {
  const fake = useMemo(
    () => new FakeRemoteBrowser({ sessions: [PERSON_BROWSER], viewport: BROWSER_VIEWPORT[device] }),
    [device],
  )
  return useMemo(() => {
    const handlers = new Map<string, Set<(data: unknown) => void>>()
    const socket: RemoteBrowserSocket = {
      ...fake.socket,
      on: <T>(event: string, handler: (data: T) => void) => {
        const set = handlers.get(event) ?? new Set()
        set.add(handler as (data: unknown) => void)
        handlers.set(event, set)
        const off = fake.socket.on(event, handler)
        return () => {
          set.delete(handler as (data: unknown) => void)
          off()
        }
      },
    }
    const api: RemoteBrowserApi = {
      ...fake.api,
      open: async (projectId, context, body) => {
        if (body.url.includes(LOCAL_HOST))
          throw Object.assign(new Error('local'), {
            isAxiosError: true,
            response: {
              status: 400,
              data: { error: 'local', code: 'localAddress', host: LOCAL_HOST },
            },
          })
        return fake.api.open(projectId, context, body)
      },
      allowHost: async (_projectId, _context, { host }) => [host],
      startRecording: async (_projectId, _context, sessionId) => ({
        sessionId,
        startedAt: new Date().toISOString(),
        maxSec: FAKE_BROWSER_RECORDING_MAX_SEC,
      }),
      stopRecording: async () => BROWSER_RECORDING_STOPPED,
    }
    const emit = (event: string, data: unknown) =>
      handlers.get(event)?.forEach((handler) => handler(data))
    return { socket, api, emit }
  }, [fake])
}

/**
 * The in-app browser at one step of recording or asking, on fake data: the page live, then what
 * the backend says played on its socket (a recording running, at its cap) or a local address
 * typed. A stopped recording goes to `recordings`, as it goes to the composer.
 */
export function useBrowserRecordingScene(
  step: RecordingStep,
  device: 'desktop' | 'phone',
): { state: RemoteBrowserState; store: RemoteBrowserStore; recordings: ChatRecordingRef[] } {
  const { socket, api, emit } = useRecordingBrowser(device)
  const [recordings, setRecordings] = useState<ChatRecordingRef[]>([])
  const { state, store } = useRemoteBrowser({
    projectId: BROWSER_PROJECT,
    context: BROWSER_CONTEXT,
    visible: true,
    api,
    socket,
    connected: true,
    onRecorded: (stopped) => setRecordings((now) => [...now, stopped.ref]),
  })
  const played = useRef(false)
  useEffect(() => {
    if (played.current || state.status !== 'live' || !state.shownId) return
    played.current = true
    const base = {
      scope: BROWSER_PROJECT,
      projectId: BROWSER_PROJECT,
      chatKey: getChatContextKey(BROWSER_CONTEXT),
      sessionId: state.shownId,
    }
    const elapsed = ELAPSED_SEC[step]
    if (elapsed !== undefined)
      emit(REMOTE_BROWSER_EVENT.recording, {
        ...base,
        state: 'recording',
        startedAt: new Date(Date.now() - elapsed * 1000).toISOString(),
        maxSec: FAKE_BROWSER_RECORDING_MAX_SEC,
      })
    if (step === 'capped')
      emit(REMOTE_BROWSER_EVENT.recording, {
        ...base,
        state: 'stopped',
        stopped: {
          ...BROWSER_RECORDING_STOPPED,
          ref: { ...BROWSER_RECORDING_STOPPED.ref, durationSec: FAKE_BROWSER_RECORDING_MAX_SEC },
          durationSec: FAKE_BROWSER_RECORDING_MAX_SEC,
        },
      })
    if (step === 'stopped') void store.startRecording().then(() => store.stopRecording())
    if (step === 'local') void store.open(LOCAL_URL)
  }, [state.status, state.shownId, step, emit, store])
  return { state, store, recordings }
}

const notInThisScene = (): never => {
  throw new Error('Capture is offered here, not taken.')
}

/** Capture offered beside Mark, as the clients offer it on a website: shown, never taken here. */
export function useRecordingSceneCapture(state: RemoteBrowserState): AppPageCapture | undefined {
  const host = useMemo(() => sceneCaptureHost('offered', notInThisScene, notInThisScene), [])
  return useAppPageCapture({
    host,
    context: BROWSER_CONTEXT,
    projectId: BROWSER_PROJECT,
    source: { kind: 'website', url: state.address, title: state.title },
    notes: [],
    onChangeNotes: () => {},
    onEnd: () => {},
  }).capture
}
