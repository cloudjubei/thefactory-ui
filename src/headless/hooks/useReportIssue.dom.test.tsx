import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ChatRecordingRef } from 'thefactory-tools/types'
import { useReportIssue, type UseReportIssueOptions } from './useReportIssue'
import type { AppNote } from '../utils/appNotesTypes'
import type {
  ClipRecorderPlatform,
  RecorderSink,
  RecorderSource,
  RecordingMediaHost,
} from '../utils/recorderTypes'

class ScriptedSource implements RecorderSource {
  readonly stream = 'console' as const
  sink: RecorderSink | undefined
  start(sink: RecorderSink) {
    this.sink = sink
    return () => {}
  }
}

const note = (id: string): AppNote =>
  ({
    id,
    projectId: '',
    comment: 'Nothing happens',
    targets: [{ kind: 'element', selector: 'html > body', outerHtml: '<body></body>' }],
    source: { kind: 'overseer', path: '/home', title: 'Home' },
  }) as AppNote

const kept: ChatRecordingRef = {
  clip: null,
  bundle: '.chat/recording-1.recording',
  streams: ['console'],
  ticked: [],
  source: { kind: 'overseer', path: '/home', title: 'Home' },
}

let clock = 1_000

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

function screenShare() {
  let resolve: (stream: MediaStream) => void = () => {}
  const track = { stop: vi.fn(), addEventListener: vi.fn(), removeEventListener: vi.fn() }
  const media = {
    getTracks: () => [track],
    getVideoTracks: () => [track],
  } as unknown as MediaStream
  const host: RecordingMediaHost = {
    requestStream: vi.fn(() => new Promise<MediaStream>((done) => (resolve = done))),
  }
  return { host, track, share: () => resolve(media) }
}

function setup(overrides: Partial<UseReportIssueOptions> = {}) {
  const source = new ScriptedSource()
  const openAssistantWith = vi.fn((_seed: unknown, context?: unknown) => context as never)
  const postBundle = vi.fn(async () => ({ bundle: kept.bundle, ref: kept }))
  const uploadClip = vi.fn(async () => '.chat/clip.webm')
  const options: UseReportIssueOptions = {
    sources: [source],
    client: { app: 'web' },
    screen: () => ({ path: '/home', title: 'Home' }),
    currentProjectId: () => 'ui',
    openAssistantWith,
    uploadClip,
    postBundle,
    now: () => clock,
    ...overrides,
  }
  const hook = renderHook(() => useReportIssue(options))
  return { hook, source, openAssistantWith, postBundle, uploadClip }
}

afterEach(() => {
  vi.useRealTimers()
  clock = 1_000
})

