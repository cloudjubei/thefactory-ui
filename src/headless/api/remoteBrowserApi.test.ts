import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ChatContext } from './generated'
import { client } from './generated/client.gen'
import { REMOTE_BROWSER_ROUTES } from './remoteBrowserApi'

const CONTEXT = { type: 'PROJECT', projectId: 'p' } as ChatContext
const QUERY = { context: JSON.stringify(CONTEXT) }
const SESSIONS = '/api/v1/projects/{projectId}/remote-browser/sessions'
const SESSION = `${SESSIONS}/{sessionId}`

afterEach(() => {
  vi.restoreAllMocks()
})

const lastCall = (spy: { mock: { calls: unknown[][] } }) =>
  spy.mock.calls.at(-1)?.[0] as Record<string, unknown>

describe('REMOTE_BROWSER_ROUTES', () => {
  it('lists the chat’s browsers', async () => {
    const get = vi.spyOn(client, 'get').mockResolvedValue({ data: [{ sessionId: 's' }] } as never)
    await expect(REMOTE_BROWSER_ROUTES.list('p', CONTEXT)).resolves.toEqual([{ sessionId: 's' }])
    expect(lastCall(get)).toMatchObject({
      url: SESSIONS,
      path: { projectId: 'p' },
      query: QUERY,
      throwOnError: true,
    })
  })

  it('opens a page', async () => {
    const post = vi.spyOn(client, 'post').mockResolvedValue({ data: { sessionId: 's' } } as never)
    const body = { url: 'https://a.dev', viewport: { width: 1, height: 2 } }
    await expect(REMOTE_BROWSER_ROUTES.open('p', CONTEXT, body)).resolves.toEqual({
      sessionId: 's',
    })
    expect(lastCall(post)).toMatchObject({ url: SESSIONS, query: QUERY, body })
  })

  it('closes a browser', async () => {
    const del = vi.spyOn(client, 'delete').mockResolvedValue({ data: { closed: true } } as never)
    await expect(REMOTE_BROWSER_ROUTES.close('p', CONTEXT, 's')).resolves.toBeUndefined()
    expect(lastCall(del)).toMatchObject({
      url: SESSION,
      path: { projectId: 'p', sessionId: 's' },
      query: QUERY,
    })
  })

  it('sends input, resizes, picks and marks', async () => {
    const post = vi.spyOn(client, 'post').mockResolvedValue({ data: { ok: true } } as never)
    const input = { kind: 'text' as const, text: 'a' }
    await expect(REMOTE_BROWSER_ROUTES.input('p', CONTEXT, 's', input)).resolves.toEqual({
      ok: true,
    })
    expect(lastCall(post)).toMatchObject({ url: `${SESSION}/input`, body: input, query: QUERY })
    await REMOTE_BROWSER_ROUTES.resize('p', CONTEXT, 's', { width: 3, height: 4 })
    expect(lastCall(post)).toMatchObject({
      url: `${SESSION}/resize`,
      body: { width: 3, height: 4 },
    })
    await REMOTE_BROWSER_ROUTES.pick('p', CONTEXT, 's', { x: 1, y: 2 })
    expect(lastCall(post)).toMatchObject({ url: `${SESSION}/pick`, body: { x: 1, y: 2 } })
    await REMOTE_BROWSER_ROUTES.mark('p', CONTEXT, 's', { x: 1, y: 2, width: 3, height: 4 })
    expect(lastCall(post)).toMatchObject({
      url: `${SESSION}/mark`,
      body: { x: 1, y: 2, width: 3, height: 4 },
      path: { projectId: 'p', sessionId: 's' },
    })
  })
  it('allows a local host, for the page that was refused when there is one', async () => {
    const post = vi
      .spyOn(client, 'post')
      .mockResolvedValue({ data: { hosts: ['localhost:3000'] } } as never)
    await expect(
      REMOTE_BROWSER_ROUTES.allowHost('p', CONTEXT, { host: 'localhost:3000', sessionId: 's' }),
    ).resolves.toEqual(['localhost:3000'])
    expect(lastCall(post)).toMatchObject({
      url: '/api/v1/projects/{projectId}/remote-browser/allowed-hosts',
      path: { projectId: 'p' },
      query: QUERY,
      body: { host: 'localhost:3000', sessionId: 's' },
      throwOnError: true,
    })
  })

  it('starts and stops recording a page', async () => {
    const started = { sessionId: 's', startedAt: '2026-12-12T10:00:00Z', maxSec: 600 }
    const post = vi.spyOn(client, 'post').mockResolvedValue({ data: started } as never)
    await expect(
      REMOTE_BROWSER_ROUTES.startRecording('p', CONTEXT, 's', { client: 'desktop' }),
    ).resolves.toEqual(started)
    expect(lastCall(post)).toMatchObject({
      url: `${SESSION}/recording/start`,
      path: { projectId: 'p', sessionId: 's' },
      query: QUERY,
      body: { client: 'desktop' },
      throwOnError: true,
    })
    const stopped = { sessionId: 's', file: 'clip.webm', durationSec: 4, pages: [] }
    post.mockResolvedValue({ data: stopped } as never)
    await expect(REMOTE_BROWSER_ROUTES.stopRecording('p', CONTEXT, 's')).resolves.toEqual(stopped)
    expect(lastCall(post)).toMatchObject({
      url: `${SESSION}/recording/stop`,
      path: { projectId: 'p', sessionId: 's' },
      query: QUERY,
      throwOnError: true,
    })
  })

  describe('in a chat with no project chosen: the chat’s own browsers, never a project’s', () => {
    const GROUP = { type: 'GROUP', groupId: 'g1' } as ChatContext
    const OWN_QUERY = { context: JSON.stringify(GROUP) }
    const OWN = '/api/v1/remote-browser/sessions'
    const OWN_SESSION = `${OWN}/{sessionId}`

    it('lists, opens and closes', async () => {
      const get = vi.spyOn(client, 'get').mockResolvedValue({ data: [] } as never)
      await REMOTE_BROWSER_ROUTES.list('', GROUP)
      expect(lastCall(get)).toMatchObject({ url: OWN, query: OWN_QUERY, throwOnError: true })
      expect(lastCall(get)).not.toHaveProperty('path')
      const post = vi.spyOn(client, 'post').mockResolvedValue({ data: { sessionId: 's' } } as never)
      await REMOTE_BROWSER_ROUTES.open('', GROUP, { url: 'https://a.dev' })
      expect(lastCall(post)).toMatchObject({
        url: OWN,
        query: OWN_QUERY,
        body: { url: 'https://a.dev' },
      })
      const del = vi.spyOn(client, 'delete').mockResolvedValue({ data: { closed: true } } as never)
      await REMOTE_BROWSER_ROUTES.close('', GROUP, 's')
      expect(lastCall(del)).toMatchObject({
        url: OWN_SESSION,
        path: { sessionId: 's' },
        query: OWN_QUERY,
      })
    })

    it('sends input, resizes, picks, marks and allows a local host', async () => {
      const post = vi
        .spyOn(client, 'post')
        .mockResolvedValue({ data: { ok: true, hosts: [] } } as never)
      await REMOTE_BROWSER_ROUTES.input('', GROUP, 's', { kind: 'text', text: 'a' })
      expect(lastCall(post)).toMatchObject({
        url: `${OWN_SESSION}/input`,
        path: { sessionId: 's' },
      })
      await REMOTE_BROWSER_ROUTES.resize('', GROUP, 's', { width: 3, height: 4 })
      expect(lastCall(post)).toMatchObject({ url: `${OWN_SESSION}/resize` })
      await REMOTE_BROWSER_ROUTES.pick('', GROUP, 's', { x: 1, y: 2 })
      expect(lastCall(post)).toMatchObject({ url: `${OWN_SESSION}/pick` })
      await REMOTE_BROWSER_ROUTES.mark('', GROUP, 's', { x: 1, y: 2, width: 3, height: 4 })
      expect(lastCall(post)).toMatchObject({ url: `${OWN_SESSION}/mark`, query: OWN_QUERY })
      await REMOTE_BROWSER_ROUTES.allowHost('', GROUP, { host: 'localhost:3000' })
      expect(lastCall(post)).toMatchObject({
        url: '/api/v1/remote-browser/allowed-hosts',
        query: OWN_QUERY,
        body: { host: 'localhost:3000' },
      })
    })

    it('records from the phone app', async () => {
      const post = vi.spyOn(client, 'post').mockResolvedValue({ data: {} } as never)
      await REMOTE_BROWSER_ROUTES.startRecording('', GROUP, 's', { client: 'mobile' })
      expect(lastCall(post)).toMatchObject({
        url: `${OWN_SESSION}/recording/start`,
        path: { sessionId: 's' },
        query: OWN_QUERY,
        body: { client: 'mobile' },
      })
      await REMOTE_BROWSER_ROUTES.stopRecording('', GROUP, 's')
      expect(lastCall(post)).toMatchObject({
        url: `${OWN_SESSION}/recording/stop`,
        query: OWN_QUERY,
      })
    })
  })
})
