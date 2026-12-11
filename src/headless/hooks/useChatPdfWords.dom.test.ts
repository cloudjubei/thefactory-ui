import { act, cleanup, renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({ readChatDocumentTextOf: vi.fn() }))
vi.mock('../api/attachmentMediaApi', () => api)

import { useChatPdfWords } from './useChatPdfWords'
import type { PdfDocumentText } from '../utils/pdfDocumentTypes'

const CONTEXT = { type: 'GROUP', groupId: 'g1' } as const
const TEXT: PdfDocumentText = {
  pages: [
    { width: 612, height: 792, runs: [{ str: 'Annual', x: 1, y: 2, width: 30, height: 10 }] },
  ],
  outline: [{ title: 'Plans', level: 1, page: 1 }],
}

beforeEach(() => api.readChatDocumentTextOf.mockReset().mockResolvedValue(TEXT))
afterEach(cleanup)

describe('useChatPdfWords', () => {
  it('reads a PDF’s words once and finds in them', async () => {
    const { result } = renderHook(() => useChatPdfWords(CONTEXT, 'a.pdf', true))
    expect(result.current).toBeUndefined()
    await waitFor(() => expect(result.current).toBeDefined())
    expect(api.readChatDocumentTextOf).toHaveBeenCalledWith(CONTEXT, 'a.pdf')
    expect(await result.current!.outline()).toEqual(TEXT.outline)
    expect((await result.current!.find('annual')).map((match) => match.page)).toEqual([1])
  })

  it('reads nothing for a file that is no PDF', async () => {
    const { result } = renderHook(() => useChatPdfWords(CONTEXT, 'a.md', false))
    await act(async () => {})
    expect(result.current).toBeUndefined()
    expect(api.readChatDocumentTextOf).not.toHaveBeenCalled()
  })

  it('has no words when they cannot be read, and drops a late answer for another file', async () => {
    api.readChatDocumentTextOf.mockRejectedValueOnce(new Error('gone'))
    const failed = renderHook(() => useChatPdfWords(CONTEXT, 'gone.pdf', true))
    await act(async () => {})
    expect(failed.result.current).toBeUndefined()

    let answer!: (text: PdfDocumentText) => void
    api.readChatDocumentTextOf.mockImplementationOnce(() => new Promise((done) => (answer = done)))
    const { result, rerender } = renderHook(({ path }) => useChatPdfWords(CONTEXT, path, true), {
      initialProps: { path: 'old.pdf' },
    })
    rerender({ path: 'new.pdf' })
    await waitFor(() => expect(result.current).toBeDefined())
    await act(async () => answer({ pages: [], outline: [] }))
    expect(result.current!.pageCount).toBe(1)
  })

  it('uses the words given instead of asking, as a scene does', async () => {
    const { result } = renderHook(() => useChatPdfWords(CONTEXT, 'a.pdf', true, TEXT))
    expect(result.current?.pageCount).toBe(1)
    expect(api.readChatDocumentTextOf).not.toHaveBeenCalled()
  })
})
