import { connect } from 'node:net'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { FakeBackendServer } from './FakeBackendServer'
import { startFakeBackendCli } from './fakeBackendCli'

const started: FakeBackendServer[] = []

async function start(argv: string[], env: Record<string, string | undefined>) {
  const log = vi.fn()
  const server = await startFakeBackendCli(argv, env, log)
  started.push(server)
  return { server, log }
}

afterEach(async () => {
  await Promise.all(started.splice(0).map((server) => server.stop()))
})

describe('startFakeBackendCli', () => {
  it('listens on the port it is told, on the loopback address', async () => {
    const free = await start([], {})
    const { port } = free.server
    await free.server.stop()
    const { server } = await start([], { PORT: String(port) })
    expect(server.url).toBe(`http://127.0.0.1:${port}`)
  })

  it('serves the route table with the token it is told', async () => {
    const argv = ['--token-env', 'VITE_BEARER_TOKEN']
    const { server } = await start(argv, { VITE_BEARER_TOKEN: 'fake-told' })
    const res = await fetch(`${server.url}/api/v1/projects`, {
      headers: { Authorization: 'Bearer fake-told' },
    })
    expect(res.status).toBe(200)
  })

  it('starts the goal loop in the scene it is told, and refuses one it has not', async () => {
    const { server } = await start(['--token-env', 'T'], {
      T: 'fake-told',
      FAKE_GOAL_LOOP_SCENE: 'budget',
    })
    const headers = { Authorization: 'Bearer fake-told' }
    const res = await fetch(`${server.url}/api/v1/projects/thefactory-tools/goal-loop`, { headers })
    expect(await res.json()).toMatchObject({ loop: { state: 'budget' } })
    await expect(startFakeBackendCli([], { FAKE_GOAL_LOOP_SCENE: 'x' }, vi.fn())).rejects.toThrow(
      /no goal loop scene 'x'/,
    )
  })

  it('says where it listens', async () => {
    const { server, log } = await start([], {})
    expect(log).toHaveBeenCalledWith(expect.stringContaining(server.url))
  })

  it('keeps a token it was told out of its output', async () => {
    const { log } = await start(['--token-env', 'T'], { T: 'fake-told' })
    expect(JSON.stringify(log.mock.calls)).not.toContain('fake-told')
  })

  it('prints a token it made up, or nothing could sign in', async () => {
    const { log } = await start([], {})
    expect(JSON.stringify(log.mock.calls)).toMatch(/fake-[0-9a-f-]{36}/)
  })

  it('makes up a different token each run', async () => {
    const first = await start([], {})
    const second = await start([], {})
    expect(first.log.mock.calls).not.toEqual(second.log.mock.calls)
  })

  it('refuses to start on what may be a real token', async () => {
    await expect(startFakeBackendCli(['--token-env', 'T'], { T: 'real' }, vi.fn())).rejects.toThrow(
      /may be a real token/,
    )
  })

  it('logs a route it could not answer', async () => {
    const { server, log } = await start([], {})
    await fetch(`${server.url}/api/v1/nope`)
    expect(log).toHaveBeenCalledWith(expect.stringContaining('GET /api/v1/nope'))
  })

  it('sends a watched browser’s frames over its socket', async () => {
    const { server } = await start(['--token-env', 'T'], { T: 'fake-told' })
    const context = encodeURIComponent(JSON.stringify({ type: 'PROJECT', projectId: 'acme' }))
    const res = await fetch(
      `${server.url}/api/v1/projects/acme/remote-browser/sessions?context=${context}`,
      {
        method: 'POST',
        headers: { Authorization: 'Bearer fake-told', 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: 'https://example.com' }),
      },
    )
    const { sessionId } = (await res.json()) as { sessionId: string }
    let received = ''
    const socket = connect(server.port, '127.0.0.1', () =>
      socket.write(
        'GET /ws HTTP/1.1\r\nHost: 127.0.0.1\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\nSec-WebSocket-Version: 13\r\n\r\n',
      ),
    )
    socket.on('data', (chunk) => (received += chunk.toString('latin1')))
    await vi.waitFor(() => expect(received).toContain('"type":"connected"'))
    const watch = Buffer.from(
      JSON.stringify({ type: 'remoteBrowser:watch', projectId: 'acme', sessionId }),
    )
    socket.write(Buffer.concat([Buffer.from([0x81, 126, 0, watch.length]), watch]))
    await vi.waitFor(() => expect(received).toContain('"event":"remoteBrowser:frame"'))
    socket.destroy()
  })
})
