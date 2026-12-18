import { getChatContextKey } from 'thefactory-tools/utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ChatContext } from '../api/generated'
import {
  REMOTE_BROWSER_EVENT,
  REMOTE_BROWSER_RECORDING_IDLE,
  REMOTE_BROWSER_TEXT,
} from './remoteBrowserConstants'
import { RemoteBrowserStore } from './remoteBrowserStore'
import type {
  RemoteBrowserApi,
  RemoteBrowserRecordingStopped,
  RemoteBrowserSession,
  RemoteBrowserSocket,
} from './remoteBrowserTypes'

const CONTEXT = { type: 'GROUP', groupId: 'g1' } as ChatContext
const CHAT_KEY = getChatContextKey(CONTEXT)
const NOW = Date.parse('2026-12-12T14:02:00.000Z')

const PAGE: RemoteBrowserSession = {
  sessionId: 'mine',
  scope: 'p1',
  url: 'https://acme.com/pricing',
  title: 'Acme pricing',
  holder: { kind: 'person' },
  createdAt: 1,
}

const STOPPED: RemoteBrowserRecordingStopped = {
  sessionId: 'mine',
  file: '.factory/attachments/chat/browser-recording.webm',
  recording: '.factory/attachments/chat/browser-recording.webm.recording',
  ref: {
    clip: '.factory/attachments/chat/browser-recording.webm',
    bundle: '.factory/attachments/chat/browser-recording.webm.recording',
    streams: ['pages'],
    ticked: ['pages'],
  },
  durationSec: 134,
  pages: [{ timeSec: 0, url: 'https://acme.com/pricing', title: 'Acme pricing' }],
}

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (error: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

function fakeSocket() {
  const handlers = new Map<string, Set<(data: unknown) => void>>()
  const socket: RemoteBrowserSocket = {
    on: <T>(event: string, handler: (data: T) => void) => {
      const set = handlers.get(event) ?? new Set()
      set.add(handler as (data: unknown) => void)
      handlers.set(event, set)
      return () => set.delete(handler as (data: unknown) => void)
    },
    onReconnect: () => () => {},
    send: () => true,
  }
  return {
    socket,
    emit: (event: string, data: unknown) => handlers.get(event)?.forEach((h) => h(data)),
  }
}

type FakeApi = RemoteBrowserApi & { [K in keyof RemoteBrowserApi]: ReturnType<typeof vi.fn> }

function fakeApi(): FakeApi {
  return {
    list: vi.fn(async () => [PAGE]),
    open: vi.fn(async (_p, _c, body: { url: string }) => ({ ...PAGE, url: body.url })),
    close: vi.fn(async () => undefined),
    input: vi.fn(),
    resize: vi.fn(async () => ({ sessionId: 'mine', ok: true, url: PAGE.url, title: PAGE.title })),
    pick: vi.fn(),
    mark: vi.fn(),
    allowHost: vi.fn(async (_p, _c, body: { host: string }) => [body.host]),
    startRecording: vi.fn(async () => ({
      sessionId: 'mine',
      startedAt: '2026-12-12T14:02:00.500Z',
      maxSec: 600,
    })),
    stopRecording: vi.fn(async () => STOPPED),
  } as FakeApi
}

async function shownStore(api = fakeApi(), onRecorded = vi.fn()) {
  const { socket, emit } = fakeSocket()
  const store = new RemoteBrowserStore({
    projectId: 'p1',
    context: CONTEXT,
    api,
    socket,
    client: 'desktop',
    onRecorded,
  })
  store.start()
  await vi.waitFor(() => expect(store.getState().shownId).toBe('mine'))
  return { store, api, emit, onRecorded }
}

const localRefusal = (host: string) => ({
  isAxiosError: true,
  response: { status: 400, data: { error: `${host} is local`, code: 'localAddress', host } },
})

afterEach(() => {
  vi.useRealTimers()
})

describe('RemoteBrowserStore recording', () => {
  it('starts recording the page shown at once, then takes the backend’s cap', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: NOW })
    const { store, api } = await shownStore()
    vi.setSystemTime(NOW)
    const started = deferred<{ sessionId: string; startedAt: string; maxSec: number }>()
    api.startRecording.mockReturnValueOnce(started.promise)
    const going = store.startRecording()
    expect(store.getState().recording).toEqual({
      phase: 'recording',
      sessionId: 'mine',
      startedAtMs: NOW,
      maxSec: 600,
      capped: false,
    })
    expect(api.startRecording).toHaveBeenCalledWith('p1', CONTEXT, 'mine', { client: 'desktop' })
    started.resolve({ sessionId: 'mine', startedAt: '2026-12-12T14:02:00.500Z', maxSec: 300 })
    await going
    expect(store.getState().recording.maxSec).toBe(300)
    expect(store.getState().recording.startedAtMs).toBe(NOW)
  })

  it('goes back to Record, saying why, when the backend refuses to start', async () => {
    const { store, api } = await shownStore()
    api.startRecording.mockRejectedValueOnce({
      isAxiosError: true,
      response: { status: 409, data: { error: 'This page is already being recorded.' } },
    })
    await store.startRecording()
    expect(store.getState().recording).toEqual(REMOTE_BROWSER_RECORDING_IDLE)
    expect(store.getState().error).toBe('This page is already being recorded.')
  })

  it('starts once while a start is on its way, and never with no page shown', async () => {
    const { store, api } = await shownStore()
    await Promise.all([store.startRecording(), store.startRecording()])
    expect(api.startRecording).toHaveBeenCalledTimes(1)
    const { socket } = fakeSocket()
    const empty = new RemoteBrowserStore({
      projectId: 'p1',
      context: CONTEXT,
      api: { ...fakeApi(), list: vi.fn(async () => []) },
      socket,
    })
    await empty.startRecording()
    expect(empty.getState().recording.phase).toBe('idle')
  })

  it('stops at once and hands the kept video on, once, however it is told', async () => {
    const { store, api, emit, onRecorded } = await shownStore()
    await store.startRecording()
    const stopped = deferred<RemoteBrowserRecordingStopped>()
    api.stopRecording.mockReturnValueOnce(stopped.promise)
    const going = store.stopRecording()
    expect(store.getState().recording.phase).toBe('idle')
    expect(api.stopRecording).toHaveBeenCalledWith('p1', CONTEXT, 'mine')
    emit(REMOTE_BROWSER_EVENT.recording, {
      scope: 'p1',
      projectId: 'p1',
      chatKey: CHAT_KEY,
      sessionId: 'mine',
      state: 'stopped',
      stopped: STOPPED,
    })
    stopped.resolve(STOPPED)
    await going
    expect(onRecorded).toHaveBeenCalledTimes(1)
    expect(onRecorded).toHaveBeenCalledWith(STOPPED)
    expect(store.getState().recording.capped).toBe(false)
  })

  it('keeps recording, saying why, when the stop is refused', async () => {
    const { store, api, onRecorded } = await shownStore()
    await store.startRecording()
    const before = store.getState().recording
    api.stopRecording.mockRejectedValueOnce({})
    await store.stopRecording()
    expect(store.getState().recording).toEqual(before)
    expect(store.getState().error).toBe(REMOTE_BROWSER_TEXT.recordStopFailed)
    expect(onRecorded).not.toHaveBeenCalled()
  })

  it('follows a recording the backend says started, nears its end, or stopped by itself at the cap', async () => {
    const { store, emit, onRecorded } = await shownStore()
    emit(REMOTE_BROWSER_EVENT.recording, {
      scope: 'p1',
      projectId: 'p1',
      chatKey: 'other-chat',
      sessionId: 'mine',
      state: 'recording',
      startedAt: '2026-12-12T14:00:00.000Z',
      maxSec: 600,
    })
    expect(store.getState().recording.phase).toBe('idle')
    emit(REMOTE_BROWSER_EVENT.recording, {
      scope: 'p1',
      projectId: 'p1',
      chatKey: CHAT_KEY,
      sessionId: 'mine',
      state: 'recording',
      startedAt: '2026-12-12T14:00:00.000Z',
      maxSec: 600,
    })
    expect(store.getState().recording).toMatchObject({
      phase: 'recording',
      sessionId: 'mine',
      startedAtMs: Date.parse('2026-12-12T14:00:00.000Z'),
      maxSec: 600,
    })
    emit(REMOTE_BROWSER_EVENT.recording, {
      scope: 'p1',
      projectId: 'p1',
      chatKey: CHAT_KEY,
      sessionId: 'mine',
      state: 'stopped',
      stopped: { ...STOPPED, durationSec: 600 },
    })
    expect(store.getState().recording).toMatchObject({ phase: 'idle', capped: true })
    expect(onRecorded).toHaveBeenCalledWith({ ...STOPPED, durationSec: 600 })
  })

  it('drops a recording that failed on the backend, saying why', async () => {
    const { store, emit } = await shownStore()
    await store.startRecording()
    emit(REMOTE_BROWSER_EVENT.recording, {
      scope: 'p1',
      projectId: 'p1',
      chatKey: CHAT_KEY,
      sessionId: 'mine',
      state: 'failed',
      error: 'ffmpeg stopped',
    })
    expect(store.getState().recording.phase).toBe('idle')
    expect(store.getState().error).toBe('ffmpeg stopped')
  })

  it('clears the cap line when recording starts again', async () => {
    const { store, emit } = await shownStore()
    emit(REMOTE_BROWSER_EVENT.recording, {
      scope: 'p1',
      projectId: 'p1',
      chatKey: CHAT_KEY,
      sessionId: 'mine',
      state: 'stopped',
      stopped: { ...STOPPED, durationSec: 600 },
    })
    await store.startRecording()
    expect(store.getState().recording.capped).toBe(false)
  })
})

