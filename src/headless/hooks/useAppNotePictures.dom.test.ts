import { act, renderHook } from '@testing-library/react'
import { StrictMode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { useAppNotePictures } from './useAppNotePictures'

describe('useAppNotePictures', () => {
  it('asks once per picture and keeps what comes back', async () => {
    const getUrl = vi.fn(async (path: string) => (path === 'gone.png' ? null : `blob:${path}`))
    const hook = renderHook(({ paths }) => useAppNotePictures(paths, getUrl), {
      initialProps: { paths: ['a.png', 'gone.png'] },
    })
    await act(async () => {})
    expect(hook.result.current).toEqual({ 'a.png': 'blob:a.png' })
    hook.rerender({ paths: ['a.png', 'gone.png', 'b.png'] })
    await act(async () => {})
    expect(hook.result.current).toEqual({ 'a.png': 'blob:a.png', 'b.png': 'blob:b.png' })
    expect(getUrl).toHaveBeenCalledTimes(3)
  })

  it('asks for nothing without a way to read pictures, and survives a failed read', async () => {
    const none = renderHook(() => useAppNotePictures(['a.png'], undefined))
    expect(none.result.current).toEqual({})
    const failing = renderHook(() =>
      useAppNotePictures(['a.png'], () => Promise.reject(new Error('gone'))),
    )
    await act(async () => {})
    expect(failing.result.current).toEqual({})
  })

  it('ignores an answer after unmount', async () => {
    let resolve!: (url: string) => void
    const hook = renderHook(() =>
      useAppNotePictures(['a.png'], () => new Promise<string>((done) => (resolve = done))),
    )
    hook.unmount()
    await act(async () => resolve('blob:late'))
    expect(hook.result.current).toEqual({})
  })

  it('keeps what comes back under StrictMode, which mounts its effects twice', async () => {
    const hook = renderHook(() => useAppNotePictures(['a.png'], async (path) => `blob:${path}`), {
      wrapper: StrictMode,
    })
    await act(async () => {})
    expect(hook.result.current).toEqual({ 'a.png': 'blob:a.png' })
  })
})
