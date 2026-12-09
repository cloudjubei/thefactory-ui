import { describe, expect, it, vi } from 'vitest'
import { ClipRecorder } from './ClipRecorder'
import type { ClipRecorderPlatform } from '../utils/recorderTypes'

class FakeMediaRecorder {
  state: 'inactive' | 'recording' = 'inactive'
  ondataavailable: ((event: { data: Blob }) => void) | null = null
  onstop: (() => void) | null = null
  readonly start = vi.fn((_timeslice?: number) => {
    this.state = 'recording'
  })
  stop() {
    this.state = 'inactive'
    this.ondataavailable?.({ data: new Blob(['tail']) })
    this.onstop?.()
  }
  emit(text: string) {
    this.ondataavailable?.({ data: new Blob([text]) })
  }
}

function platform(supported: (type: string) => boolean = () => true) {
  const made: { recorder: FakeMediaRecorder; options: MediaRecorderOptions }[] = []
  const value: ClipRecorderPlatform = {
    isTypeSupported: supported,
    create: (_stream, options) => {
      const recorder = new FakeMediaRecorder()
      made.push({ recorder, options })
      return recorder as unknown as MediaRecorder
    },
  }
  return { value, made }
}

const stream = {} as MediaStream

describe('ClipRecorder', () => {
  it('records webm at the set bitrate, handing over a slice each second', async () => {
    const { value, made } = platform()
    const clip = new ClipRecorder(value)
    expect(clip.start(stream)).toBe(true)
    expect(made[0].options).toEqual({
      mimeType: 'video/webm;codecs=vp9',
      videoBitsPerSecond: 1_500_000,
    })
    expect(made[0].recorder.start).toHaveBeenCalledWith(1_000)
    made[0].recorder.emit('head')
    made[0].recorder.emit('')
    const recorded = await clip.stop()
    expect(recorded?.mimeType).toBe('video/webm;codecs=vp9')
    expect(recorded?.blob.type).toBe('video/webm')
    expect(await recorded?.blob.text()).toBe('headtail')
  })

  it('records nothing when the browser records no webm', async () => {
    const { value, made } = platform(() => false)
    const clip = new ClipRecorder(value)
    expect(clip.start(stream)).toBe(false)
    expect(made).toHaveLength(0)
    expect(await clip.stop()).toBeNull()
  })

  it('has no clip when it was never started', async () => {
    expect(await new ClipRecorder(platform().value).stop()).toBeNull()
  })

  it('hands back what it has when the recorder already stopped', async () => {
    const { value, made } = platform()
    const clip = new ClipRecorder(value)
    clip.start(stream)
    made[0].recorder.emit('all')
    made[0].recorder.state = 'inactive'
    expect(await (await clip.stop())?.blob.text()).toBe('all')
  })
})
