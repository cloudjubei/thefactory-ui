import { renderHook, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useFilePreviewUrl } from './useFilePreviewUrl'

afterEach(() => {
  vi.restoreAllMocks()
})

describe('useFilePreviewUrl', () => {
  it('reads nothing until wanted, nor without the host’s reader', () => {
    const read = vi.fn(async () => 'https://files.test/a.pdf')
    const unwanted = renderHook(() => useFilePreviewUrl('a.pdf', false, read))
    expect(unwanted.result.current).toBeNull()
    expect(read).not.toHaveBeenCalled()
    const unread = renderHook(() => useFilePreviewUrl('a.pdf', true, undefined))
    expect(unread.result.current).toBeNull()
  })

  it('gives the address once read, and nothing when the host has none or fails', async () => {
    const { result } = renderHook(() =>
      useFilePreviewUrl('a.pdf', true, async () => 'https://files.test/a.pdf'),
    )
    await waitFor(() => expect(result.current).toBe('https://files.test/a.pdf'))
    const none = renderHook(() => useFilePreviewUrl('b.pdf', true, async () => null))
    const failed = renderHook(() =>
      useFilePreviewUrl('c.pdf', true, () => Promise.reject(new Error('gone'))),
    )
    await Promise.resolve()
    expect(none.result.current).toBeNull()
    expect(failed.result.current).toBeNull()
  })

  it('lets a blob address go when the file goes, or when it comes after', async () => {
    const revoke = vi.fn()
    vi.stubGlobal('URL', { ...URL, revokeObjectURL: revoke })
    const shown = renderHook(() => useFilePreviewUrl('a.png', true, async () => 'blob:shown'))
    await waitFor(() => expect(shown.result.current).toBe('blob:shown'))
    shown.unmount()
    expect(revoke).toHaveBeenCalledWith('blob:shown')
    let answer: (url: string) => void = () => {}
    const late = renderHook(() =>
      useFilePreviewUrl('b.png', true, () => new Promise<string>((done) => (answer = done))),
    )
    late.unmount()
    answer('blob:late')
    await waitFor(() => expect(revoke).toHaveBeenCalledWith('blob:late'))
    vi.unstubAllGlobals()
  })
})
