import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ChatDraftStore } from '../utils/chatDraftStore'
import type { AppNote } from '../utils/appNotesTypes'

const chats = vi.hoisted(() => ({ value: {} as Record<string, unknown> }))
vi.mock('../contexts/createChatsContext', () => ({ useChats: () => chats.value }))

import { useChatComposer } from './useChatComposer'

const CONTEXT = { type: 'GENERAL' } as const
const NOTE: AppNote = {
  id: 'n1',
  projectId: '',
  comment: 'Here',
  targets: [{ kind: 'moment', timeSec: 50 }],
  source: { kind: 'attachment', file: '.factory/attachments/c/run.mp4', media: 'video' },
}

function setup(send: unknown) {
  const store = new ChatDraftStore()
  const key = 'general'
  chats.value = {
    getDraftState: () => store.get(key),
    updateDraftState: (_: unknown, fn: Parameters<ChatDraftStore['update']>[1]) =>
      store.update(key, fn),
    subscribeDraft: (_: unknown, listener: () => void) => store.subscribe(key, listener),
    sendMessage: send,
    getChat: () => undefined,
    attachmentUploads: { forChat: () => ({ items: [] }) },
  }
  return renderHook(() => useChatComposer(CONTEXT))
}

beforeEach(() => {
  chats.value = {}
})

describe('useChatComposer and refused notes', () => {
  it('keeps the notes and says why when the backend refuses one, until the notes change', async () => {
    const send = vi.fn(
      async (
        _ctx: unknown,
        _text: unknown,
        _files: unknown,
        options: { onAppNoteRefused?: (reason: string) => void },
      ) => {
        options.onAppNoteRefused?.('Note 1: run.mp4 is 0:42 long; there is nothing at 0:50.')
        return false
      },
    )
    const { result } = setup(send)
    act(() => result.current.setAppNotes([NOTE]))
    await act(async () => {
      await result.current.send('')
    })
    expect(send.mock.calls[0]![3]).toMatchObject({ appNotes: [NOTE] })
    expect(result.current.noteRefusal).toBe(
      'Note 1: run.mp4 is 0:42 long; there is nothing at 0:50.',
    )
    expect(result.current.appNotes).toEqual([NOTE])
    act(() => result.current.setAppNotes([]))
    expect(result.current.noteRefusal).toBeNull()
  })

  it('has no refusal after a send that went through', async () => {
    const { result } = setup(vi.fn(async () => true))
    act(() => result.current.setAppNotes([NOTE]))
    await act(async () => {
      await result.current.send('Look')
    })
    expect(result.current.noteRefusal).toBeNull()
    expect(result.current.appNotes).toEqual([])
  })
})