describe('useReportIssue', () => {
  it('opens report mode on a new Assistant chat, about the project shown', () => {
    const { hook } = setup()
    act(() => hook.result.current.open())
    expect(hook.result.current.state.phase).toBe('pointing')
    expect(hook.result.current.state.context).toMatchObject({ type: 'GENERAL' })
    expect(hook.result.current.state.projectId).toBe('ui')
    expect(hook.result.current.noteSource).toEqual({
      kind: 'overseer',
      path: '/home',
      title: 'Home',
    })
  })

  it('records, marks moments on the clip’s clock, and opens the review on Stop', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'] })
    const { hook, source } = setup()
    act(() => hook.result.current.open())
    await act(async () => {
      hook.result.current.record(null)
    })
    expect(hook.result.current.state.phase).toBe('recording')
    clock = 42_000
    await act(() => vi.advanceTimersByTimeAsync(250))
    expect(hook.result.current.elapsedMs).toBe(41_000)
    act(() => hook.result.current.mark())
    expect(hook.result.current.state.marks).toEqual([{ atMs: 41_000, note: '' }])
    expect(hook.result.current.toast).toBe('Marked 0:41 · add a note when you review')
    await act(() => vi.advanceTimersByTimeAsync(3_000))
    expect(hook.result.current.toast).toBeNull()
    source.sink?.push('console', clock, { level: 'error', text: 'boom' })
    await act(async () => {
      hook.result.current.stop()
    })
    expect(hook.result.current.state.phase).toBe('review')
    expect(hook.result.current.state.capped).toBe(false)
    expect(hook.result.current.state.recording?.streams.console).toHaveLength(1)
  })

  it('asks for the screen inside the press, and says why when it is refused', async () => {
    const { hook } = setup()
    act(() => hook.result.current.open())
    const host: RecordingMediaHost = {
      requestStream: vi.fn(() => Promise.reject(new Error('Denied'))),
    }
    await act(async () => {
      hook.result.current.record(host)
      expect(host.requestStream).toHaveBeenCalled()
    })
    expect(hook.result.current.state.phase).toBe('pointing')
    expect(hook.result.current.state.error).toBe('Denied')
  })

  it('stops on its own at the longest clip and says so', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'] })
    const { hook } = setup({ maxClipMs: 5_000 })
    act(() => hook.result.current.open())
    await act(async () => {
      hook.result.current.record(null)
    })
    clock += 5_000
    await act(() => vi.advanceTimersByTimeAsync(5_000))
    expect(hook.result.current.state.phase).toBe('review')
    expect(hook.result.current.state.capped).toBe(true)
  })

  it('keeps the recording in the chat, then opens the Assistant with everything waiting', async () => {
    const { hook, openAssistantWith, postBundle } = setup()
    act(() => hook.result.current.open())
    act(() => hook.result.current.setNotes([note('n1')]))
    await act(async () => {
      hook.result.current.record(null)
    })
    await act(async () => {
      hook.result.current.stop()
    })
    act(() => hook.result.current.tick('console'))
    act(() => hook.result.current.setText('Fails'))
    const context = hook.result.current.state.context
    await act(async () => {
      await hook.result.current.openInAssistant()
    })
    expect(postBundle).toHaveBeenCalledWith(
      context,
      expect.objectContaining({
        manifest: expect.objectContaining({
          source: { kind: 'overseer', path: '/home', title: 'Home', projectId: 'ui' },
          ticked: ['video', 'console'],
        }),
      }),
    )
    expect(openAssistantWith).toHaveBeenCalledWith(
      {
        text: 'Fails',
        notes: [{ ...note('n1'), projectId: 'ui' }],
        recordings: [{ ...kept, source: { ...kept.source, projectId: 'ui' } }],
      },
      context,
    )
    expect(hook.result.current.state.phase).toBe('idle')
  })

  it('keeps everything and says why when the recording could not be kept', async () => {
    const { hook, openAssistantWith } = setup({
      postBundle: vi.fn(async () => {
        throw new Error('Too large')
      }),
    })
    act(() => hook.result.current.open())
    await act(async () => {
      hook.result.current.record(null)
    })
    await act(async () => {
      hook.result.current.stop()
    })
    await act(async () => {
      await hook.result.current.openInAssistant()
    })
    expect(openAssistantWith).not.toHaveBeenCalled()
    expect(hook.result.current.state.phase).toBe('review')
    expect(hook.result.current.state.error).toBe('Too large')
    expect(hook.result.current.state.recording).not.toBeNull()
  })

  it('opens the Assistant with notes alone, about none when the person picked none', async () => {
    const { hook, openAssistantWith, postBundle } = setup()
    act(() => hook.result.current.open())
    act(() => hook.result.current.setNotes([note('n1')]))
    act(() => hook.result.current.setProject(''))
    await act(async () => {
      await hook.result.current.openInAssistant()
    })
    expect(postBundle).not.toHaveBeenCalled()
    expect(openAssistantWith).toHaveBeenCalledWith({ notes: [note('n1')] }, expect.anything())
  })

  it('lets go of a screen picked after the report was closed', async () => {
    let resolve: (stream: MediaStream) => void = () => {}
    const track = { stop: vi.fn(), addEventListener: vi.fn(), removeEventListener: vi.fn() }
    const media = {
      getTracks: () => [track],
      getVideoTracks: () => [track],
    } as unknown as MediaStream
    const host: RecordingMediaHost = {
      requestStream: () => new Promise<MediaStream>((done) => (resolve = done)),
    }
    const { hook } = setup()
    act(() => hook.result.current.open())
    act(() => hook.result.current.record(host))
    act(() => hook.result.current.close())
    await act(async () => resolve(media))
    expect(track.stop).toHaveBeenCalled()
    expect(hook.result.current.state.phase).toBe('idle')
  })

  it('starts once however often Record is pressed while the screen is asked for', async () => {
    const { hook } = setup({ clip: clipPlatform })
    const { host, track, share } = screenShare()
    act(() => hook.result.current.open())
    act(() => hook.result.current.record(host))
    expect(hook.result.current.starting).toBe(true)
    act(() => hook.result.current.record(host))
    expect(host.requestStream).toHaveBeenCalledTimes(1)
    await act(async () => share())
    expect(hook.result.current.state.phase).toBe('recording')
    expect(hook.result.current.state.error).toBeNull()
    expect(hook.result.current.starting).toBe(false)
    expect(track.stop).not.toHaveBeenCalled()
  })

  it('tells the client each time Record fails, so it can check the screen setting', async () => {
    const onRecordFailed = vi.fn()
    const { hook } = setup({ onRecordFailed })
    const host: RecordingMediaHost = {
      requestStream: vi.fn(() => Promise.reject(new Error('Denied'))),
    }
    act(() => hook.result.current.open())
    await act(async () => hook.result.current.record(host))
    await act(async () => hook.result.current.record(host))
    expect(onRecordFailed).toHaveBeenCalledTimes(2)
    await act(async () => hook.result.current.record(null))
    expect(onRecordFailed).toHaveBeenCalledTimes(2)
  })

  it('says nothing of a refusal that came after the report was closed', async () => {
    const onRecordFailed = vi.fn()
    const { hook } = setup({ onRecordFailed })
    let refuse: (err: Error) => void = () => {}
    const host: RecordingMediaHost = {
      requestStream: vi.fn(() => new Promise<MediaStream>((_done, fail) => (refuse = fail))),
    }
    act(() => hook.result.current.open())
    act(() => hook.result.current.record(host))
    act(() => hook.result.current.close())
    await act(async () => refuse(new Error('Denied')))
    expect(onRecordFailed).not.toHaveBeenCalled()
  })

  it('may record again once the screen was refused', async () => {
    const { hook } = setup()
    const host: RecordingMediaHost = {
      requestStream: vi.fn(() => Promise.reject(new Error('Denied'))),
    }
    act(() => hook.result.current.open())
    await act(async () => hook.result.current.record(host))
    expect(hook.result.current.starting).toBe(false)
    await act(async () => hook.result.current.record(null))
    expect(hook.result.current.state.phase).toBe('recording')
  })

  it('sends the clip once when Try again keeps the recording after a failure', async () => {
    const postBundle = vi
      .fn()
      .mockRejectedValueOnce(new Error('Too large'))
      .mockResolvedValue({ bundle: kept.bundle, ref: kept })
    const { hook, uploadClip, openAssistantWith } = setup({ clip: clipPlatform, postBundle })
    const { host, share } = screenShare()
    act(() => hook.result.current.open())
    act(() => hook.result.current.record(host))
    await act(async () => share())
    await act(async () => hook.result.current.stop())
    await act(() => hook.result.current.openInAssistant())
    expect(hook.result.current.state.error).toBe('Too large')
    await act(() => hook.result.current.openInAssistant())
    expect(uploadClip).toHaveBeenCalledTimes(1)
    expect(postBundle).toHaveBeenLastCalledWith(
      expect.anything(),
      expect.objectContaining({ clip: '.chat/clip.webm' }),
    )
    expect(openAssistantWith).toHaveBeenCalledOnce()
  })

  it('sends the new clip after Record again', async () => {
    const postBundle = vi
      .fn()
      .mockRejectedValueOnce(new Error('Too large'))
      .mockResolvedValue({ bundle: kept.bundle, ref: kept })
    const { hook, uploadClip } = setup({ clip: clipPlatform, postBundle })
    act(() => hook.result.current.open())
    for (const _round of [1, 2]) {
      const { host, share } = screenShare()
      act(() => hook.result.current.record(host))
      await act(async () => share())
      await act(async () => hook.result.current.stop())
      await act(() => hook.result.current.openInAssistant())
    }
    expect(uploadClip).toHaveBeenCalledTimes(2)
  })

  it('says the recording could not be kept when the failure gives no reason', async () => {
    const { hook } = setup({
      postBundle: vi.fn(() => Promise.reject('nope')),
    })
    act(() => hook.result.current.open())
    await act(async () => hook.result.current.record(null))
    await act(async () => hook.result.current.stop())
    await act(() => hook.result.current.openInAssistant())
    expect(hook.result.current.state.error).toBe('The recording could not be kept in the chat.')
  })
})