describe('RemoteBrowserStore local addresses', () => {
  it('asks before a local address opens, keeping the page as it was', async () => {
    const { store, api } = await shownStore()
    api.open.mockRejectedValueOnce(localRefusal('192.168.1.20:8080'))
    await store.open('http://192.168.1.20:8080/')
    expect(store.getState().localAddress).toEqual({
      host: '192.168.1.20:8080',
      url: 'http://192.168.1.20:8080/',
    })
    expect(store.getState().error).toBeNull()
    expect(store.getState().address).toBe('http://192.168.1.20:8080/')
  })

  it('allows the host at once, then opens the address', async () => {
    const { store, api } = await shownStore()
    api.open.mockRejectedValueOnce(localRefusal('192.168.1.20:8080'))
    await store.open('http://192.168.1.20:8080/')
    const allowed = deferred<string[]>()
    api.allowHost.mockReturnValueOnce(allowed.promise)
    const going = store.allowLocalAddress()
    expect(store.getState().localAddress).toBeNull()
    expect(store.getState().status).toBe('opening')
    expect(api.allowHost).toHaveBeenCalledWith('p1', CONTEXT, { host: '192.168.1.20:8080' })
    allowed.resolve(['192.168.1.20:8080'])
    await going
    expect(api.open).toHaveBeenLastCalledWith('p1', CONTEXT, { url: 'http://192.168.1.20:8080/' })
    expect(store.getState().address).toBe('http://192.168.1.20:8080/')
  })

  it('asks again, saying why, when allowing fails', async () => {
    const { store, api } = await shownStore()
    api.open.mockRejectedValueOnce(localRefusal('localhost:3000'))
    await store.open('http://localhost:3000/')
    api.allowHost.mockRejectedValueOnce({})
    await store.allowLocalAddress()
    expect(store.getState().localAddress).toEqual({
      host: 'localhost:3000',
      url: 'http://localhost:3000/',
    })
    expect(store.getState().error).toBe(REMOTE_BROWSER_TEXT.allowFailed)
  })

  it('goes back to the page it was on when the person cancels', async () => {
    const { store, api } = await shownStore()
    api.open.mockRejectedValueOnce(localRefusal('localhost:3000'))
    await store.open('http://localhost:3000/')
    store.cancelLocalAddress()
    expect(store.getState().localAddress).toBeNull()
    expect(store.getState().address).toBe(PAGE.url)
  })

  it('asks when a page beside this chat is stopped on its way to a local address', async () => {
    const { store, emit } = await shownStore()
    emit(REMOTE_BROWSER_EVENT.localRefused, {
      scope: 'p1',
      projectId: 'p1',
      chatKey: 'other',
      sessionId: 'mine',
      url: 'http://10.0.0.2/',
      code: 'localAddress',
      host: '10.0.0.2',
      error: 'local',
    })
    expect(store.getState().localAddress).toBeNull()
    emit(REMOTE_BROWSER_EVENT.localRefused, {
      scope: 'p1',
      projectId: 'p1',
      chatKey: CHAT_KEY,
      sessionId: 'mine',
      url: 'http://10.0.0.2/',
      code: 'localAddress',
      host: '10.0.0.2',
      error: 'local',
    })
    expect(store.getState().localAddress).toEqual({
      host: '10.0.0.2',
      url: 'http://10.0.0.2/',
      sessionId: 'mine',
    })
  })

  it('allows the host for the page that was refused it, through that page’s project', async () => {
    const { store, api, emit } = await shownStore()
    emit(REMOTE_BROWSER_EVENT.localRefused, {
      scope: 'p1',
      projectId: 'p1',
      chatKey: CHAT_KEY,
      sessionId: 'mine',
      url: 'http://10.0.0.2/',
      code: 'localAddress',
      host: '10.0.0.2',
      error: 'local',
    })
    await store.allowLocalAddress()
    expect(api.allowHost).toHaveBeenCalledWith('p1', CONTEXT, {
      host: '10.0.0.2',
      sessionId: 'mine',
    })
  })
})
