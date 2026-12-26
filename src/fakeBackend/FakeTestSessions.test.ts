import { getChatContextKey } from 'thefactory-tools/utils'
import { describe, expect, it, vi } from 'vitest'
import { FakeBackendSocket } from './FakeBackendSocket'
import { FakeRemoteBrowsers } from './FakeRemoteBrowsers'
import { FakeTestSessions, fakeRunChat, fakeRunChatKey } from './FakeTestSessions'
import { FAKE_TEST_SESSION_NOT_RUNNING, FAKE_TEST_SESSION_URL } from './fakeTestSessionConstants'

const RUN = { id: 'r1', projectId: 'acme' }
const CHAT = JSON.stringify(fakeRunChat(RUN))

function setup() {
  const socket = new FakeBackendSocket()
  const sent = vi.fn()
  socket.onSend(sent)
  const browsers = new FakeRemoteBrowsers(socket)
  return { sent, browsers, sessions: new FakeTestSessions(socket, browsers) }
}

describe('FakeTestSessions', () => {
  it('keys the run’s chat as the apps do', () => {
    const chat = fakeRunChat(RUN)
    expect(fakeRunChatKey(chat)).toBe(
      getChatContextKey(chat as Parameters<typeof getChatContextKey>[0]),
    )
  })

  it('offers a test, and opens no page while none runs', () => {
    const { sessions } = setup()
    expect(sessions.read(RUN)).toEqual({ runId: 'r1', key: 'r1', offered: true })
    expect(sessions.open(RUN)).toEqual({ refused: FAKE_TEST_SESSION_NOT_RUNNING })
  })

  it('opens the page beside the run’s chat, and closes it with the test', () => {
    const { sessions, browsers, sent } = setup()
    expect(sessions.start(RUN).session?.status).toBe('running')
    expect(sessions.open(RUN)).toMatchObject({
      session: { url: FAKE_TEST_SESSION_URL },
      context: fakeRunChat(RUN),
      projectId: 'acme',
    })
    expect(browsers.list('acme', CHAT)).toHaveLength(1)
    expect(sessions.stop(RUN).session?.status).toBe('stopped')
    expect(browsers.list('acme', CHAT)).toEqual([])
    expect(
      sent.mock.calls
        .flat()
        .map((message) => JSON.stringify(message))
        .join(),
    ).toContain('process:test-session-update')
  })
})
