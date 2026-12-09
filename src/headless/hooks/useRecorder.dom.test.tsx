import { act, renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { useRecorder } from './useRecorder'
import type { RecorderSink, RecorderSource } from '../utils/recorderTypes'

class ScriptedSource implements RecorderSource {
  readonly stream = 'console' as const
  sink: RecorderSink | undefined
  readonly stopped = vi.fn()
  start(sink: RecorderSink) {
    this.sink = sink
    return this.stopped
  }
}

describe('useRecorder', () => {
  it('shows the recorder’s state as it starts and stops, and hands back the streams', async () => {
    const source = new ScriptedSource()
    const hook = renderHook(() => useRecorder({ sources: [source] }))
    expect(hook.result.current.state).toBe('idle')
    await act(() => hook.result.current.start(null))
    expect(hook.result.current.state).toBe('recording')
    source.sink?.push('console', source.sink.now(), { level: 'log', text: 'hi' })
    let streams: unknown
    await act(async () => {
      streams = (await hook.result.current.stop())?.streams
    })
    expect(hook.result.current.state).toBe('idle')
    expect(streams).toEqual({ console: [expect.objectContaining({ level: 'log', text: 'hi' })] })
  })

  it('stops a recording still running when it unmounts', async () => {
    const source = new ScriptedSource()
    const hook = renderHook(() => useRecorder({ sources: [source] }))
    await act(() => hook.result.current.start(null))
    hook.unmount()
    expect(source.stopped).toHaveBeenCalled()
  })

  it('calls the latest auto-stop handler', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    try {
      const first = vi.fn()
      const latest = vi.fn()
      const hook = renderHook(
        ({ onAutoStop }) => useRecorder({ sources: [], maxClipMs: 10, onAutoStop }),
        {
          initialProps: { onAutoStop: first },
        },
      )
      hook.rerender({ onAutoStop: latest })
      await act(() => hook.result.current.start(null))
      await act(() => vi.advanceTimersByTimeAsync(10))
      expect(first).not.toHaveBeenCalled()
      expect(latest).toHaveBeenCalled()
    } finally {
      vi.useRealTimers()
    }
  })
})
