import { beforeEach, describe, expect, it, vi } from 'vitest'

const client = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn(), put: vi.fn() }))

vi.mock('./generated/client.gen', () => ({ client }))

import { SIGN_OFF_OUTPUT_REWRITE_TIMEOUT_MS } from '../utils/groupSignOffConstants'
import {
  readRunSignOffOutputs,
  readSignOffOutput,
  rewriteSignOffOutput,
  saveSignOffOutput,
} from './signOffOutputApi'

const GROUP = { kind: 'group', groupRunId: 'g 1' } as const
const RUN = { kind: 'run', runId: 'r1' } as const

beforeEach(() => {
  for (const fn of [client.get, client.post, client.put]) {
    fn.mockReset()
    fn.mockResolvedValue({ data: 'answer' })
  }
})

describe('the sign-off output calls', () => {
  it('read a single run’s outputs from its sign-off', async () => {
    expect(await readRunSignOffOutputs('r 1')).toBe('answer')
    expect(client.get).toHaveBeenCalledWith({
      url: '/api/v1/process-runs/r%201/sign-off/outputs',
      throwOnError: true,
    })
  })

  it.each([
    ['a group run’s', GROUP, '/api/v1/process-group-runs/g%201/outputs/ev%2F1'],
    ['a single run’s', RUN, '/api/v1/process-runs/r1/outputs/ev%2F1'],
  ])('read and save one of %s outputs by its version', async (_name, target, url) => {
    expect(await readSignOffOutput(target, 'ev/1')).toBe('answer')
    expect(client.get).toHaveBeenCalledWith({ url, throwOnError: true })
    expect(await saveSignOffOutput(target, 'ev/1', 'new text')).toBe('answer')
    expect(client.put).toHaveBeenCalledWith({
      url,
      body: { text: 'new text' },
      headers: { 'Content-Type': 'application/json' },
      throwOnError: true,
    })
  })

  it.each([
    ['a group run’s', GROUP, '/api/v1/process-group-runs/g%201/outputs/ev%2F1/rewrite'],
    ['a single run’s', RUN, '/api/v1/process-runs/r1/outputs/ev%2F1/rewrite'],
  ])(
    'rewrite one of %s outputs at a test detail, waiting for the model no longer than the limit',
    async (_name, target, url) => {
      expect(await rewriteSignOffOutput(target, 'ev/1', 'detailed')).toBe('answer')
      expect(client.post).toHaveBeenCalledWith({
        url,
        body: { testDetail: 'detailed' },
        headers: { 'Content-Type': 'application/json' },
        timeout: SIGN_OFF_OUTPUT_REWRITE_TIMEOUT_MS,
        throwOnError: true,
      })
    },
  )
})
