import { beforeEach, describe, expect, it, vi } from 'vitest'

const client = vi.hoisted(() => ({
  getConfig: () => ({ baseURL: 'http://backend' }),
  instance: { post: vi.fn() },
}))

vi.mock('./generated/client.gen', () => ({ client }))

import { SIGN_OFF_FILE_TEXT } from '../utils/signOffFileConstants'
import { addSignOffFile } from './signOffFileApi'

const noSender = { apiBaseUrl: 'http://backend/', token: 't', sendFileFromUri: undefined }

beforeEach(() => {
  client.instance.post.mockReset().mockResolvedValue({ data: { evidenceId: 'e1' } })
})

describe('addSignOffFile', () => {
  it('sends a web file to the run’s sign-off as the raw body', async () => {
    const blob = new Blob(['x'])
    expect(
      await addSignOffFile(
        { kind: 'run', runId: 'r1' },
        { name: 'a.png', size: 1, blob },
        noSender,
      ),
    ).toEqual({ evidenceId: 'e1' })
    const [url, body] = client.instance.post.mock.calls[0] as [string, Blob]
    expect(url).toBe('/api/v1/process-runs/r1/sign-off/files?name=a.png')
    expect(body).toBe(blob)
  })

  it('sends a native file to the group’s sign-off on its leg, with the token', async () => {
    const sendFileFromUri = vi.fn().mockResolvedValue({ status: 200, body: '{"evidenceId":"e2"}' })
    expect(
      await addSignOffFile(
        { kind: 'group', groupRunId: 'g1', legId: 'web' },
        { name: 'b.pdf', uri: 'file:///b.pdf' },
        { ...noSender, sendFileFromUri },
      ),
    ).toEqual({ evidenceId: 'e2' })
    expect(sendFileFromUri.mock.calls[0]?.[0].url).toBe(
      'http://backend/api/v1/process-group-runs/g1/sign-off/files?name=b.pdf&legId=web',
    )
  })

  it('says its own words when a refusal gives none, and when a native app cannot send', async () => {
    const sendFileFromUri = vi.fn().mockResolvedValue({ status: 500, body: '<html>' })
    await expect(
      addSignOffFile(
        { kind: 'run', runId: 'r1' },
        { name: 'a.png', uri: 'file:///a.png' },
        { ...noSender, sendFileFromUri },
      ),
    ).rejects.toMatchObject({ message: SIGN_OFF_FILE_TEXT.failed, status: 500 })
    await expect(
      addSignOffFile(
        { kind: 'run', runId: 'r1' },
        { name: 'a.png', uri: 'file:///a.png' },
        noSender,
      ),
    ).rejects.toMatchObject({ message: SIGN_OFF_FILE_TEXT.noUriSender })
  })

  it('names what the file proves in where it is sent', async () => {
    await addSignOffFile(
      { kind: 'run', runId: 'r1' },
      { name: 'run.log', size: 1, blob: new Blob(['x']) },
      noSender,
      { needsYouItemId: 'ny-0a1b2c3d', testRun: { command: 'npm test', result: 'passed' } },
    )
    expect(client.instance.post.mock.calls[0]?.[0]).toBe(
      '/api/v1/process-runs/r1/sign-off/files?name=run.log&needsYouItemId=ny-0a1b2c3d&testCommand=npm%20test&testResult=passed',
    )
  })
})
