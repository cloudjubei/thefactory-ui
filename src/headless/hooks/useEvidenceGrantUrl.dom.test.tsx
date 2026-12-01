import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({ mint: vi.fn(), base: 'https://backend/' }))
vi.mock('../api/ApiContext', () => ({ useOptionalApi: () => ({ apiBaseUrl: mocks.base }) }))
import { useEvidenceGrantUrl } from './useEvidenceGrantUrl'

const mint = (projectId: string, evidenceId: string) => mocks.mint(projectId, evidenceId)

beforeEach(() => {
  vi.useFakeTimers()
  mocks.mint.mockReset().mockImplementation(async () => ({
    url: '/grant/token/index.html',
    expiresAt: new Date(Date.now() + 120_000).toISOString(),
  }))
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('useEvidenceGrantUrl', () => {
  it('makes a server-relative link absolute against the API base, once', async () => {
    const { result } = renderHook(() => useEvidenceGrantUrl('p', 'e', mint))
    expect(result.current.loading).toBe(true)
    await act(async () => {})
    expect(result.current).toMatchObject({
      url: 'https://backend/grant/token/index.html',
      loading: false,
      error: false,
    })
  })

  it('keeps an absolute link as given', async () => {
    mocks.mint.mockResolvedValueOnce({ url: 'https://cdn/x', expiresAt: '2999-01-01' })
    const { result } = renderHook(() => useEvidenceGrantUrl('p', 'e', mint))
    await act(async () => {})
    expect(result.current.url).toBe('https://cdn/x')
  })

  it('renews 30 seconds before the link expires', async () => {
    renderHook(() => useEvidenceGrantUrl('p', 'e', mint))
    await act(async () => {})
    await act(() => vi.advanceTimersByTimeAsync(89_000))
    expect(mocks.mint).toHaveBeenCalledTimes(1)
    await act(() => vi.advanceTimersByTimeAsync(1_000))
    expect(mocks.mint).toHaveBeenCalledTimes(2)
  })

  it('retries at once on retry(), without waiting the 30 seconds', async () => {
    mocks.mint.mockRejectedValueOnce(new Error('offline'))
    const { result } = renderHook(() => useEvidenceGrantUrl('p', 'e', mint))
    await act(async () => {})
    expect(result.current.error).toBe(true)
    act(() => result.current.retry())
    expect(result.current).toMatchObject({ loading: true, error: false })
    await act(async () => {})
    expect(mocks.mint).toHaveBeenCalledTimes(2)
    expect(result.current.url).toBe('https://backend/grant/token/index.html')
    await act(() => vi.advanceTimersByTimeAsync(30_000))
    expect(mocks.mint).toHaveBeenCalledTimes(2)
  })

  it('mints nothing and is not loading without an evidence id', async () => {
    const { result } = renderHook(() => useEvidenceGrantUrl('p', undefined, mint))
    await act(() => vi.advanceTimersByTimeAsync(60_000))
    expect(mocks.mint).not.toHaveBeenCalled()
    expect(result.current).toMatchObject({ url: undefined, loading: false, error: false })
  })
})
