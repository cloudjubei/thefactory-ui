import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { RECORDING_REDACTED } from 'thefactory-tools/constants'
import { RecordingStreamCollector } from 'thefactory-tools/utils'
import { Recorder } from './Recorder'
import type {
  ClipRecorderPlatform,
  RecorderSink,
  RecorderSource,
  RecordingMediaHost,
} from '../utils/recorderTypes'

let clock = 0
const now = () => clock

class FakeMediaRecorder {
  state: 'inactive' | 'recording' = 'inactive'
  ondataavailable: ((event: { data: Blob }) => void) | null = null
  onstop: (() => void) | null = null
  start() {
    this.state = 'recording'
  }
  stop() {
    this.state = 'inactive'
    this.ondataavailable?.({ data: new Blob(['clip']) })
    this.onstop?.()
  }
}

const clipPlatform: ClipRecorderPlatform = {
  isTypeSupported: () => true,
  create: () => new FakeMediaRecorder() as unknown as MediaRecorder,
}

function fakeStream() {
  const endedListeners: (() => void)[] = []
  const track = {
    stop: vi.fn(),
    addEventListener: (_type: string, listener: () => void) => endedListeners.push(listener),
    removeEventListener: vi.fn(),
  }
  const stream = {
    getTracks: () => [track],
    getVideoTracks: () => [track],
  } as unknown as MediaStream
  return { stream, track, end: () => endedListeners.forEach((listener) => listener()) }
}

class ScriptedSource implements RecorderSource {
  readonly stream = 'console' as const
  sink: RecorderSink | undefined
  readonly stop = vi.fn()
  start(sink: RecorderSink) {
    this.sink = sink
    return this.stop
  }
}

const hostOf = (stream: MediaStream): RecordingMediaHost => ({
  requestStream: vi.fn(() => Promise.resolve(stream)),
})

beforeEach(() => {
  clock = Date.parse('2026-12-09T10:00:00.000Z')
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
})
afterEach(() => {
  vi.useRealTimers()
})

