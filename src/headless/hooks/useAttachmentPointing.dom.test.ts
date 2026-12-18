import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { getChatContextKey } from 'thefactory-tools/utils'

const api = vi.hoisted(() => ({ readChatAttachmentMedia: vi.fn() }))
vi.mock('../api/attachmentMediaApi', () => api)
const app = vi.hoisted(() => ({ current: undefined as { apiBaseUrl: string } | undefined }))
vi.mock('../api/ApiContext', () => ({ useOptionalApi: () => app.current }))

import { useAttachmentPointing, type UseAttachmentPointingOptions } from './useAttachmentPointing'
import { APP_NOTE_CHANGED_EVENT, APP_NOTE_FLASH_MS } from '../utils/appNotesConstants'
import type { AppNote, AppNoteSocket } from '../utils/appNotesTypes'
import { attachedHtmlFrameStart, nextAttachedHtmlFrame } from '../utils/attachedHtmlFrame'
import { attachmentFileOf } from '../utils/attachmentPointing'
import { sentNoteFileNotes, sentNoteOpening } from '../utils/sentNoteOpening'
import {
  REMOTE_BROWSER_AGENT_CLEAR_MS,
  REMOTE_BROWSER_EVENT,
} from '../utils/remoteBrowserConstants'

const CONTEXT = { type: 'GROUP', groupId: 'g1' } as const
const KEY = getChatContextKey(CONTEXT)
const PDF = '.factory/attachments/c/pricing-spec.pdf'
const MEDIA = {
  url: '/media?sig=1',
  expiresAt: '2999-01-01T00:00:00.000Z',
  pages: [{ width: 612, height: 792 }],
}
const area = (page: number) => ({
  kind: 'area' as const,
  page,
  rect: { x: 1, y: 2, width: 3, height: 4, space: 'page-pt' as const },
})
const AGENT: AppNote = {
  id: 'agent-1',
  projectId: '',
  comment: '$144 here',
  author: 'agent',
  targets: [area(3)],
  source: { kind: 'attachment', file: PDF, media: 'document' },
}

function fakeSocket() {
  const handlers = new Map<string, Set<(data: unknown) => void>>()
  const socket: AppNoteSocket = {
    on: <T>(event: string, handler: (data: T) => void) => {
      const set = handlers.get(event) ?? new Set()
      set.add(handler as (data: unknown) => void)
      handlers.set(event, set)
      return () => set.delete(handler as (data: unknown) => void)
    },
  }
  const emit = (event: string, data: unknown) =>
    act(() => handlers.get(event)?.forEach((handler) => handler(data)))
  return { socket, emit }
}

function setup(overrides: Partial<UseAttachmentPointingOptions> = {}) {
  const onChangeNotes = vi.fn()
  const ws = fakeSocket()
  const options: UseAttachmentPointingOptions = {
    attachment: attachmentFileOf(PDF)!,
    context: CONTEXT,
    projectId: '',
    notes: [],
    onChangeNotes,
    pointing: true,
    socket: ws.socket,
    fixedMedia: MEDIA,
    ...overrides,
  }
  const hook = renderHook((props: UseAttachmentPointingOptions) => useAttachmentPointing(props), {
    initialProps: options,
  })
  return { ...hook, onChangeNotes, ws, options }
}

