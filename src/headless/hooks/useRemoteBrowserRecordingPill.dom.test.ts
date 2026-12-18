import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { REMOTE_BROWSER_RECORDING_IDLE } from '../utils/remoteBrowserConstants'
import type { RemoteBrowserRecording } from '../utils/remoteBrowserTypes'
import { useRemoteBrowserRecordingPill } from './useRemoteBrowserRecordingPill'

const START = Date.parse('2026-12-12T14:02:00.000Z')

afterEach(() => {
  vi.useRealTimers()
})

describe('useRemoteBrowserRecordingPill', () => {
  it('moves the timer chip’s clock while recording, and shows none otherwise', () => {
    vi.useFakeTimers({ now: START + 1_000 })
    const recording: RemoteBrowserRecording = {
      ...REMOTE_BROWSER_RECORDING_IDLE,
      phase: 'recording',
      sessionId: 's',
      startedAtMs: START,
    }
    const { result, rerender } = renderHook(({ on }) => useRemoteBrowserRecordingPill(on), {
      initialProps: { on: recording },
    })
    expect(result.current?.elapsed).toBe('0:01')
    act(() => {
      vi.advanceTimersByTime(2_000)
    })
    expect(result.current?.elapsed).toBe('0:03')
    rerender({ on: REMOTE_BROWSER_RECORDING_IDLE })
    expect(result.current).toBeNull()
  })
})
