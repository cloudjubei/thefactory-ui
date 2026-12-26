import { describe, expect, it } from 'vitest'
import { testAppOpensHere, testAppPageCover } from './testAppPage'
import type { RemoteBrowserState } from './remoteBrowserTypes'
import type { TestAppPage, TestAppPageState } from './testAppPageTypes'

const state = (over: Partial<TestAppPageState> = {}): TestAppPageState => ({
  phase: 'open',
  reached: true,
  stopping: false,
  ...over,
})

describe('testAppOpensHere', () => {
  it.each([
    'http://localhost:7001',
    'http://127.0.0.1:7001/',
    'http://127.4.5.6',
    'http://[::1]:7001',
  ])('opens in this device’s own browser when the backend is at %s', (url) =>
    expect(testAppOpensHere(url)).toBe(true),
  )
  it.each([
    'http://10.0.2.2:7001',
    'http://192.168.1.20:7001',
    'http://studio.local:7001',
    'https://acme.ngrok.app',
    'https://localhost.example.com',
    'https://127.0.0.1.example.com',
    '',
    null,
    undefined,
  ])('does not when it is at %s', (url) => expect(testAppOpensHere(url)).toBe(false))
})

const PAGE = { session: { sessionId: 'app' } } as TestAppPage
const browser = (
  status: RemoteBrowserState['status'],
  shownId: string | null = 'app',
  open: string[] = ['app'],
) => ({
  status,
  shownId,
  sessions: open.map((sessionId) => ({ sessionId })) as RemoteBrowserState['sessions'],
})

describe('testAppPageCover', () => {
  it('says it is opening until the page’s first picture', () => {
    expect(
      testAppPageCover(state({ phase: 'opening', reached: false }), browser('idle', null, [])),
    ).toEqual({ kind: 'opening' })
    expect(testAppPageCover(state({ reached: false }), browser('opening'))).toEqual({
      kind: 'opening',
    })
    expect(testAppPageCover(state(), browser('live'))).toBeUndefined()
  })

  it('leaves the page to say it lost its picture, and never covers one seen again', () => {
    expect(testAppPageCover(state({ reached: false }), browser('reconnecting'))).toBeUndefined()
    expect(testAppPageCover(state(), browser('opening'))).toBeUndefined()
  })

  it('says the test stopped, still busy while it goes down', () => {
    const stopped = state({ phase: 'stopped', page: PAGE })
    expect(testAppPageCover({ ...stopped, stopping: true }, browser('ended'))).toEqual({
      kind: 'stopped',
      busy: true,
    })
    expect(testAppPageCover(stopped, browser('ended', 'app', []))).toEqual({
      kind: 'stopped',
      busy: false,
    })
  })

  it('says so over another page of the chat that came up in its place', () => {
    const stopped = state({ phase: 'stopped', page: PAGE })
    expect(testAppPageCover(stopped, browser('live', 'agent', ['agent']))).toEqual({
      kind: 'stopped',
      busy: false,
    })
  })

  it.each(['live', 'opening', 'reconnecting'] as const)(
    'keeps a page the person took elsewhere after the test stopped, while it is %s',
    (status) => {
      const stopped = state({ phase: 'stopped', page: PAGE })
      expect(testAppPageCover(stopped, browser(status))).toBeUndefined()
    },
  )
})
