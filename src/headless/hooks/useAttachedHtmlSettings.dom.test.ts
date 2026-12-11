import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({ getUserSetting: vi.fn(), putUserSetting: vi.fn() }))
const auth = vi.hoisted(() => ({ token: 'token' as string | null }))

vi.mock('../api/generated', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../api/generated')>()),
  ...api,
}))
vi.mock('../api/AuthContext', () => ({ useAuth: () => auth }))

import {
  readAttachedHtmlSettings,
  useAttachedHtmlSettings,
  writeAttachedHtmlSettings,
} from './useAttachedHtmlSettings'

beforeEach(() => {
  auth.token = 'token'
  api.getUserSetting.mockReset()
  api.putUserSetting.mockReset()
  api.putUserSetting.mockResolvedValue({ data: {} })
})

describe('reading and writing the setting', () => {
  it('reads it on unless stored off, and writes it under its key', async () => {
    api.getUserSetting.mockResolvedValue({ data: { value: { runScripts: false } } })
    expect(await readAttachedHtmlSettings()).toEqual({ runScripts: false })
    expect(api.getUserSetting).toHaveBeenCalledWith({
      path: { key: 'attached-html' },
      throwOnError: true,
    })
    api.getUserSetting.mockResolvedValue({ data: { value: null } })
    expect(await readAttachedHtmlSettings()).toEqual({ runScripts: true })
    await writeAttachedHtmlSettings({ runScripts: true })
    expect(api.putUserSetting).toHaveBeenCalledWith({
      path: { key: 'attached-html' },
      body: { value: { runScripts: true } },
      throwOnError: true,
    })
  })
})

describe('useAttachedHtmlSettings', () => {
  it('is unknown (on) until read, then the stored value, with its label', async () => {
    api.getUserSetting.mockResolvedValue({ data: { value: { runScripts: false } } })
    const { result } = renderHook(() => useAttachedHtmlSettings())
    expect(result.current.runScripts).toBeNull()
    expect(result.current.label).toBe('Run scripts in attached HTML files')
    await waitFor(() => expect(result.current.runScripts).toBe(false))
  })

  it('changes at once and goes back when the write fails', async () => {
    api.getUserSetting.mockResolvedValue({ data: { value: null } })
    const { result } = renderHook(() => useAttachedHtmlSettings())
    await waitFor(() => expect(result.current.runScripts).toBe(true))
    api.putUserSetting.mockRejectedValueOnce('offline')
    await act(() => result.current.setRunScripts(false))
    expect(result.current.runScripts).toBe(true)
    expect(result.current.saveError?.message).toBe('offline')
    await act(() => result.current.setRunScripts(false))
    expect(result.current.runScripts).toBe(false)
    expect(result.current.saveError).toBeNull()
  })

  it('reads nothing until signed in, and says the read failed instead of showing on', async () => {
    auth.token = null
    renderHook(() => useAttachedHtmlSettings())
    expect(api.getUserSetting).not.toHaveBeenCalled()
    auth.token = 'token'
    api.getUserSetting.mockRejectedValue(new Error('offline'))
    const { result, unmount } = renderHook(() => useAttachedHtmlSettings())
    await waitFor(() => expect(result.current.readError?.message).toBe('offline'))
    expect(result.current.runScripts).toBeNull()
    unmount()
  })

  it('reads again for another account and shows its value, not the last one’s', async () => {
    api.getUserSetting.mockResolvedValue({ data: { value: { runScripts: false } } })
    const { result, rerender } = renderHook(() => useAttachedHtmlSettings())
    await waitFor(() => expect(result.current.runScripts).toBe(false))
    api.getUserSetting.mockResolvedValue({ data: { value: null } })
    auth.token = 'other'
    rerender()
    expect(result.current.runScripts).toBeNull()
    await waitFor(() => expect(result.current.runScripts).toBe(true))
    expect(api.getUserSetting).toHaveBeenCalledTimes(2)
  })

  it('keeps a change made while the read is on its way', async () => {
    let answer: (value: unknown) => void = () => undefined
    api.getUserSetting.mockReturnValue(new Promise((resolve) => (answer = resolve)))
    const { result } = renderHook(() => useAttachedHtmlSettings())
    await act(() => result.current.setRunScripts(false))
    await act(async () => answer({ data: { value: null } }))
    expect(result.current.runScripts).toBe(false)
    expect(result.current.readError).toBeNull()
  })
})
