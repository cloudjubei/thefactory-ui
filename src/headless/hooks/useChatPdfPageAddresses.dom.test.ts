import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({ readChatAttachmentMedia: vi.fn() }))
vi.mock('../api/attachmentMediaApi', () => api)

import { useChatPdfPageAddresses } from './useChatPdfPageAddresses'
import {
  CHAT_PDF_PAGE_HOLD_MIN_MS,
  CHAT_PDF_PAGE_RENEW_MS,
} from '../utils/attachmentPointingConstants'

const CONTEXT = { type: 'GENERAL', timestamp: '1' } as const
const BASE = 'https://backend.test'

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  api.readChatAttachmentMedia
    .mockReset()
    .mockImplementation(async (_context: unknown, path: string) => ({
      url: `/media?file=${path}&sig=1`,
      expiresAt: new Date(Date.now() + 10 * 60_000).toISOString(),
    }))
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('useChatPdfPageAddresses', () => {
  it('asks once per PDF and then gives each page’s signed picture on the backend', async () => {
    const { result } = renderHook(() => useChatPdfPageAddresses(CONTEXT, BASE))
    expect(result.current('a.pdf', 1)).toBeUndefined()
    expect(result.current('a.pdf', 1)).toBeUndefined()
    await act(async () => {})
    expect(result.current('a.pdf', 1)).toEqual({
      uri: 'https://backend.test/media?file=a.pdf&sig=1&page=1',
    })
    expect(result.current('a.pdf', 2)?.uri).toMatch(/page=2$/)
    expect(api.readChatAttachmentMedia).toHaveBeenCalledTimes(1)
    expect(api.readChatAttachmentMedia).toHaveBeenCalledWith(CONTEXT, 'a.pdf')
  })

  it('asks again once the address is about to run out', async () => {
    const { result } = renderHook(() => useChatPdfPageAddresses(CONTEXT, BASE))
    result.current('a.pdf', 1)
    await act(async () => {})
    await act(() => vi.advanceTimersByTimeAsync(10 * 60_000 - CHAT_PDF_PAGE_RENEW_MS + 1))
    result.current('a.pdf', 1)
    await act(async () => {})
    expect(api.readChatAttachmentMedia).toHaveBeenCalledTimes(2)
  })

  it('never asks over and over where the device’s clock runs ahead of the backend’s', async () => {
    api.readChatAttachmentMedia.mockImplementation(async (_context: unknown, path: string) => ({
      url: `/media?file=${path}&sig=1`,
      expiresAt: new Date(Date.now() - 5 * 60_000).toISOString(),
    }))
    const { result } = renderHook(() => useChatPdfPageAddresses(CONTEXT, BASE))
    result.current('a.pdf', 1)
    await act(async () => {})
    for (let turn = 0; turn < 5; turn += 1) {
      expect(result.current('a.pdf', 1)?.uri).toMatch(/page=1$/)
      await act(async () => {})
    }
    expect(api.readChatAttachmentMedia).toHaveBeenCalledTimes(1)
    await act(() =>
      vi.advanceTimersByTimeAsync(CHAT_PDF_PAGE_HOLD_MIN_MS - CHAT_PDF_PAGE_RENEW_MS + 1),
    )
    result.current('a.pdf', 1)
    await act(async () => {})
    expect(api.readChatAttachmentMedia).toHaveBeenCalledTimes(2)
  })

  it('gives nothing for a file it cannot sign, without asking over and over', async () => {
    api.readChatAttachmentMedia.mockRejectedValue(new Error('gone'))
    const { result } = renderHook(() => useChatPdfPageAddresses(CONTEXT, BASE))
    result.current('gone.pdf', 1)
    await act(async () => {})
    expect(result.current('gone.pdf', 1)).toBeUndefined()
    expect(api.readChatAttachmentMedia).toHaveBeenCalledTimes(1)
  })

  it('starts over in another chat', async () => {
    const { result, rerender } = renderHook(
      ({ context }) => useChatPdfPageAddresses(context, BASE),
      { initialProps: { context: CONTEXT as { type: 'GENERAL'; timestamp: string } } },
    )
    result.current('a.pdf', 1)
    await act(async () => {})
    rerender({ context: { type: 'GENERAL', timestamp: '2' } })
    expect(result.current('a.pdf', 1)).toBeUndefined()
  })
})
