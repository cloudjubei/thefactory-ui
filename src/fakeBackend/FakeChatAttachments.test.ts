import { isKeptChatAttachmentPath } from 'thefactory-tools/utils'
import { describe, expect, it } from 'vitest'
import type { ChatContext } from '../headless/api/generated'
import type { ChatRecordingBody } from '../headless/utils/recorderTypes'
import { FakeChatAttachments } from './FakeChatAttachments'
import { FAKE_CHAT_ATTACHMENT_REFUSED } from './fakeBackendConstants'

const GENERAL: ChatContext = { type: 'GENERAL' }
const PROJECT: ChatContext = { type: 'PROJECT', projectId: 'p1' }
const BYTES = new Uint8Array([1, 2, 3, 4])

const refuse = (status: number, message: string): never => {
  throw new Error(`${status} ${message}`)
}

const manifest = (overrides: Record<string, unknown> = {}) => ({
  v: 1,
  startedAt: '2026-12-09T10:00:00.000Z',
  durationMs: 4000,
  clip: null,
  source: { kind: 'overseer', path: '/assistant', title: 'Assistant' },
  client: { app: 'web' },
  streams: { video: { file: 'clip', count: 1, truncated: false } },
  ticked: ['video'],
  ...overrides,
})

const bodyOf = (clip: string | null, overrides: Record<string, unknown> = {}) =>
  ({ clip, manifest: manifest(overrides), streams: {} }) as unknown as ChatRecordingBody

describe('FakeChatAttachments', () => {
  it('keeps a file in its chat’s own folder under a name no other upload takes', () => {
    const store = new FakeChatAttachments()
    const first = store.keepFile(GENERAL, 'clip.webm', BYTES, refuse)
    const second = store.keepFile(GENERAL, 'clip.webm', BYTES, refuse)
    const other = store.keepFile(PROJECT, 'clip.webm', BYTES, refuse)
    expect(first.path).toMatch(/^\.factory\/attachments\/[^/]+\/[^/]*clip\.webm$/)
    expect(second.path).not.toBe(first.path)
    expect(dirOf(second.path)).toBe(dirOf(first.path))
    expect(dirOf(other.path)).not.toBe(dirOf(first.path))
  })

  it('keeps a name that would not be a kept path as one that is', () => {
    const { path } = new FakeChatAttachments().keepFile(GENERAL, 'my shot?#1.png', BYTES, refuse)
    expect(isKeptChatAttachmentPath(path)).toBe(true)
    expect(path).toMatch(/my-shot-1\.png$/)
  })

  it('refuses an upload that carries no bytes, or no name', () => {
    const store = new FakeChatAttachments()
    expect(() => store.keepFile(GENERAL, 'a.png', undefined, refuse)).toThrow(
      `400 ${FAKE_CHAT_ATTACHMENT_REFUSED.noFile}`,
    )
    expect(() => store.keepFile(GENERAL, 'a.png', new Uint8Array(), refuse)).toThrow(
      `400 ${FAKE_CHAT_ATTACHMENT_REFUSED.noFile}`,
    )
    expect(() => store.keepFile(GENERAL, ' ', BYTES, refuse)).toThrow(
      `400 ${FAKE_CHAT_ATTACHMENT_REFUSED.noName}`,
    )
  })

  it('keeps a recording beside its clip, answering the ref a message carries', () => {
    const store = new FakeChatAttachments()
    const { path } = store.keepFile(GENERAL, 'recording-1.webm', BYTES, refuse)
    const kept = store.keepRecording(GENERAL, bodyOf(path), refuse)
    expect(kept.bundle).toBe(`${path}.recording`)
    expect(kept.ref).toEqual({
      clip: path,
      bundle: kept.bundle,
      streams: ['video'],
      ticked: ['video'],
      source: { kind: 'overseer', path: '/assistant', title: 'Assistant' },
    })
  })

  it('keeps a recording with no clip in the chat’s folder, each under its own name', () => {
    const store = new FakeChatAttachments()
    const { path } = store.keepFile(GENERAL, 'shot.png', BYTES, refuse)
    const first = store.keepRecording(GENERAL, bodyOf(null), refuse)
    const second = store.keepRecording(GENERAL, bodyOf(null), refuse)
    expect(dirOf(first.bundle)).toBe(dirOf(path))
    expect(first.bundle).toMatch(/\/recording-[^/]+\.recording$/)
    expect(second.bundle).not.toBe(first.bundle)
    expect(first.ref.clip).toBeNull()
  })

  it('refuses a clip this chat never kept, and a second recording of one clip', () => {
    const store = new FakeChatAttachments()
    const { path } = store.keepFile(GENERAL, 'recording-1.webm', BYTES, refuse)
    expect(() => store.keepRecording(PROJECT, bodyOf(path), refuse)).toThrow(
      `400 ${FAKE_CHAT_ATTACHMENT_REFUSED.clip(path)}`,
    )
    store.keepRecording(GENERAL, bodyOf(path), refuse)
    expect(() => store.keepRecording(GENERAL, bodyOf(path), refuse)).toThrow(
      `409 ${FAKE_CHAT_ATTACHMENT_REFUSED.kept(path)}`,
    )
  })

  it('refuses a bundle whose manifest does not check, naming why', () => {
    const store = new FakeChatAttachments()
    expect(() => store.keepRecording(GENERAL, bodyOf(null, { v: 2 }), refuse)).toThrow(/^400 /)
  })

  it('answers a kept video as digested, with its size, and its timeline as empty', () => {
    const store = new FakeChatAttachments()
    const { path } = store.keepFile(GENERAL, 'recording-1.webm', BYTES, refuse)
    expect(store.digest(GENERAL, path, refuse)).toEqual({ stage: 'ready', sizeBytes: 4 })
    expect(store.timeline(GENERAL, path, refuse)).toEqual({
      state: 'done',
      onEveryScreen: [],
      entries: [],
    })
  })

  it('answers no digest or timeline for a file another chat kept, or one never kept', () => {
    const store = new FakeChatAttachments()
    const { path } = store.keepFile(GENERAL, 'recording-1.webm', BYTES, refuse)
    const notVideo = `404 ${FAKE_CHAT_ATTACHMENT_REFUSED.notAChatVideo}`
    expect(() => store.digest(PROJECT, path, refuse)).toThrow(notVideo)
    expect(() => store.timeline(GENERAL, 'nope.webm', refuse)).toThrow(notVideo)
  })
})

function dirOf(path: string): string {
  return path.slice(0, path.lastIndexOf('/'))
}
