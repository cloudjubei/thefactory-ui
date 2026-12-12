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

  it('takes a file left out of the open edit at once, flags what still speaks of it, and undoes both', async () => {
    const key = signOffSectionKey('PR Text', 'be')
    api.readRunSignOffOutputs.mockResolvedValue(view)
    api.readSignOffOutput.mockResolvedValue({
      evidenceId: 'a',
      projectId: 'be',
      label: 'PR Text',
      text: 'Filed',
      editable: true,
    })
    const s = new RunSignOffOutputsStore('r1')
    await s.refresh()
    s.startEdit(key)
    s.changeDraft(key, 'See `&be/evidence/e1` here')

    const undo = s.leaveOutFile({ evidenceId: 'e1', names: ['Shot'] })

    expect(s.getState().drafts[key]?.text).toBe('See here')
    expect(s.getState().attachmentFlags).toEqual({ [key]: [{ name: 'Shot', lines: ['See here'] }] })
    undo()
    expect(s.getState().drafts[key]?.text).toBe('See `&be/evidence/e1` here')
    expect(s.getState().attachmentFlags).toEqual({})
  })

  it('changes nothing for a file left out before anything was read', () => {
    const s = new RunSignOffOutputsStore('r1')
    const before = s.getState()
    s.leaveOutFile({ evidenceId: 'e1', names: ['Shot'] })()
    expect(s.getState()).toBe(before)
  })
})
