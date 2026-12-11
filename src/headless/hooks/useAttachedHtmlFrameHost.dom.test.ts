import { act, renderHook } from '@testing-library/react'
import { ATTACHED_HTML_LOCATION_TYPE } from 'thefactory-tools/constants'
import { describe, expect, it } from 'vitest'
import { attachedHtmlOnFile } from '../utils/attachedHtmlFrame'
import { useAttachedHtmlFrameHost } from './useAttachedHtmlFrameHost'

const SERVED = 'http://localhost:7001/api/v1/chat-attachments/media?file=a.html&sig=1'
const at = (url: string) => ({
  type: 'message' as const,
  data: { type: ATTACHED_HTML_LOCATION_TYPE, payload: { url } },
})

describe('useAttachedHtmlFrameHost', () => {
  it('has no frame until it reports: a note then is on the file', () => {
    const { result } = renderHook(() => useAttachedHtmlFrameHost())
    expect(result.current.frame).toBeUndefined()
    expect(result.current.host.reloadKey).toBe(0)
  })

  it('follows where the frame went, and Back to the file starts over on it', () => {
    const { result } = renderHook(() => useAttachedHtmlFrameHost())
    act(() => result.current.host.onFrameEvent(SERVED, at(SERVED)))
    expect(attachedHtmlOnFile(result.current.frame!)).toBe(true)
    act(() => result.current.host.onFrameEvent(SERVED, at('https://acme.dev/signup')))
    expect(attachedHtmlOnFile(result.current.frame!)).toBe(false)
    expect(result.current.frame?.reported).toBe('https://acme.dev/signup')
    act(() => result.current.host.reload())
    expect(result.current.frame).toBeUndefined()
    expect(result.current.host.reloadKey).toBe(1)
  })

  it('starts over when another address reports, and ignores what is no report', () => {
    const { result } = renderHook(() => useAttachedHtmlFrameHost())
    act(() => result.current.host.onFrameEvent(SERVED, at('https://acme.dev/x')))
    const before = result.current.frame
    act(() =>
      result.current.host.onFrameEvent(SERVED, { type: 'message', data: { type: 'other' } }),
    )
    expect(result.current.frame).toBe(before)
    const other = `${SERVED}&renewed=1`
    act(() => result.current.host.onFrameEvent(other, at(other)))
    expect(result.current.frame?.servedUrl).toBe(other)
    expect(attachedHtmlOnFile(result.current.frame!)).toBe(true)
  })
})
