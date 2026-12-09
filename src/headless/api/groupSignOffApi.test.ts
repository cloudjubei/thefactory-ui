import { beforeEach, describe, expect, it, vi } from 'vitest'

const client = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
  put: vi.fn(),
  patch: vi.fn(),
  delete: vi.fn(),
  instance: { get: vi.fn(), post: vi.fn() },
  getConfig: vi.fn(() => ({ baseURL: 'http://backend' })),
}))

vi.mock('./generated/client.gen', () => ({ client }))

import {
  addGroupRecordingExtra,
  decideGroupSignOff,
  editGroupRecordingExtra,
  readGroupSignOff,
  readSignOffAttachment,
  removeGroupRecordingExtra,
  retryGroupSignOff,
  saveGroupRecordingLink,
  uploadGroupRecordingFile,
} from './groupSignOffApi'

beforeEach(() => {
  for (const fn of [
    client.get,
    client.post,
    client.put,
    client.patch,
    client.delete,
    client.instance.get,
    client.instance.post,
  ]) {
    fn.mockReset()
    fn.mockResolvedValue({ data: 'answer' })
  }
})

describe('the group sign-off calls', () => {
  it('read the sign-off, the id encoded', async () => {
    expect(await readGroupSignOff('g 1')).toBe('answer')
    expect(client.get).toHaveBeenCalledWith({
      url: '/api/v1/process-group-runs/g%201/sign-off',
      throwOnError: true,
    })
  })

  it('send the decision whole, saying which client took it', async () => {
    const body = {
      choice: 'request-changes' as const,
      legId: 'be',
      note: 'Fix it',
      requestedProof: ['screens' as never],
      decidedVia: 'web' as const,
    }
    expect(await decideGroupSignOff('g1', body)).toBe('answer')
    expect(client.post).toHaveBeenCalledWith({
      url: '/api/v1/process-group-runs/g1/sign-off',
      body,
      headers: { 'Content-Type': 'application/json' },
      throwOnError: true,
    })
  })

  it('retry with no body, on the sign-off’s own route', async () => {
    expect(await retryGroupSignOff('g1')).toBe('answer')
    expect(client.post).toHaveBeenCalledWith({
      url: '/api/v1/process-group-runs/g1/sign-off/retry',
      throwOnError: true,
    })
  })

  it('fetch an attachment’s bytes from its path under the API', async () => {
    const bytes = new ArrayBuffer(2)
    client.instance.get.mockResolvedValue({ data: bytes })
    expect(
      await readSignOffAttachment('/projects/be/review-evidence/e/content?download=true'),
    ).toBe(bytes)
    expect(client.instance.get).toHaveBeenCalledWith(
      '/api/v1/projects/be/review-evidence/e/content?download=true',
      { baseURL: 'http://backend', responseType: 'arraybuffer', timeout: 0 },
    )
  })

  it('saves the primary link on the ticket recording route, and does not decide', async () => {
    const recording = {
      script: [],
      extras: [],
      videos: [],
      primary: 'https://www.loom.com/share/a',
    }
    client.post.mockResolvedValue({ data: recording })
    expect(await saveGroupRecordingLink('g 1', 'https://www.loom.com/share/a')).toEqual(recording)
    expect(client.post).toHaveBeenCalledTimes(1)
    expect(client.post).toHaveBeenCalledWith(
      expect.objectContaining({
        url: '/api/v1/process-group-runs/{groupRunId}/recording/link',
        body: { url: 'https://www.loom.com/share/a' },
        path: { groupRunId: 'g 1' },
      }),
    )
    expect(client.post.mock.calls[0]?.[0].url).not.toContain('sign-off')
  })

  it('adds, edits and removes an extra on the ticket recording routes, and does not decide', async () => {
    const labeled = {
      script: [],
      extras: [{ id: 'e', url: 'https://www.loom.com/share/extra', label: 'Mobile' }],
      videos: [],
      primary: 'https://www.loom.com/share/a',
    }
    client.post.mockResolvedValueOnce({ data: labeled })
    expect(
      await addGroupRecordingExtra('g 1', {
        url: 'https://www.loom.com/share/extra',
        label: 'Mobile',
      }),
    ).toEqual(labeled)
    expect(client.post).toHaveBeenCalledWith(
      expect.objectContaining({
        url: '/api/v1/process-group-runs/{groupRunId}/recording/extras',
        path: { groupRunId: 'g 1' },
        body: { url: 'https://www.loom.com/share/extra', label: 'Mobile' },
      }),
    )
    expect(client.post.mock.calls[0]?.[0].url).not.toContain('sign-off')

    const unlabeled = {
      ...labeled,
      extras: [labeled.extras[0]!, { id: 'f', url: 'https://www.loom.com/share/bare' }],
    }
    client.post.mockResolvedValueOnce({ data: unlabeled })
    expect(await addGroupRecordingExtra('g 1', { url: 'https://www.loom.com/share/bare' })).toEqual(
      unlabeled,
    )

    const edited = {
      ...unlabeled,
      extras: [{ id: 'e', url: 'https://www.loom.com/share/next' }, unlabeled.extras[1]!],
    }
    client.patch.mockResolvedValueOnce({ data: edited })
    expect(
      await editGroupRecordingExtra('g 1', 'e', {
        url: 'https://www.loom.com/share/next',
        label: '',
      }),
    ).toEqual(edited)
    expect(client.patch).toHaveBeenCalledWith(
      expect.objectContaining({
        url: '/api/v1/process-group-runs/{groupRunId}/recording/extras/{extraId}',
        path: { groupRunId: 'g 1', extraId: 'e' },
        body: { url: 'https://www.loom.com/share/next', label: '' },
      }),
    )

    const removed = { ...edited, extras: [edited.extras[1]!] }
    client.delete.mockResolvedValueOnce({ data: removed })
    expect(await removeGroupRecordingExtra('g 1', 'e')).toEqual(removed)
    expect(client.delete).toHaveBeenCalledWith(
      expect.objectContaining({
        url: '/api/v1/process-group-runs/{groupRunId}/recording/extras/{extraId}',
        path: { groupRunId: 'g 1', extraId: 'e' },
      }),
    )
    expect(client.post.mock.calls.every((call) => !String(call[0]?.url).includes('sign-off'))).toBe(
      true,
    )
  })

  it('uploads a video as the raw recording file, not a sign-off or a Slack attachment', async () => {
    const blob = new Blob(['x'])
    const recording = {
      script: [],
      extras: [],
      videos: [{ id: 'v', name: 'a.mp4', evidenceId: 'e' }],
    }
    client.post.mockResolvedValue({ data: recording })
    expect(
      await uploadGroupRecordingFile(
        'g1',
        { name: 'a.mp4', size: 1, blob },
        { apiBaseUrl: null, token: null, sendFileFromUri: undefined },
      ),
    ).toEqual(recording)
    expect(client.post).toHaveBeenCalledWith(
      expect.objectContaining({
        url: '/api/v1/process-group-runs/{groupRunId}/recording/file',
        query: { name: 'a.mp4' },
        body: blob,
        bodySerializer: null,
      }),
    )
    expect(client.post.mock.calls[0]?.[0].url).not.toContain('sign-off')
  })

  it('uploads a native uri to the same recording file route', async () => {
    const recording = {
      script: [],
      extras: [],
      videos: [{ id: 'v', name: 'a.mp4', evidenceId: 'e' }],
    }
    const sendFileFromUri = vi.fn(async () => ({ status: 200, body: JSON.stringify(recording) }))
    expect(
      await uploadGroupRecordingFile(
        'g 1',
        { name: 'a.mp4', size: 4, uri: 'file:///a.mp4' },
        { apiBaseUrl: 'http://backend', token: 't', sendFileFromUri },
      ),
    ).toEqual(recording)
    expect(client.post).not.toHaveBeenCalled()
    expect(sendFileFromUri).toHaveBeenCalledWith(
      expect.objectContaining({
        uri: 'file:///a.mp4',
        url: 'http://backend/api/v1/process-group-runs/g%201/recording/file?name=a.mp4',
      }),
    )
  })
})
