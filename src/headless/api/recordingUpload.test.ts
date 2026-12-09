import { afterEach, describe, expect, it, vi } from 'vitest'
import { RECORDING_REDACTED } from 'thefactory-tools/constants'
import type { ChatRecordingRef } from 'thefactory-tools/types'
import { client } from './generated/client.gen'
import type { ChatContext } from './generated'
import { RecordingTaps } from './RecordingTaps'
import { RecordingUploadError, postChatRecording, uploadRecording } from './recordingUpload'
import type { ChatRecordingBody, RecorderResult } from '../utils/recorderTypes'

const context = { type: 'GENERAL', timestamp: 't1' } as ChatContext

const ref: ChatRecordingRef = {
  clip: '.factory/attachments/c/recording.webm',
  bundle: '.factory/attachments/c/recording.webm.recording',
  streams: ['video', 'console'],
  ticked: ['video'],
}

const recording = (clip: boolean): RecorderResult => ({
  startedAt: '2026-12-09T10:00:00.000Z',
  durationMs: 3_000,
  clip: clip ? { blob: new Blob(['webm']), mimeType: 'video/webm;codecs=vp9' } : null,
  streams: { console: [{ t: 5, level: 'log', text: 'Bearer abc.def' }] },
  truncated: { console: false },
})

const description = {
  source: { kind: 'overseer' as const, path: '/assistant', title: 'Assistant' },
  client: { app: 'web' as const },
}

describe('uploadRecording', () => {
  it('sends the clip through the chat upload, then the bundle beside it, unrecorded', async () => {
    const taps = new RecordingTaps()
    const heard = vi.fn()
    taps.listen(heard)
    const uploadClip = vi.fn(async (_c: ChatContext, file: { name: string }) => {
      taps.emit({
        kind: 'http',
        at: 1,
        url: `/api/v1/chat-attachments?name=${file.name}&context=x`,
      })
      return `.factory/attachments/c/${file.name}`
    })
    const posted: ChatRecordingBody[] = []
    const postBundle = vi.fn(async (_c: ChatContext, body: ChatRecordingBody) => {
      taps.emit({ kind: 'http', at: 2, url: 'http://h/api/v1/chat-recordings?context=x' })
      posted.push(body)
      return { bundle: ref.bundle, ref }
    })
    const kept = await uploadRecording(
      { context, recording: recording(true), description, uploadClip, postBundle },
      taps,
    )
    expect(kept).toEqual(ref)
    const name = 'recording-2026-12-09T10-00-00-000Z.webm'
    expect(uploadClip).toHaveBeenCalledWith(context, { name, size: 4, blob: expect.any(Blob) })
    expect(posted[0]).toMatchObject({
      clip: `.factory/attachments/c/${name}`,
      manifest: { clip: name, ticked: ['video'], streams: { video: { file: name } } },
      streams: { console: [{ t: 5, level: 'log', text: `Bearer ${RECORDING_REDACTED}` }] },
    })
    expect(heard).not.toHaveBeenCalled()
    taps.emit({ kind: 'http', at: 3, url: 'http://h/api/v1/chat-recordings?context=y' })
    expect(heard).toHaveBeenCalledTimes(1)
  })

  it('sends a bundle with no clip when nothing was filmed', async () => {
    const uploadClip = vi.fn()
    const postBundle = vi.fn(async () => ({ bundle: 'b.recording', ref: { ...ref, clip: null } }))
    await uploadRecording({
      context,
      recording: recording(false),
      description,
      uploadClip,
      postBundle,
    })
    expect(uploadClip).not.toHaveBeenCalled()
    expect(postBundle).toHaveBeenCalledWith(
      context,
      expect.objectContaining({ clip: null, manifest: expect.objectContaining({ clip: null }) }),
    )
  })

  it('says where the clip went, and sends a clip already kept no second time', async () => {
    const uploadClip = vi.fn(async () => '.factory/attachments/c/recording.webm')
    const postBundle = vi
      .fn()
      .mockRejectedValueOnce(new Error('down'))
      .mockResolvedValue({ bundle: ref.bundle, ref })
    const onClipKept = vi.fn()
    const input = { context, recording: recording(true), description, uploadClip, postBundle }
    await expect(uploadRecording({ ...input, onClipKept })).rejects.toThrow('down')
    expect(onClipKept).toHaveBeenCalledWith('.factory/attachments/c/recording.webm')
    await uploadRecording({ ...input, clipPath: '.factory/attachments/c/recording.webm' })
    expect(uploadClip).toHaveBeenCalledTimes(1)
    expect(postBundle).toHaveBeenLastCalledWith(
      context,
      expect.objectContaining({ clip: '.factory/attachments/c/recording.webm' }),
    )
  })

  it('unmutes the addresses when a send fails', async () => {
    const taps = new RecordingTaps()
    const heard = vi.fn()
    taps.listen(heard)
    await expect(
      uploadRecording(
        {
          context,
          recording: recording(false),
          description,
          uploadClip: vi.fn(),
          postBundle: async () => {
            throw new Error('down')
          },
        },
        taps,
      ),
    ).rejects.toThrow('down')
    taps.emit({ kind: 'http', at: 1, url: '/api/v1/chat-recordings' })
    expect(heard).toHaveBeenCalled()
  })
})

describe('postChatRecording', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  const body: ChatRecordingBody = {
    clip: null,
    manifest: {
      v: 1,
      startedAt: '2026-12-09T10:00:00.000Z',
      durationMs: 1,
      clip: null,
      source: description.source,
      client: description.client,
      streams: {},
      ticked: ['video'],
    },
    streams: {},
  }

  it('posts the bundle for the chat and answers what was kept', async () => {
    const post = vi
      .spyOn(client.instance, 'post')
      .mockResolvedValue({ data: { bundle: ref.bundle, ref } })
    expect(await postChatRecording(context, body)).toEqual({ bundle: ref.bundle, ref })
    expect(post).toHaveBeenCalledWith(
      `/api/v1/chat-recordings?context=${encodeURIComponent(JSON.stringify(context))}`,
      body,
      expect.objectContaining({ timeout: 0 }),
    )
  })

  it('says why the server refused it', async () => {
    vi.spyOn(client.instance, 'post').mockRejectedValue({
      isAxiosError: true,
      response: { status: 400, data: { error: 'manifest.v must be 1' } },
    })
    const refused = await postChatRecording(context, body).catch((err: unknown) => err)
    expect(refused).toBeInstanceOf(RecordingUploadError)
    expect(refused).toMatchObject({ message: 'manifest.v must be 1', status: 400 })
  })
})