beforeEach(() => {
  api.readChatAttachmentMedia.mockReset()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('useAttachmentPointing', () => {
  it('starts pointing with the file’s first mode, its modes, hint and title', () => {
    const { result } = setup()
    expect(result.current.mode).toBe('mark')
    expect(result.current.modes.map((mode) => mode.value)).toEqual(['browse', 'mark', 'capture'])
    expect(result.current.hint).toBe('Mark: drag across an area of a page')
    expect(result.current.title).toBe('Pointing at pricing-spec.pdf')
    expect(result.current.adapter?.space).toBe('page-pt')
    expect(result.current.media).toEqual({ status: 'ready', media: MEDIA })
  })

  it('only shows the file until Point at it, then points without moving', () => {
    const { result, rerender, options } = setup({ pointing: false })
    expect(result.current.mode).toBe('browse')
    rerender({ ...options, pointing: true })
    expect(result.current.mode).toBe('mark')
    act(() => result.current.setMode('pick'))
    expect(result.current.mode).toBe('mark')
    act(() => result.current.setMode('capture'))
    expect(result.current.mode).toBe('capture')
  })

  it('only shows the file again once Point at it is off, dropping a held note', () => {
    const { result, rerender, options } = setup()
    act(() => result.current.startDraft(area(2)))
    expect(result.current.draft).not.toBeNull()
    rerender({ ...options, pointing: false })
    expect(result.current.mode).toBe('browse')
    expect(result.current.draft).toBeNull()
    rerender({ ...options, pointing: true })
    expect(result.current.mode).toBe('mark')
  })

  it('gives the file’s address on the backend the app talks to', async () => {
    app.current = { apiBaseUrl: 'https://backend.test' }
    api.readChatAttachmentMedia.mockResolvedValueOnce(MEDIA)
    const { result } = setup({ fixedMedia: undefined })
    await waitFor(() =>
      expect(result.current.media).toEqual({
        status: 'ready',
        media: { ...MEDIA, url: 'https://backend.test/media?sig=1' },
      }),
    )
    app.current = undefined
  })

  it('asks the backend for the file’s address, and says when it could not', async () => {
    api.readChatAttachmentMedia.mockResolvedValueOnce(MEDIA)
    const { result } = setup({ fixedMedia: undefined })
    expect(result.current.media).toEqual({ status: 'loading' })
    await waitFor(() => expect(result.current.media).toEqual({ status: 'ready', media: MEDIA }))
    expect(api.readChatAttachmentMedia).toHaveBeenCalledWith(CONTEXT, PDF)
    api.readChatAttachmentMedia.mockRejectedValueOnce(new Error('gone'))
    const failed = setup({
      fixedMedia: undefined,
      attachment: attachmentFileOf('.factory/attachments/c/b.pdf')!,
    })
    await waitFor(() =>
      expect(failed.result.current.media).toEqual({ status: 'failed', error: 'gone' }),
    )
    api.readChatAttachmentMedia.mockRejectedValueOnce('down')
    const plain = setup({
      fixedMedia: undefined,
      attachment: attachmentFileOf('.factory/attachments/c/c.pdf')!,
    })
    await waitFor(() =>
      expect(plain.result.current.media).toEqual({ status: 'failed', error: 'down' }),
    )
  })

  it('holds a mark for its comment, then keeps it as a composer note on the file', () => {
    const elsewhere: AppNote = {
      id: 'x',
      projectId: 'p',
      comment: '',
      targets: [{ kind: 'element', selector: '#a', outerHtml: '<a/>' }],
    }
    const { result, onChangeNotes } = setup({ notes: [elsewhere] })
    act(() => result.current.startDraft(area(2)))
    expect(result.current.draft).toEqual({ target: area(2), title: 'Mark 2' })
    act(() => result.current.addNote('Annual $120 here', '.factory/attachments/c/note.png'))
    const [kept, made] = onChangeNotes.mock.calls[0]![0] as AppNote[]
    expect(kept).toBe(elsewhere)
    expect(made).toMatchObject({
      comment: 'Annual $120 here',
      targets: [area(2)],
      source: { kind: 'attachment', file: PDF, media: 'document', title: 'pricing-spec.pdf' },
      kind: 'mark',
      screenshotFile: '.factory/attachments/c/note.png',
    })
    expect(result.current.draft).toBeNull()
    act(() => result.current.addNote('nothing held'))
    expect(onChangeNotes).toHaveBeenCalledTimes(1)
  })

  it('makes a capture a Capture, a pick of lines a Mark, and drops a draft on Cancel or a new mode', () => {
    const { result, onChangeNotes } = setup({
      attachment: attachmentFileOf('.factory/attachments/c/a.ts')!,
    })
    expect(result.current.mode).toBe('pick')
    act(() => result.current.startDraft({ kind: 'lines', startLine: 2, endLine: 3 }))
    expect(result.current.draft?.title).toBe('Mark 1')
    act(() => result.current.cancelDraft())
    expect(result.current.draft).toBeNull()
    act(() => result.current.setMode('capture'))
    act(() => result.current.startDraft({ kind: 'lines', startLine: 1, endLine: 9 }))
    expect(result.current.draft?.title).toBe('Capture 1')
    act(() => result.current.setMode('browse'))
    expect(result.current.draft).toBeNull()
    act(() => result.current.startDraft({ kind: 'lines', startLine: 1, endLine: 1 }, 'capture'))
    act(() => result.current.addNote(''))
    expect((onChangeNotes.mock.calls[0]![0] as AppNote[])[0]?.kind).toBe('capture')
  })

  it('points where an HTML file went once its frame left the file, and back on it again', () => {
    const SERVED = 'http://localhost:7001/api/v1/chat-attachments/media?file=a&sig=1'
    const location = (url: string) => ({
      type: 'message' as const,
      data: { type: 'overseer:attachment.location', payload: { url } },
    })
    const onFile = nextAttachedHtmlFrame(attachedHtmlFrameStart(SERVED), location(SERVED))
    const left = nextAttachedHtmlFrame(onFile, location('https://acme.dev/'))
    const HTML = '.factory/attachments/c/welcome-v2.html'
    const onIt: AppNote = {
      id: 'on-it',
      projectId: '',
      comment: 'Hero',
      targets: [{ kind: 'element', selector: '#h', outerHtml: '<h1/>' }],
      source: { kind: 'attachment', file: HTML, media: 'html' },
    }
    const { result, onChangeNotes, rerender, options } = setup({
      attachment: attachmentFileOf(HTML)!,
      frame: onFile,
      notes: [onIt],
    })
    expect(result.current.title).toBe('Pointing at welcome-v2.html')
    expect(result.current.left).toBeNull()
    expect(result.current.notes.drawn.map((note) => note.id)).toEqual(['on-it'])
    rerender({ ...options, frame: left })
    expect(result.current.notes.drawn).toEqual([])
    expect(result.current.notes.mine.map((row) => row.id)).toEqual(['on-it'])
    expect(result.current.title).toBe('Pointing at acme.dev')
    expect(result.current.left).toMatchObject({
      caption: 'Left the file · now acme.dev',
      where: 'Website · left welcome-v2.html',
    })
    expect(result.current.modes.map((mode) => mode.value)).toEqual(['browse', 'mark', 'capture'])
    expect(result.current.mode).toBe('mark')
    expect(result.current.left?.openHere).toEqual({
      label: 'Open here in the in-app browser',
      url: 'https://acme.dev/',
    })
    act(() => result.current.setMode('pick'))
    expect(result.current.mode).toBe('mark')
    act(() =>
      result.current.startDraft({
        kind: 'area',
        rect: { x: 0, y: 0, width: 5, height: 5, space: 'app-viewport' },
      }),
    )
    expect(result.current.draft?.title).toBe('Mark 2')
    act(() => result.current.addNote('Try it free'))
    expect((onChangeNotes.mock.calls[0]![0] as AppNote[])[1]).toMatchObject({
      source: { kind: 'website', url: 'https://acme.dev/' },
      kind: 'mark',
    })
    rerender({ ...options, frame: onFile })
    expect(result.current.left).toBeNull()
    expect(result.current.mode).toBe('pick')
    expect(result.current.modes.map((mode) => mode.value)).toContain('pick')
    expect(result.current.notes.drawn.map((note) => note.id)).toEqual(['on-it'])
  })

  it('lists the notes already sent on the file apart, while pointing at it again', () => {
    const earlier = {
      rows: [],
      drawn: [{ ...AGENT, id: 'earlier:m0:agent-1' }],
    }
    const { result } = setup({ earlier })
    expect(result.current.notes.earlier).toBe(earlier)
    expect(result.current.notes.drawn.map((note) => note.id)).toEqual([])
  })

  it('puts the page a recording showed on a moment marked on it', () => {
    const VIDEO = '.factory/attachments/c/browser-recording.webm'
    const attachment = {
      ...attachmentFileOf(VIDEO)!,
      pagesVisited: [
        { timeSec: 0, url: 'https://acme.com/', title: 'Home' },
        { timeSec: 31, url: 'https://acme.com/pricing', title: 'Pricing' },
      ],
    }
    const { result, onChangeNotes } = setup({
      attachment,
      fixedMedia: { url: '/v', expiresAt: '2999-01-01T00:00:00.000Z' },
    })
    act(() => result.current.startDraft({ kind: 'moment', timeSec: 41 }))
    act(() => result.current.addNote('Price differs'))
    expect((onChangeNotes.mock.calls[0]![0] as AppNote[])[0]?.targets).toEqual([
      { kind: 'moment', timeSec: 41, page: { url: 'https://acme.com/pricing', title: 'Pricing' } },
    ])
  })

  it('takes a sent recording’s pages from the backend’s answer, for its strip and its moments', () => {
    const VIDEO = '.factory/attachments/c/browser-recording.webm'
    const pagesVisited = [
      { timeSec: 0, url: 'https://acme.com/', title: 'Home' },
      { timeSec: 31, url: 'https://acme.com/pricing', title: 'Pricing' },
    ]
    const { result, onChangeNotes } = setup({
      attachment: attachmentFileOf(VIDEO)!,
      fixedMedia: { url: '/v', expiresAt: '2999-01-01T00:00:00.000Z', pagesVisited },
    })
    expect(result.current.attachment.pagesVisited).toEqual(pagesVisited)
    act(() => result.current.startDraft({ kind: 'moment', timeSec: 41 }))
    act(() => result.current.addNote('Price differs'))
    expect((onChangeNotes.mock.calls[0]![0] as AppNote[])[0]?.targets).toEqual([
      { kind: 'moment', timeSec: 41, page: { url: 'https://acme.com/pricing', title: 'Pricing' } },
    ])
  })

  it('keeps the pages a recording made here already gave its file', () => {
    const VIDEO = '.factory/attachments/c/browser-recording.webm'
    const known = [{ timeSec: 0, url: 'https://acme.com/', title: 'Home' }]
    const { result } = setup({
      attachment: { ...attachmentFileOf(VIDEO)!, pagesVisited: known },
      fixedMedia: {
        url: '/v',
        expiresAt: '2999-01-01T00:00:00.000Z',
        pagesVisited: [{ timeSec: 0, url: 'https://other.com/' }],
      },
    })
    expect(result.current.attachment.pagesVisited).toEqual(known)
  })

  it('lists the file’s notes, the agent’s live, and goes to a note it shows, flashing it', () => {
    vi.useFakeTimers()
    const mine: AppNote = { ...AGENT, id: 'mine', author: 'person', targets: [area(2)] }
    const { result, ws } = setup({ notes: [mine], agentReplies: [[AGENT]] })
    expect(result.current.notes.mine.map((row) => row.id)).toEqual(['mine'])
    expect(result.current.notes.agent.map((row) => row.id)).toEqual(['agent-1'])
    act(() => result.current.showNote('mine'))
    expect(result.current.place).toEqual({ page: 2 })
    expect(result.current.flashNoteId).toBe('mine')
    expect(result.current.shownNoteId).toBe('mine')
    act(() => vi.advanceTimersByTime(APP_NOTE_FLASH_MS))
    expect(result.current.flashNoteId).toBeNull()
    expect(result.current.shownNoteId).toBe('mine')
    ws.emit(APP_NOTE_CHANGED_EVENT, { chatKey: KEY, action: 'shown', note: AGENT })
    expect(result.current.place).toEqual({ page: 3 })
    expect(result.current.flashNoteId).toBe('agent-1')
    act(() => result.current.showNote('nope'))
    expect(result.current.flashNoteId).toBe('agent-1')
    expect(result.current.shownNoteId).toBe('agent-1')
    act(() => result.current.onLinkNote('mine'))
    expect(result.current.linkedNoteId).toBe('mine')
  })

  it('draws only a sent message’s notes with its numbers, and flashes one of them, the composer untouched', () => {
    vi.useFakeTimers()
    const draft: AppNote = { ...AGENT, id: 'draft', author: undefined, targets: [area(1)] }
    const sent: AppNote = { ...AGENT, id: 'sent', author: undefined, targets: [area(2)] }
    const first: AppNote = { ...sent, id: 'first', targets: [area(3)] }
    const opening = sentNoteOpening({ role: 'user', appNotes: [first, sent] }, 'sent', '10:42')!
    const { result, onChangeNotes } = setup({
      notes: [draft],
      agentReplies: [[AGENT]],
      messageNotes: sentNoteFileNotes(opening),
    })
    expect(result.current.notes.drawn.map((note) => note.id)).toEqual(['first', 'sent'])
    expect(result.current.notes.agent).toEqual([])
    expect(result.current.notes.mine.map((row) => [row.id, row.number])).toEqual([
      ['first', 1],
      ['sent', 2],
    ])
    act(() => result.current.showNote('sent'))
    expect(result.current.place).toEqual({ page: 2 })
    expect(result.current.flashNoteId).toBe('sent')
    act(() => result.current.showNote('draft'))
    expect(result.current.flashNoteId).toBe('sent')
    expect(onChangeNotes).not.toHaveBeenCalled()
  })

  it('numbers the agent’s notes in their own reply, a live one as the reply being written', () => {
    const other: AppNote = { ...AGENT, id: 'agent-0' }
    const { result, ws } = setup({ agentReplies: [[other], [AGENT]] })
    expect(result.current.notes.agent.map((row) => [row.id, row.number])).toEqual([
      ['agent-0', 1],
      ['agent-1', 1],
    ])
    ws.emit(APP_NOTE_CHANGED_EVENT, {
      chatKey: KEY,
      action: 'added',
      note: { ...AGENT, id: 'agent-2' },
    })
    expect(result.current.notes.agent.map((row) => [row.id, row.number])).toEqual([
      ['agent-0', 1],
      ['agent-1', 1],
      ['agent-2', 1],
    ])
  })

  it('follows what the agent does on this file, and nothing on others', () => {
    vi.useFakeTimers()
    const { result, ws } = setup()
    const activity = {
      file: PDF,
      action: 'marking',
      phase: 'start',
      rect: { x: 1, y: 1, width: 2, height: 2, page: 4 },
    }
    ws.emit(REMOTE_BROWSER_EVENT.agentActivity, { chatKey: 'other', activity })
    ws.emit(REMOTE_BROWSER_EVENT.agentActivity, {
      chatKey: KEY,
      activity: { ...activity, file: 'b.pdf' },
    })
    expect(result.current.agentActivity).toBeNull()
    ws.emit(REMOTE_BROWSER_EVENT.agentActivity, { chatKey: KEY, activity })
    expect(result.current.agentActivity).toEqual(activity)
    expect(result.current.place).toEqual({ page: 4 })
    ws.emit(REMOTE_BROWSER_EVENT.agentActivity, {
      chatKey: KEY,
      activity: {
        file: PDF,
        action: 'looking',
        phase: 'start',
        lines: { startLine: 7, endLine: 9 },
        rect: { x: 0, y: 0, width: 1, height: 1, timeSec: 3 },
      },
    })
    expect(result.current.place).toEqual({ page: 4, timeSec: 3, line: 7 })
    ws.emit(REMOTE_BROWSER_EVENT.agentActivity, {
      chatKey: KEY,
      activity: { ...activity, phase: 'end' },
    })
    expect(result.current.agentActivity).not.toBeNull()
    act(() => vi.advanceTimersByTime(REMOTE_BROWSER_AGENT_CLEAR_MS))
    expect(result.current.agentActivity).toBeNull()
    ws.emit(REMOTE_BROWSER_EVENT.agentActivity, {
      chatKey: KEY,
      activity: { file: PDF, action: 'reading', phase: 'start' },
    })
    expect(result.current.place).toEqual({ page: 4, timeSec: 3, line: 7 })
  })
})
