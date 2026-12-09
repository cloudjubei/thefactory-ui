import { beforeEach, describe, expect, it, vi } from 'vitest'

const client = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
  put: vi.fn(),
  instance: { get: vi.fn(), post: vi.fn() },
  getConfig: vi.fn(() => ({ baseURL: 'http://backend' })),
}))

vi.mock('./generated/client.gen', () => ({ client }))

import { SIGN_OFF_OUTPUTS_EMPTY } from '../hooks/signOffOutputsStore'
import { groupSignOffScreen } from '../utils/groupSignOff'
import type { GroupSignOffDecisionBody } from '../utils/groupSignOffTypes'
import type { GetProcessGroupSignOffResponse } from './generated/types.gen'
import {
  bringInGroupSignOffPushed,
  completeGroupSignOff,
  decideGroupSignOff,
  deliverGroupReviewHandoff,
  readGroupSignOff,
  readSignOffAttachment,
  retryGroupSignOff,
  saveGroupRecordingLink,
  uploadGroupRecordingFile,
} from './groupSignOffApi'

beforeEach(() => {
  for (const fn of [
    client.get,
    client.post,
    client.put,
    client.instance.get,
    client.instance.post,
  ]) {
    fn.mockReset()
    fn.mockResolvedValue({ data: 'answer' })
  }
})

describe('the group sign-off calls', () => {
  it('completes through the SDK and returns the run, not a sign-off view', async () => {
    const run = { id: 'g 1', status: 'succeeded' }
    client.post.mockResolvedValueOnce({ data: run })
    const body = { decidedVia: 'mobile' } as const

    expect(await completeGroupSignOff(run.id, body)).toBe(run)
    expect(client.post).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        url: '/api/v1/process-group-runs/{groupRunId}/complete',
        path: { groupRunId: run.id },
        body,
        throwOnError: true,
      }),
    )
  })

  it('reads the sign-off through the SDK and keeps the handoff and recording', async () => {
    const reviewHandoff = { offered: true, delivery: 'blocked', problems: ['Fill {{loom}}.'] }
    const recording = {
      script: [{ projectId: 'be', items: [{ id: 'loom' }] }],
      extras: [],
      videos: [],
    }
    client.get.mockResolvedValueOnce({ data: { reviewHandoff, recording } })
    expect(await readGroupSignOff('g 1')).toMatchObject({ reviewHandoff, recording })
    expect(client.get).toHaveBeenCalledWith(
      expect.objectContaining({
        url: '/api/v1/process-group-runs/{groupRunId}/sign-off',
        path: { groupRunId: 'g 1' },
        throwOnError: true,
      }),
    )
  })

  it('sends the explicit manual confirmation with its client, not an approval', async () => {
    const reviewHandoff = { offered: true, delivery: 'manual-confirmed', problems: [] }
    client.post.mockResolvedValueOnce({ data: { reviewHandoff } })
    expect(await deliverGroupReviewHandoff('g 1', 'confirm-manual', 'mobile')).toMatchObject({
      reviewHandoff,
    })
    expect(client.post).toHaveBeenCalledWith(
      expect.objectContaining({
        url: '/api/v1/process-group-runs/{groupRunId}/sign-off/handoff',
        path: { groupRunId: 'g 1' },
        body: { action: 'confirm-manual', decidedVia: 'mobile' },
        throwOnError: true,
      }),
    )
  })

  const decision = {
    choice: 'request-changes',
    legId: 'be',
    note: 'Fix it',
    requestedProof: ['ui-before-after'],
    decidedVia: 'web',
  } as const satisfies GroupSignOffDecisionBody

  it.each([
    { route: '/sign-off', act: (id: string) => decideGroupSignOff(id, decision), body: decision },
    { route: '/sign-off/retry', act: retryGroupSignOff },
    { route: '/sign-off/bring-in-pushed', act: bringInGroupSignOffPushed },
  ])('projects the recording-only response to $route', async ({ route, act, body }) => {
    const pending = {
      id: 'loom',
      projectId: 'be',
      evidenceId: 'walkthrough-be',
      title: 'Show the fix',
      open: 'Sign-off board',
      steps: ['Open the repo fold'],
      mustShow: ['The PR status'],
    }
    const recorded = {
      ...pending,
      id: 'loom-web',
      projectId: 'web',
      evidenceId: 'walkthrough-web',
      result: { kind: 'link' as const, url: 'https://example.com/recording', evidenceId: 'video' },
    }
    const response: GetProcessGroupSignOffResponse = {
      groupRunId: 'g 1',
      title: 'Group sign-off',
      status: 'parked',
      canDecide: false,
      canRetry: false,
      canRevive: false,
      canBringInPushed: false,
      canEditOutputs: true,
      tickets: [],
      ticketPost: { tickets: [] },
      repos: [],
      outputs: [],
      goingLive: { steps: [], words: '' },
      attachments: [],
      leftForYou: { needsYou: 0, followUps: 0, changes: 0, clean: true },
      recording: {
        script: [
          { projectId: 'be', items: [pending] },
          { projectId: 'web', items: [recorded] },
        ],
        extras: [],
        videos: [],
      },
    }
    client.post.mockResolvedValueOnce({ data: response })

    const data = await act(response.groupRunId)
    const screen = groupSignOffScreen(
      data,
      {
        ...SIGN_OFF_OUTPUTS_EMPTY,
        data,
        acting: undefined,
        actionError: null,
        fetches: {},
        recordingBusy: undefined,
        recordingError: null,
      },
      (id) => id,
    )
    expect(screen.recording?.script).toEqual([
      { projectId: 'be', name: 'be', items: [expect.objectContaining({ id: pending.id })] },
      { projectId: 'web', name: 'web', items: [expect.objectContaining({ id: recorded.id })] },
    ])
    expect(data.recording).toEqual(response.recording)
    expect(client.post).toHaveBeenCalledWith(
      expect.objectContaining({
        url: `/api/v1/process-group-runs/{groupRunId}${route}`,
        path: { groupRunId: response.groupRunId },
        throwOnError: true,
        ...(body ? { body, headers: { 'Content-Type': 'application/json' } } : {}),
      }),
    )
    if (!body) expect(client.post.mock.calls[0]?.[0]).not.toHaveProperty('body')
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
