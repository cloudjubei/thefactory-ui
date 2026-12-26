import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { TestAppPage } from '../utils/testAppPageTypes'
import type { TestSession, TestSessionStatus, TestSessionView } from '../utils/testSessionViewTypes'

const api = vi.hoisted(() => ({
  openTestAppPage: vi.fn(),
  readTestSession: vi.fn(),
  startTestSession: vi.fn(),
  stopTestSession: vi.fn(),
}))
vi.mock('../api/testSessionApi', () => api)

import { TestAppPageStore } from './testAppPageStore'
import { testAppRefusals } from './testAppRefusals'
import { TestSessionStore } from './testSessionStore'

const URL = 'http://127.0.0.1:4100'
const PAGE = { session: { sessionId: 'ui-1' }, projectId: 'web' } as unknown as TestAppPage
const session = (status: TestSessionStatus, problem?: string) =>
  ({
    status,
    url: URL,
    parts: [
      { role: 'api', project: 'api', url: 'http://127.0.0.1:4101' },
      { role: 'web', project: 'web', url: URL },
    ],
    ...(problem ? { problem } : {}),
  }) as unknown as TestSession
const view = (status: TestSessionStatus): TestSessionView => ({
  runId: 'r1',
  key: 'r1',
  offered: true,
  session: session(status),
})
const refusal = (error: string) => ({
  isAxiosError: true,
  response: { status: 502, data: { error } },
})
const settled = () => new Promise((resolve) => setTimeout(resolve, 0))

async function opened() {
  api.readTestSession.mockResolvedValue(view('running'))
  api.openTestAppPage.mockResolvedValue(PAGE)
  const sessions = new TestSessionStore('r1')
  const store = new TestAppPageStore('r1', sessions)
  await sessions.refresh()
  store.start()
  await settled()
  const push = (status: TestSessionStatus, problem?: string) =>
    sessions.onUpdate({ key: 'r1', session: session(status, problem) })
  return { sessions, store, push }
}

beforeEach(() => {
  for (const fn of Object.values(api)) fn.mockReset()
  testAppRefusals.clear('r1')
})

describe('TestAppPageStore', () => {
  it('is opening at once, then open on the page the backend answers', async () => {
    api.openTestAppPage.mockResolvedValue(PAGE)
    const store = new TestAppPageStore('r1', new TestSessionStore('r1'))
    store.start()
    expect(store.getState().phase).toBe('opening')
    await settled()
    expect(store.getState()).toMatchObject({ phase: 'open', page: PAGE, reached: false })
    store.noteReached()
    expect(store.getState().reached).toBe(true)
  })

  it('names the project of the part a person opens', async () => {
    const { push, store } = await opened()
    push('running')
    expect(store.getState().projectId).toBe('web')
  })

  it('keeps why it did not open for the sign-off', async () => {
    api.openTestAppPage.mockRejectedValue(refusal('The app didn’t open: its server didn’t answer.'))
    const store = new TestAppPageStore('r1', new TestSessionStore('r1'))
    store.start()
    await settled()
    expect(store.getState().phase).toBe('refused')
    expect(testAppRefusals.of('r1')).toBe('The app didn’t open: its server didn’t answer.')
  })

  it('stops with the test, and Start again waits until it is down', async () => {
    const { store, push } = await opened()
    push('stopping')
    expect(store.getState()).toMatchObject({ phase: 'stopped', stopping: true })
    await store.restart()
    expect(api.startTestSession).not.toHaveBeenCalled()
    push('stopped')
    expect(store.getState()).toMatchObject({ phase: 'stopped', stopping: false })
  })

  it('starts the test again and opens the page once it runs, once', async () => {
    const { store, push } = await opened()
    push('stopped')
    api.startTestSession.mockResolvedValue(view('starting'))
    const restarted = store.restart()
    expect(store.getState().phase).toBe('opening')
    await restarted
    expect(api.openTestAppPage).toHaveBeenCalledTimes(1)
    push('running')
    push('running')
    await settled()
    expect(api.openTestAppPage).toHaveBeenCalledTimes(2)
    expect(store.getState()).toMatchObject({ phase: 'open', reached: false })
  })

  it('goes back with why when the test does not start again', async () => {
    const { store, push } = await opened()
    push('stopped')
    api.startTestSession.mockResolvedValue(view('starting'))
    await store.restart()
    push('failed', 'port in use')
    expect(store.getState().phase).toBe('refused')
    expect(testAppRefusals.of('r1')).toBe('port in use')
  })

  it('goes back with why when the start itself is refused', async () => {
    const { store, push } = await opened()
    push('stopped')
    api.startTestSession.mockRejectedValue(refusal('This run has ended.'))
    await store.restart()
    expect(store.getState().phase).toBe('refused')
    expect(testAppRefusals.of('r1')).toBe('This run has ended.')
  })

  it('opens again when the test is started from anywhere else', async () => {
    const { store, push } = await opened()
    push('stopped')
    push('starting')
    expect(store.getState().phase).toBe('opening')
    push('running')
    await settled()
    expect(store.getState().phase).toBe('open')
  })

  it('takes no answer once it is left', async () => {
    let answer!: (page: TestAppPage) => void
    api.openTestAppPage.mockReturnValue(new Promise((resolve) => (answer = resolve)))
    const store = new TestAppPageStore('r1', new TestSessionStore('r1'))
    store.start()
    store.stop()
    answer(PAGE)
    await settled()
    expect(store.getState().phase).toBe('opening')
  })
})