describe('Recorder', () => {
  it('asks the host for the screen at once, inside the gesture that started it', () => {
    const { stream } = fakeStream()
    const host = hostOf(stream)
    const recorder = new Recorder({ sources: [], clip: clipPlatform, now })
    void recorder.start(host)
    expect(host.requestStream).toHaveBeenCalledTimes(1)
    expect(recorder.state()).toBe('starting')
  })

  it('times every entry from the clip start and hands back the clip and redacted streams', async () => {
    const { stream, track } = fakeStream()
    const source = new ScriptedSource()
    const recorder = new Recorder({ sources: [source], clip: clipPlatform, now })
    await recorder.start(hostOf(stream))
    expect(recorder.state()).toBe('recording')
    const startedAt = clock
    clock += 1_500
    source.sink?.push('console', source.sink.now(), {
      level: 'log',
      text: 'GET /x?token=abc',
    })
    source.sink?.push('console', startedAt - 50, { level: 'log', text: 'early' })
    source.sink?.push('network', clock, { kind: 'http', url: '/not-collected' })
    clock += 500
    const result = await recorder.stop()
    expect(result).toMatchObject({
      startedAt: '2026-12-09T10:00:00.000Z',
      durationMs: 2_000,
      clip: { mimeType: 'video/webm;codecs=vp9' },
      streams: {
        console: [
          { t: 1_500, level: 'log', text: `GET /x?token=${RECORDING_REDACTED}` },
          { t: 0, level: 'log', text: 'early' },
        ],
      },
      truncated: { console: false },
    })
    expect(await result?.clip?.blob.text()).toBe('clip')
    expect(source.stop).toHaveBeenCalled()
    expect(track.stop).toHaveBeenCalled()
    expect(recorder.state()).toBe('idle')
  })

  it('records the streams with no clip when there is no host', async () => {
    const source = new ScriptedSource()
    const recorder = new Recorder({ sources: [source], now })
    await recorder.start(null)
    const result = await recorder.stop()
    expect(result?.clip).toBeNull()
    expect(result?.streams).toEqual({ console: [] })
  })

  it('goes back to idle and says why when the screen is refused', async () => {
    const recorder = new Recorder({ sources: [new ScriptedSource()], clip: clipPlatform, now })
    const refused = new Error('Permission denied')
    await expect(recorder.start({ requestStream: () => Promise.reject(refused) })).rejects.toBe(
      refused,
    )
    expect(recorder.state()).toBe('idle')
  })

  it('refuses a second start while one runs, and a stop with nothing running', async () => {
    const recorder = new Recorder({ sources: [], now })
    expect(await recorder.stop()).toBeNull()
    await recorder.start(null)
    await expect(recorder.start(null)).rejects.toThrow('already')
  })

  it('stops on its own at the longest clip, handing the result over', async () => {
    const onAutoStop = vi.fn()
    const { stream } = fakeStream()
    const recorder = new Recorder({
      sources: [],
      clip: clipPlatform,
      now,
      maxClipMs: 1_000,
      onAutoStop,
    })
    await recorder.start(hostOf(stream))
    clock += 1_000
    await vi.advanceTimersByTimeAsync(1_000)
    expect(onAutoStop).toHaveBeenCalledWith(expect.objectContaining({ durationMs: 1_000 }))
    expect(recorder.state()).toBe('idle')
  })

  it('stops on its own when the person ends the screen share', async () => {
    const onAutoStop = vi.fn()
    const { stream, end } = fakeStream()
    const recorder = new Recorder({ sources: [], clip: clipPlatform, now, onAutoStop })
    await recorder.start(hostOf(stream))
    end()
    await vi.waitFor(() => expect(onAutoStop).toHaveBeenCalled())
  })

  it('cleans up and goes back to idle when the clip cannot start, and can start again', async () => {
    const { stream, track } = fakeStream()
    const source = new ScriptedSource()
    const broken: ClipRecorderPlatform = {
      isTypeSupported: () => true,
      create: () => {
        throw new Error('NotSupportedError')
      },
    }
    const recorder = new Recorder({ sources: [source], clip: broken, now, maxClipMs: 1_000 })
    await expect(recorder.start(hostOf(stream))).rejects.toThrow('NotSupportedError')
    expect(recorder.state()).toBe('idle')
    expect(track.stop).toHaveBeenCalled()
    expect(source.sink).toBeUndefined()
    expect(vi.getTimerCount()).toBe(0)
    await recorder.start(null)
    expect(recorder.state()).toBe('recording')
  })

  it('stops the sources already started when a later source cannot start', async () => {
    const { stream, track } = fakeStream()
    const started = new ScriptedSource()
    const failing: RecorderSource = {
      stream: 'errors',
      start: () => {
        throw new Error('no listener')
      },
    }
    const recorder = new Recorder({ sources: [started, failing], clip: clipPlatform, now })
    await expect(recorder.start(hostOf(stream))).rejects.toThrow('no listener')
    expect(started.stop).toHaveBeenCalledTimes(1)
    expect(track.stop).toHaveBeenCalled()
    expect(track.removeEventListener).not.toHaveBeenCalled()
    expect(recorder.state()).toBe('idle')
    expect(await recorder.stop()).toBeNull()
  })

  it('never records when stopped while the screen is still being picked', async () => {
    const { stream, track } = fakeStream()
    let pick: (media: MediaStream) => void = () => undefined
    const host: RecordingMediaHost = {
      requestStream: () => new Promise<MediaStream>((resolve) => (pick = resolve)),
    }
    const source = new ScriptedSource()
    const recorder = new Recorder({ sources: [source], clip: clipPlatform, now })
    const starting = recorder.start(host)
    expect(await recorder.stop()).toBeNull()
    expect(recorder.state()).toBe('stopping')
    pick(stream)
    await starting
    expect(track.stop).toHaveBeenCalled()
    expect(source.sink).toBeUndefined()
    expect(vi.getTimerCount()).toBe(0)
    expect(recorder.state()).toBe('idle')
    await recorder.start(null)
    expect(recorder.state()).toBe('recording')
  })

  it('goes back to idle when the screen is refused after a stop during the pick', async () => {
    let refuse: (err: Error) => void = () => undefined
    const host: RecordingMediaHost = {
      requestStream: () => new Promise<MediaStream>((_resolve, reject) => (refuse = reject)),
    }
    const recorder = new Recorder({ sources: [], clip: clipPlatform, now })
    const starting = recorder.start(host)
    await recorder.stop()
    refuse(new Error('Permission denied'))
    await expect(starting).rejects.toThrow('Permission denied')
    expect(recorder.state()).toBe('idle')
  })

  it('redacts each entry as it is kept, so the caps measure what is sent', async () => {
    const source = new ScriptedSource()
    const recorder = new Recorder({ sources: [source], now })
    const push = vi.spyOn(RecordingStreamCollector.prototype, 'push')
    await recorder.start(null)
    source.sink?.push('console', clock, { level: 'log', text: 'GET /x?token=abc' })
    expect(push).toHaveBeenCalledWith('console', {
      t: 0,
      level: 'log',
      text: `GET /x?token=${RECORDING_REDACTED}`,
    })
    push.mockRestore()
    await recorder.stop()
  })

  it('tells listeners each change of state', async () => {
    const recorder = new Recorder({ sources: [], now })
    const states: string[] = []
    const stop = recorder.subscribe(() => states.push(recorder.state()))
    await recorder.start(null)
    await recorder.stop()
    stop()
    await recorder.start(null)
    expect(states).toEqual(['starting', 'recording', 'stopping', 'idle'])
  })
})
