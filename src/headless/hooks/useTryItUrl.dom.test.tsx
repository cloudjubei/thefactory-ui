import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({ create: vi.fn(), media: vi.fn() }))
vi.mock('../api/ApiContext', () => ({ useOptionalApi: () => ({ apiBaseUrl: 'https://backend' }) }))
vi.mock('../api/generated', () => ({ createReviewEvidenceTryItUrl: mocks.create }))
vi.mock('../api/reviewEvidenceMediaApi', () => ({ readReviewEvidenceMediaUrl: mocks.media }))
import { useTryItUrl } from './useTryItUrl'

afterEach(cleanup)

describe('useTryItUrl', () => {
  it('asks for a try-it link, never a media link, and opens it under the API base', async () => {
    mocks.create.mockResolvedValue({
      data: { url: '/try-it/t/index.html', expiresAt: '2999-01-01' },
    })
    const { result } = renderHook(() => useTryItUrl('p /', 'page'))
    await act(async () => {})
    expect(mocks.create).toHaveBeenCalledExactlyOnceWith({
      path: { projectId: 'p /', evidenceId: 'page' },
      throwOnError: true,
    })
    expect(mocks.media).not.toHaveBeenCalled()
    expect(result.current.url).toBe('https://backend/try-it/t/index.html')
  })

  it('mints no link where the page cannot be shown', async () => {
    mocks.create.mockClear()
    renderHook(() => useTryItUrl('p', undefined))
    await act(async () => {})
    expect(mocks.create).not.toHaveBeenCalled()
  })
})
