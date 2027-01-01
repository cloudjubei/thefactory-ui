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

import { SIGN_OFF_OUTPUTS_EMPTY } from '../hooks/signOffOutputsStore'
import { groupSignOffScreen } from '../utils/groupSignOff'
import type { GroupSignOffDecisionBody } from '../utils/groupSignOffTypes'
import type { GetProcessGroupSignOffResponse } from './generated/types.gen'
import {
  addGroupRecordingExtra,
  bringInGroupSignOffPushed,
  completeGroupSignOff,
  decideGroupSignOff,
  deliverGroupReviewHandoff,
  editGroupRecordingExtra,
  readGroupSignOff,
  removeGroupRecordingExtra,
  resolveGroupSignOffLegBase,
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
  it('brings one leg’s base in on its route, as the person on their app', async () => {
    const recording = { script: [], extras: [], videos: [] }
    client.post.mockResolvedValueOnce({ data: { recording } })
    expect(await resolveGroupSignOffLegBase('g 1', 'leg be', 'desktop')).toEqual({ recording })
    expect(client.post).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        url: '/api/v1/process-group-runs/{groupRunId}/legs/{legId}/resolve-base',
        path: { groupRunId: 'g 1', legId: 'leg be' },
        body: { decidedVia: 'desktop' },
        throwOnError: true,
      }),
    )
  })

  it('completes through the SDK and returns the run, not a sign-off view', async () => {
    const run = { id: 'g 1', status: 'succeeded' }
    client.post.mockResolvedValueOnce({ data: run })
    const body = { decidedVia: 'mobile', stops: { be: 7 } } as const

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

  it('sends the legs to deploy with an approval and with a Complete', async () => {
    client.post.mockResolvedValueOnce({ data: { id: 'g1' } })
    await completeGroupSignOff('g1', { decidedVia: 'web', stops: {}, deployLegIds: ['be'] })
    expect(client.post).toHaveBeenLastCalledWith(
      expect.objectContaining({ body: { decidedVia: 'web', stops: {}, deployLegIds: ['be'] } }),
    )
    client.post.mockResolvedValueOnce({
      data: { recording: { script: [], extras: [], videos: [] } },
    })
    await decideGroupSignOff('g1', {
      choice: 'approve',
      decidedVia: 'web',
      stops: {},
      deployLegIds: ['be', 'web'],
    })
    expect(client.post).toHaveBeenLastCalledWith(
      expect.objectContaining({
        body: { choice: 'approve', decidedVia: 'web', stops: {}, deployLegIds: ['be', 'web'] },
      }),
    )
  })

  it('sends no legs to deploy when none were ticked', async () => {
    client.post.mockResolvedValueOnce({ data: { id: 'g1' } })
    await completeGroupSignOff('g1', { decidedVia: 'web', stops: {}, deployLegIds: [] })
    expect(client.post).toHaveBeenLastCalledWith(
      expect.objectContaining({ body: { decidedVia: 'web', stops: {} } }),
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
    expect(
      await deliverGroupReviewHandoff('g 1', 'confirm-manual', 'mobile', { be: 7 }),
    ).toMatchObject({
      reviewHandoff,
    })
    expect(client.post).toHaveBeenCalledWith(
      expect.objectContaining({
        url: '/api/v1/process-group-runs/{groupRunId}/sign-off/handoff',
        path: { groupRunId: 'g 1' },
        body: { action: 'confirm-manual', decidedVia: 'mobile', stops: { be: 7 } },
        throwOnError: true,
      }),
    )
  })

  it('sends the link of the message the person posted themselves', async () => {
    const reviewHandoff = { offered: true, delivery: 'posted', problems: [] }
    client.post.mockResolvedValueOnce({ data: { reviewHandoff } })
    const link = 'https://acme.slack.com/archives/C1/p1700000600000200'
    await deliverGroupReviewHandoff('g1', 'confirm-manual', 'web', {}, link)
    expect(client.post).toHaveBeenCalledWith(
      expect.objectContaining({
        body: { action: 'confirm-manual', decidedVia: 'web', stops: {}, permalink: link },
      }),
    )
  })

  const decision = {
    choice: 'request-changes',
    legId: 'be',
    note: 'Fix it',
    requestedProof: ['ui-before-after'],
    decidedVia: 'web',
    stops: { be: 7 },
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
      recordingRequired: true,
      tickets: [],
      ticketPost: { connectionBound: true, tickets: [] },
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
