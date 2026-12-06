import { describe, expect, it, vi } from 'vitest'
import { FakeBackendSocket } from './FakeBackendSocket'
import { FakeRemoteBrowsers } from './FakeRemoteBrowsers'
import { fakeBrowserElements, fakeBrowserFrame } from './fakeRemoteBrowserPage'

const PROJECT = 'acme'
const TOPIC = JSON.stringify({ type: 'PROJECT_TOPIC', projectId: PROJECT, topicId: 't1' })
const SAME_TOPIC = JSON.stringify({ topicId: 't1', projectId: PROJECT, type: 'PROJECT_TOPIC' })
const STORY = JSON.stringify({ type: 'STORY', projectId: PROJECT, storyId: 's1' })

function setup() {
  const socket = new FakeBackendSocket()
  const sent = vi.fn()
  socket.onSend(sent)
  return { socket, sent, browsers: new FakeRemoteBrowsers(socket) }
}

describe('FakeRemoteBrowsers', () => {
  it('reads no chat from a missing or broken context', () => {
    const { browsers } = setup()
    expect(browsers.namesChat(null)).toBe(false)
    expect(browsers.namesChat('[]')).toBe(false)
    expect(browsers.namesChat(TOPIC)).toBe(true)
    expect(browsers.list(PROJECT, null)).toBeUndefined()
    expect(browsers.list(PROJECT, 'nope')).toBeUndefined()
    expect(browsers.list(PROJECT, '[]')).toBeUndefined()
  })

  it('starts a chat with no browser beside it', () => {
    expect(setup().browsers.list(PROJECT, TOPIC)).toEqual([])
  })

  it('starts a story chat with its agent’s browser already shared', () => {
    const [shared] = setup().browsers.list(PROJECT, STORY) ?? []
    expect(shared).toMatchObject({
      url: 'https://acme.dev/pricing?plan=team',
      title: 'Pricing - Acme',
      holder: { kind: 'agent', runId: 'fixture-run' },
    })
    expect(shared).not.toHaveProperty('viewport')
  })

  it('opens the person’s browser at the address given, once per chat', () => {
    const { browsers } = setup()
    const first = browsers.open(PROJECT, TOPIC, { url: 'https://example.com/a' })
    const again = browsers.open(PROJECT, SAME_TOPIC, { url: 'https://example.com/b' })
    expect(first?.sessionId).toBe(again?.sessionId)
    expect(again).toMatchObject({ url: 'https://example.com/b', holder: { kind: 'person' } })
    expect(browsers.list(PROJECT, TOPIC)).toHaveLength(1)
  })

  it('opens its pricing page for an address that is not a web one', () => {
    const { browsers } = setup()
    expect(browsers.open(PROJECT, TOPIC, { url: 'acme' })?.url).toBe('https://acme.dev/pricing')
  })

  it('keeps each chat’s browsers apart', () => {
    const { browsers } = setup()
    browsers.open(PROJECT, TOPIC, { url: 'https://example.com' })
    expect(browsers.list(PROJECT, STORY)).toHaveLength(1)
  })

  it('sends a watched browser’s frame, at its size, and stops once unwatched', () => {
    const { socket, sent, browsers } = setup()
    const opened = browsers.open(PROJECT, TOPIC, {
      url: 'https://example.com',
      viewport: { width: 800, height: 600 },
    })
    const sessionId = opened?.sessionId ?? ''
    socket.receive(JSON.stringify({ type: 'remoteBrowser:watch', projectId: PROJECT, sessionId }))
    expect(sent).toHaveBeenLastCalledWith({
      event: 'remoteBrowser:frame',
      data: { projectId: PROJECT, sessionId, frame: fakeBrowserFrame({ width: 800, height: 600 }) },
    })
    browsers.resize(PROJECT, TOPIC, sessionId, { width: 500, height: 400 })
    expect(sent).toHaveBeenLastCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ frame: fakeBrowserFrame({ width: 500, height: 400 }) }),
      }),
    )
    socket.receive(JSON.stringify({ type: 'remoteBrowser:unwatch', projectId: PROJECT, sessionId }))
    sent.mockClear()
    browsers.resize(PROJECT, TOPIC, sessionId, { width: 600, height: 400 })
    expect(sent).not.toHaveBeenCalled()
  })

  it('sends a watched browser’s frame again when it opens anew or takes input, as a live page does', () => {
    const { socket, sent, browsers } = setup()
    const sessionId = browsers.open(PROJECT, TOPIC, { url: 'https://example.com' })?.sessionId ?? ''
    socket.receive(JSON.stringify({ type: 'remoteBrowser:watch', projectId: PROJECT, sessionId }))
    sent.mockClear()
    browsers.open(PROJECT, TOPIC, { url: 'https://example.com/again' })
    expect(sent).toHaveBeenCalledTimes(1)
    browsers.input(PROJECT, TOPIC, sessionId)
    expect(sent).toHaveBeenCalledTimes(2)
    expect(sent).toHaveBeenLastCalledWith(
      expect.objectContaining({
        event: 'remoteBrowser:frame',
        data: expect.objectContaining({ sessionId }),
      }),
    )
  })

  it('sends no frame for a browser nobody watches', () => {
    const { sent, browsers } = setup()
    const sessionId = browsers.open(PROJECT, TOPIC, { url: 'https://example.com' })?.sessionId ?? ''
    browsers.input(PROJECT, TOPIC, sessionId)
    expect(sent).not.toHaveBeenCalled()
  })

  it('sends nothing for a watch of a browser it does not hold, or another message', () => {
    const { socket, sent } = setup()
    socket.receive(
      JSON.stringify({ type: 'remoteBrowser:watch', projectId: PROJECT, sessionId: 'x' }),
    )
    socket.receive(JSON.stringify({ type: 'other' }))
    expect(sent).not.toHaveBeenCalled()
  })

  it('closes a browser, saying it ended', () => {
    const { sent, browsers } = setup()
    const sessionId = browsers.open(PROJECT, TOPIC, { url: 'https://example.com' })?.sessionId ?? ''
    expect(browsers.close(PROJECT, TOPIC, sessionId)).toEqual({ closed: true })
    expect(sent).toHaveBeenCalledWith({
      event: 'remoteBrowser:ended',
      data: { projectId: PROJECT, sessionId },
    })
    expect(browsers.list(PROJECT, TOPIC)).toEqual([])
  })

  it('finds no browser it does not hold beside the chat', () => {
    const { browsers } = setup()
    expect(browsers.close(PROJECT, TOPIC, 'x')).toBeUndefined()
    expect(browsers.input(PROJECT, TOPIC, 'x')).toBeUndefined()
    expect(browsers.resize(PROJECT, TOPIC, 'x', { width: 1, height: 1 })).toBeUndefined()
    expect(browsers.pick(PROJECT, TOPIC, 'x', { x: 0, y: 0 })).toBeUndefined()
    expect(browsers.mark(PROJECT, TOPIC, 'x', { x: 0, y: 0, width: 1, height: 1 })).toBeUndefined()
    expect(browsers.close(PROJECT, null, 'x')).toBeUndefined()
  })

  it('takes input on the page, answering where it is', () => {
    const { browsers } = setup()
    const sessionId = browsers.open(PROJECT, TOPIC, { url: 'https://example.com' })?.sessionId ?? ''
    expect(browsers.input(PROJECT, TOPIC, sessionId)).toEqual({
      sessionId,
      ok: true,
      url: 'https://example.com',
      title: 'Pricing - Acme',
    })
  })

  it('picks what is under the point, in the page’s own space', () => {
    const { browsers } = setup()
    const sessionId = browsers.open(PROJECT, TOPIC, { url: 'https://example.com' })?.sessionId ?? ''
    const heading = fakeBrowserElements({ width: 1024, height: 700 }).find(
      ({ selector }) => selector === 'main > h1',
    )
    const point = { x: (heading?.box.x ?? 0) + 5, y: (heading?.box.y ?? 0) + 5 }
    expect(browsers.pick(PROJECT, TOPIC, sessionId, point)).toMatchObject({
      ok: true,
      target: {
        kind: 'element',
        selector: 'main > h1',
        outerHtml: '<h1>Simple pricing</h1>',
        rect: { ...heading?.box, space: 'app-viewport' },
      },
    })
  })

  it('says when a pick hits nothing', () => {
    const { browsers } = setup()
    const sessionId = browsers.open(PROJECT, TOPIC, { url: 'https://example.com' })?.sessionId ?? ''
    expect(browsers.pick(PROJECT, TOPIC, sessionId, { x: 1, y: 699 })).toMatchObject({
      ok: false,
      error: 'Nothing there.',
    })
  })

  it('marks the area dragged across', () => {
    const { browsers } = setup()
    const sessionId = browsers.open(PROJECT, TOPIC, { url: 'https://example.com' })?.sessionId ?? ''
    expect(
      browsers.mark(PROJECT, TOPIC, sessionId, { x: 1, y: 2, width: 30, height: 40 }),
    ).toMatchObject({
      ok: true,
      target: { kind: 'area', rect: { x: 1, y: 2, width: 30, height: 40, space: 'app-viewport' } },
    })
  })

  it('works without a socket', () => {
    const browsers = new FakeRemoteBrowsers()
    const sessionId = browsers.open(PROJECT, TOPIC, { url: 'https://example.com' })?.sessionId ?? ''
    expect(browsers.close(PROJECT, TOPIC, sessionId)).toEqual({ closed: true })
  })
})
