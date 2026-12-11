import type { AxiosAdapter, InternalAxiosRequestConfig } from 'axios'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { FACTORY_CLIENT_HEADER, PROCESS_DECISION_CLIENTS } from 'thefactory-tools/constants'
import type { ProcessDecisionClient } from 'thefactory-tools/types'
import { configureBackendClient } from './bootstrap'
import { client } from './generated/client.gen'
import { recordingTaps } from './RecordingTaps'
import type { RecordingTap } from '../utils/recorderTypes'

type Reply = { status: number; data?: unknown; headers?: Record<string, string> }

/** Answers each request with the next scripted reply, recording the requests it saw. */
function scriptAdapter(replies: Reply[]) {
  const seen: InternalAxiosRequestConfig[] = []
  const adapter: AxiosAdapter = async (config) => {
    seen.push(config)
    const reply = replies.shift() ?? { status: 200, data: {} }
    const response = {
      status: reply.status,
      statusText: String(reply.status),
      data: reply.data,
      headers: reply.headers ?? {},
      config,
    }
    if (reply.status >= 400) {
      throw Object.assign(new Error(`Request failed with status code ${reply.status}`), {
        isAxiosError: true,
        response,
        config,
      })
    }
    return response
  }
  return { adapter, seen }
}

function configure(
  replies: Reply[],
  app: ProcessDecisionClient = 'web',
  getToken: () => string | null = () => 'tok',
) {
  const callbacks = {
    onUnauthorized: vi.fn(),
    onAuthorized: vi.fn(),
    onStarting: vi.fn(),
  }
  const eject = configureBackendClient({
    baseUrl: 'http://backend:7001/',
    getToken,
    client: app,
    ...callbacks,
  })
  const script = scriptAdapter(replies)
  client.setConfig({ adapter: script.adapter } as Parameters<typeof client.setConfig>[0])
  return { ...callbacks, ...script, eject }
}

const starting = (projectsDone: number): Reply => ({
  status: 503,
  data: { status: 'starting', searchIndex: { state: 'indexing', projectsDone, projectsTotal: 20 } },
  headers: { 'retry-after': '5' },
})

/** One call through the generated client, as every SDK function makes it. */
const get = () => client.get({ url: '/api/v1/projects', throwOnError: true })

let eject: (() => void) | undefined
afterEach(() => {
  eject?.()
})

describe('configureBackendClient', () => {
  it('reports the progress of a backend that is still starting and rejects the call', async () => {
    const api = configure([starting(7)])
    eject = api.eject

    await expect(get()).rejects.toMatchObject({ response: { status: 503 } })
    expect(api.onStarting).toHaveBeenCalledWith({
      searchIndex: { done: false, projectsDone: 7, projectsTotal: 20 },
    })
    expect(api.seen).toHaveLength(1)
  })

  it('rejects any other 503 without reporting a startup', async () => {
    const api = configure([{ status: 503, data: { error: 'down' } }])
    eject = api.eject

    await expect(get()).rejects.toMatchObject({ response: { status: 503 } })
    expect(api.onStarting).not.toHaveBeenCalled()
  })

  it('reports an unauthorized response and rejects it', async () => {
    const api = configure([{ status: 401 }])
    eject = api.eject

    await expect(get()).rejects.toMatchObject({ response: { status: 401 } })
    expect(api.onUnauthorized).toHaveBeenCalledTimes(1)
  })

  it('keeps git re-authorization separate from an invalid app bearer and still rejects', async () => {
    const api = configure([
      { status: 401, data: { reason: 're-authorize', credentialId: 'git-1' } },
    ])
    eject = api.eject

    await expect(get()).rejects.toMatchObject({ response: { status: 401 } })
    expect(api.onUnauthorized).not.toHaveBeenCalled()
    expect(api.onAuthorized).not.toHaveBeenCalled()
  })

  it('reports a successful response as authorized and sends the bearer', async () => {
    const api = configure([{ status: 200 }])
    eject = api.eject

    await get()

    expect(api.onAuthorized).toHaveBeenCalledTimes(1)
    expect(api.seen[0].headers.get('Authorization')).toBe('Bearer tok')
  })

  it('reports each exchange to a listening recorder, with its timing and headers', async () => {
    const api = configure([{ status: 200, data: { ok: true }, headers: { 'x-n': '1' } }])
    eject = api.eject
    const seen: RecordingTap[] = []
    const stop = recordingTaps.listen((tap) => seen.push(tap))
    try {
      await client.post({ url: '/api/v1/chats', body: { a: 1 }, throwOnError: true })
    } finally {
      stop()
    }
    expect(seen).toHaveLength(1)
    expect(seen[0]).toMatchObject({
      kind: 'http',
      method: 'POST',
      url: 'http://backend:7001/api/v1/chats',
      status: 200,
      responseHeaders: { 'x-n': '1' },
      responseBody: { ok: true },
    })
    const tap = seen[0] as Extract<RecordingTap, { kind: 'http' }>
    expect(tap.requestHeaders?.Authorization).toBe('Bearer tok')
    expect(tap.durationMs).toBeGreaterThanOrEqual(0)
    expect(typeof tap.at).toBe('number')
  })

  it('reports a refused exchange with its status, and one with no answer as a failure', async () => {
    const api = configure([{ status: 404, data: { error: 'gone' } }])
    eject = api.eject
    const seen: RecordingTap[] = []
    const stop = recordingTaps.listen((tap) => seen.push(tap))
    try {
      await expect(get()).rejects.toBeTruthy()
      client.setConfig({
        adapter: async (config: InternalAxiosRequestConfig) => {
          throw Object.assign(new Error('Network Error'), { isAxiosError: true, config })
        },
      } as Parameters<typeof client.setConfig>[0])
      await expect(get()).rejects.toBeTruthy()
    } finally {
      stop()
    }
    expect(seen[0]).toMatchObject({ kind: 'http', method: 'GET', status: 404 })
    expect(seen[1]).toMatchObject({ kind: 'http', failure: 'Network Error' })
  })

  it('reports nothing when no recorder listens', async () => {
    const api = configure([{ status: 200 }])
    eject = api.eject
    const emit = vi.spyOn(recordingTaps, 'emit')
    await get()
    expect(emit).not.toHaveBeenCalled()
    emit.mockRestore()
  })

  it('names the app on every request, signed in or not, whatever the method', async () => {
    for (const app of PROCESS_DECISION_CLIENTS) {
      for (const token of ['tok', null]) {
        const api = configure([{ status: 200 }, { status: 200 }, { status: 200 }], app, () => token)
        eject = api.eject
        await get()
        await client.post({ url: '/api/v1/chats', body: { a: 1 }, throwOnError: true })
        await client.get({ url: '/api/v1/process-runs/run-1', throwOnError: true })
        expect(api.seen.map((config) => config.headers.get(FACTORY_CLIENT_HEADER))).toEqual([
          app,
          app,
          app,
        ])
        expect(api.seen[0].headers.get('Authorization') ?? null).toBe(token && `Bearer ${token}`)
        eject()
      }
    }
  })

  it('names only the app it was last configured for', async () => {
    eject = configure([], 'desktop').eject
    const api = configure([{ status: 200 }], 'mobile')
    eject = api.eject
    await get()
    expect(api.seen[0].headers.get(FACTORY_CLIENT_HEADER)).toBe('mobile')
  })
})
