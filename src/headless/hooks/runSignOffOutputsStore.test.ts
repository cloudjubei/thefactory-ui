import { beforeEach, describe, expect, it, vi } from 'vitest'
import { signOffSectionKey } from '../utils/groupSignOff'
import type { SignOffOutputsData } from '../utils/groupSignOffTypes'

const api = vi.hoisted(() => ({
  readSignOffOutput: vi.fn(),
  saveSignOffOutput: vi.fn(),
  rewriteSignOffOutput: vi.fn(),
  readRunSignOffOutputs: vi.fn(),
}))

vi.mock('../api/signOffOutputApi', () => api)

import { RunSignOffOutputsStore } from './runSignOffOutputsStore'

const RUN = { kind: 'run', runId: 'r1' }

const view: SignOffOutputsData = {
  canEditOutputs: true,
  outputs: [{ label: 'PR Text', perRepo: true, sections: [{ projectId: 'be', evidenceId: 'a' }] }],
}

beforeEach(() => {
  for (const fn of Object.values(api)) fn.mockReset()
})

describe('RunSignOffOutputsStore', () => {
  it('reads the run’s own outputs, and each document under the run', async () => {
    api.readRunSignOffOutputs.mockResolvedValue(view)
    api.readSignOffOutput.mockResolvedValue({
      evidenceId: 'a',
      projectId: 'be',
      label: 'PR Text',
      text: 'Words',
      editable: true,
    })
    const s = new RunSignOffOutputsStore('r1')

    await s.refresh()

    expect(api.readRunSignOffOutputs).toHaveBeenCalledWith('r1')
    expect(api.readSignOffOutput).toHaveBeenCalledWith(RUN, 'a')
    expect(s.getState().data).toEqual(view)
    expect(s.getState().documents.a?.text).toBe('Words')
  })

  it('rewrites under the run', async () => {
    api.readRunSignOffOutputs.mockResolvedValue(view)
    api.readSignOffOutput.mockResolvedValue({ evidenceId: 'a', text: 'x', editable: true })
    api.rewriteSignOffOutput.mockResolvedValue({ evidenceId: 'b', text: 'y', editable: true })
    const s = new RunSignOffOutputsStore('r1')
    await s.refresh()

    expect(await s.rewrite(signOffSectionKey('PR Text', 'be'), 'detailed')).toBe(true)

    expect(api.rewriteSignOffOutput).toHaveBeenCalledWith(RUN, 'a', 'detailed')
    expect(s.getState().data?.outputs[0]?.sections[0]).toMatchObject({
      evidenceId: 'b',
      testDetail: 'detailed',
    })
  })
})
