import { cleanup, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  view: { loading: true, sites: [] as unknown[] } as Record<string, unknown>,
  apiBaseUrl: 'http://localhost:7001/api/v1' as string | null,
}))

vi.mock('./useRecordingSites', () => ({
  useRecordingSites: () => ({ view: mocks.view, signIn: () => {} }),
}))
vi.mock('../api/ApiContext', () => ({
  useApi: () => ({ apiBaseUrl: mocks.apiBaseUrl }),
}))

import { useNewConnectionSources } from './useNewConnectionSources'

afterEach(cleanup)

describe('useNewConnectionSources', () => {
  it('has no sites while they are read', () => {
    mocks.view = { loading: true, sites: [] }
    const { result } = renderHook(() => useNewConnectionSources())
    expect(result.current.sites).toBeUndefined()
  })

  it('offers the sites read and Slack’s return address on this backend', () => {
    mocks.view = { loading: false, sites: [{ id: 'loom', name: 'Loom', state: 'unknown' }] }
    mocks.apiBaseUrl = 'http://localhost:7001'
    const { result } = renderHook(() => useNewConnectionSources())
    expect(result.current.sites).toEqual([{ id: 'loom', name: 'Loom' }])
    expect(result.current.slackRedirectUrl).toMatch(/^http:\/\/localhost:7001\/.+callback/)
  })
})
