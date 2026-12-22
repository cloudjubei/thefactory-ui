import { beforeEach, describe, expect, it, vi } from 'vitest'

const client = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn(), patch: vi.fn() }))

vi.mock('./generated/client.gen', () => ({ client }))

import {
  readRunSignOffEvidence,
  revealRunSignOffEvidence,
  saveGroupSignOffEvidence,
} from './signOffEvidenceApi'

beforeEach(() => {
  for (const fn of [client.get, client.post, client.patch]) {
    fn.mockReset()
    fn.mockResolvedValue({ data: 'answer' })
  }
})

describe('the sign-off evidence calls', () => {
  it('read a run’s Evidence section', async () => {
    expect(await readRunSignOffEvidence('r 1')).toBe('answer')
    expect(client.get).toHaveBeenCalledWith({
      url: '/api/v1/process-runs/r%201/sign-off/evidence',
      throwOnError: true,
    })
  })

  it('show a run’s evidence folder', async () => {
    expect(await revealRunSignOffEvidence('r1')).toBe('answer')
    expect(client.post).toHaveBeenCalledWith({
      url: '/api/v1/process-runs/r1/sign-off/evidence/reveal',
      throwOnError: true,
    })
  })

  it('set a group’s setting, and clear it with null', async () => {
    await saveGroupSignOffEvidence('g 1', { mode: 'required' })
    await saveGroupSignOffEvidence('g1', null)
    expect(client.patch.mock.calls.map(([call]) => [call.url, call.body])).toEqual([
      ['/api/v1/projects-groups/g%201', { signOffEvidence: { mode: 'required' } }],
      ['/api/v1/projects-groups/g1', { signOffEvidence: null }],
    ])
  })
})
