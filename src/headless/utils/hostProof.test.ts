import { describe, expect, it, vi } from 'vitest'

import {
  emptyHostProofDraft,
  fileHostProof,
  hostProofLine,
  hostProofProblem,
  hostProofSummary,
  hostProofUploads,
} from './hostProof'
import { HOST_PROOF_LOG_NAME, HOST_PROOF_TEXT } from './hostProofConstants'
import type { HostProofDraft } from './hostProofTypes'

const shot = (name: string) => ({ name, size: 1, blob: new Blob(['x']) })
const draft = (over: Partial<HostProofDraft> = {}): HostProofDraft => ({
  ...emptyHostProofDraft(),
  ...over,
})
const testRun = (over: Partial<HostProofDraft> = {}) =>
  draft({ mode: 'test-run', testCommand: 'npm test', ...over })

describe('emptyHostProofDraft', () => {
  it('starts on files, nothing given, a test run passing', () => {
    expect(emptyHostProofDraft()).toEqual({
      mode: 'files',
      files: [],
      label: '',
      featureId: '',
      testCommand: '',
      testCommit: '',
      testResult: 'passed',
      testLog: '',
    })
  })
})

describe('hostProofProblem', () => {
  it('asks for a file before files can be filed', () => {
    expect(hostProofProblem(draft())).toBe(HOST_PROOF_TEXT.needsFile)
    expect(hostProofProblem(draft({ files: [shot('a.png')] }))).toBeUndefined()
  })

  it('asks for the command of a test run', () => {
    expect(hostProofProblem(testRun({ testCommand: '  ' }))).toBe(HOST_PROOF_TEXT.needsCommand)
  })

  it('asks for a commit that is a sha, taking none', () => {
    expect(hostProofProblem(testRun({ testCommit: 'main' }))).toBe(HOST_PROOF_TEXT.badCommit)
    expect(hostProofProblem(testRun({ testCommit: ' e9b1b62 ' }))).toBeUndefined()
    expect(hostProofProblem(testRun())).toBeUndefined()
  })
})

describe('hostProofUploads', () => {
  it('files each file against the item, with no label when there are several', () => {
    const uploads = hostProofUploads(
      draft({ files: [shot('a.png'), shot('b.png')], label: 'After reload' }),
      { needsYouItemId: 'ny-0a1b2c3d' },
    )
    expect(uploads.map((u) => [u.file.name, u.proof])).toEqual([
      ['a.png', { needsYouItemId: 'ny-0a1b2c3d' }],
      ['b.png', { needsYouItemId: 'ny-0a1b2c3d' }],
    ])
  })

  it('labels one file, against the feature chosen', () => {
    const [upload] = hostProofUploads(
      draft({ files: [shot('a.png')], label: ' After reload ', featureId: 'f1' }),
      {},
    )
    expect(upload?.proof).toEqual({ featureId: 'f1', label: 'After reload' })
  })

  it('files a test run as its log, with the run’s command, commit and result', async () => {
    const [upload, ...rest] = hostProofUploads(
      testRun({
        testCommit: ' E9B1B62 ',
        testResult: 'failed',
        testLog: '1 failed',
        label: 'e2e',
      }),
      { needsYouItemId: 'ny-0a1b2c3d' },
    )
    expect(rest).toEqual([])
    expect(upload?.file.name).toBe(HOST_PROOF_LOG_NAME)
    expect(upload?.proof).toEqual({
      needsYouItemId: 'ny-0a1b2c3d',
      label: 'e2e',
      testRun: { command: 'npm test', commit: 'e9b1b62', result: 'failed' },
    })
    const file = upload!.file as { blob: Blob; size: number }
    expect(await file.blob.text()).toBe('1 failed')
    expect(file.size).toBe(8)
  })

  it('writes the command and result as the log when none was pasted', async () => {
    const [upload] = hostProofUploads(testRun(), {})
    expect(await (upload!.file as { blob: Blob }).blob.text()).toBe('$ npm test\npassed\n')
  })
})

describe('hostProofSummary', () => {
  it('is the label when given', () => {
    expect(hostProofSummary(draft({ label: ' Saved goal ', files: [shot('a.png')] }))).toBe(
      'Saved goal',
    )
  })

  it('says how a test run ended', () => {
    expect(hostProofSummary(testRun())).toBe(HOST_PROOF_TEXT.testRunSummary('npm test', 'passed'))
  })

  it('counts the files filed', () => {
    expect(hostProofSummary(draft({ files: [shot('a.png')] }))).toBe(
      HOST_PROOF_TEXT.filesSummary(1),
    )
    expect(hostProofSummary(draft({ files: [shot('a'), shot('b')] }))).toBe(
      HOST_PROOF_TEXT.filesSummary(2),
    )
  })
})

describe('hostProofLine', () => {
  it('says a host test run in a line', () => {
    expect(
      hostProofLine({
        testRun: { command: 'npm test', commit: 'e9b1b62aa', result: 'passed' },
        ranOn: 'host',
      }),
    ).toBe('`npm test` at e9b1b62: passed · on the host')
  })

  it('says only where it ran, without a test run', () => {
    expect(hostProofLine({ ranOn: 'host' })).toBe('on the host')
    expect(hostProofLine({})).toBeUndefined()
  })
})

describe('fileHostProof', () => {
  it('files each upload in turn, then settles the item citing every one', async () => {
    const add = vi
      .fn()
      .mockResolvedValueOnce({ evidenceId: 'ev-1' })
      .mockResolvedValueOnce({ evidenceId: 'ev-2' })
    const settle = vi.fn().mockResolvedValue(true)
    const uploads = hostProofUploads(draft({ files: [shot('a'), shot('b')] }), {})
    expect(await fileHostProof(uploads, add, settle)).toEqual({
      ok: true,
      evidenceIds: ['ev-1', 'ev-2'],
    })
    expect(add).toHaveBeenNthCalledWith(1, uploads[0]!.file, uploads[0]!.proof)
    expect(settle).toHaveBeenCalledWith(['ev-1', 'ev-2'])
  })

  it('stops at a file not filed, settling nothing', async () => {
    const add = vi
      .fn()
      .mockResolvedValueOnce({ evidenceId: 'ev-1' })
      .mockResolvedValueOnce(undefined)
    const settle = vi.fn()
    const uploads = hostProofUploads(draft({ files: [shot('a'), shot('b'), shot('c')] }), {})
    expect(await fileHostProof(uploads, add, settle)).toEqual({
      ok: false,
      error: HOST_PROOF_TEXT.notFiled('b'),
      evidenceIds: ['ev-1'],
    })
    expect(add).toHaveBeenCalledTimes(2)
    expect(settle).not.toHaveBeenCalled()
  })

  it('says the item was not settled when the decision is refused', async () => {
    const add = vi.fn().mockResolvedValue({ evidenceId: 'ev-1' })
    const uploads = hostProofUploads(draft({ files: [shot('a')] }), {})
    expect(await fileHostProof(uploads, add, vi.fn().mockResolvedValue(false))).toEqual({
      ok: false,
      error: HOST_PROOF_TEXT.notSettled,
      evidenceIds: ['ev-1'],
    })
  })

  it('files without settling anything when there is nothing to settle', async () => {
    const add = vi.fn().mockResolvedValue({ evidenceId: 'ev-1' })
    const uploads = hostProofUploads(draft({ files: [shot('a')] }), {})
    expect(await fileHostProof(uploads, add)).toEqual({ ok: true, evidenceIds: ['ev-1'] })
  })
})
