import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { SignOffOutputTestDetail } from 'thefactory-tools/types'
import { signOffOutputChips, signOffSectionKey } from '../utils/groupSignOff'
import { SIGN_OFF_OUTPUT_TEXT } from '../utils/groupSignOffConstants'
import type { SignOffOutputDocument, SignOffOutputsData } from '../utils/groupSignOffTypes'

const api = vi.hoisted(() => ({
  readSignOffOutput: vi.fn(),
  saveSignOffOutput: vi.fn(),
  rewriteSignOffOutput: vi.fn(),
  readRunSignOffOutputs: vi.fn(),
}))

vi.mock('../api/signOffOutputApi', () => api)

import { SIGN_OFF_OUTPUTS_EMPTY, SignOffOutputsStore } from './signOffOutputsStore'

const KEY = signOffSectionKey('Slack Message', 'be')
const TARGET = { kind: 'run', runId: 'r1' } as const

const view = (
  evidenceId: string | undefined,
  over: { testDetail?: SignOffOutputTestDetail; outputDetail?: SignOffOutputTestDetail } = {},
): SignOffOutputsData => ({
  canEditOutputs: true,
  outputs: [
    {
      label: 'Slack Message',
      perRepo: false,
      ...(over.outputDetail ? { testDetail: over.outputDetail } : {}),
      sections: [
        {
          projectId: 'be',
          ...(evidenceId ? { evidenceId } : {}),
          ...(over.testDetail ? { testDetail: over.testDetail } : {}),
        },
      ],
    },
  ],
})

class TestStore extends SignOffOutputsStore<SignOffOutputsData, typeof SIGN_OFF_OUTPUTS_EMPTY> {
  readonly read = vi.fn<() => Promise<SignOffOutputsData>>()

  constructor() {
    super(TARGET, SIGN_OFF_OUTPUTS_EMPTY)
  }

  protected _readView(): Promise<SignOffOutputsData> {
    return this.read()
  }
}

const doc = (evidenceId: string, text = `text of ${evidenceId}`): SignOffOutputDocument => ({
  evidenceId,
  projectId: 'be',
  label: 'Slack Message',
  text,
  editable: true,
})

const deferred = <T>() => {
  let resolve!: (value: T) => void
  let reject!: (err: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

const refused = (status: number, error: string) => ({
  isAxiosError: true,
  response: { status, data: { error } },
})

const timedOut = {
  isAxiosError: true,
  code: 'ECONNABORTED',
  message: 'timeout of 180000ms exceeded',
}

const opened = async (data: SignOffOutputsData = view('a')) => {
  const s = new TestStore()
  s.read.mockResolvedValue(data)
  await s.refresh()
  return s
}

/** The Tests switch on the one section, as the panel shows it. */
const switchOf = (s: TestStore) => {
  const { data, ...held } = s.getState()
  return signOffOutputChips(data!, held, (id) => id)[0]!.panel.sections[0]!.tests
}

beforeEach(() => {
  for (const fn of Object.values(api)) fn.mockReset()
  api.readSignOffOutput.mockImplementation(async (_t: unknown, id: string) => doc(id))
})

describe('reading', () => {
  it('reads its view, then every written document from where its outputs are kept', async () => {
    const s = await opened()
    expect(s.read).toHaveBeenCalledTimes(1)
    expect(api.readSignOffOutput).toHaveBeenCalledWith(TARGET, 'a')
    expect(s.getState().documents.a?.text).toBe('text of a')
  })
})

describe('a rewrite at another test detail', () => {
  it('shows the detail picked at once, then the new version at that detail', async () => {
    const s = await opened()
    const rewriting = deferred<SignOffOutputDocument>()
    api.rewriteSignOffOutput.mockReturnValueOnce(rewriting.promise)

    const done = s.rewrite(KEY, 'detailed')

    expect(switchOf(s)).toMatchObject({ value: 'detailed', rewriting: true })
    rewriting.resolve(doc('b', 'with counts'))
    expect(await done).toBe(true)
    expect(api.rewriteSignOffOutput).toHaveBeenCalledWith(TARGET, 'a', 'detailed')
    expect(s.getState().documents.b?.text).toBe('with counts')
    expect(s.getState().data?.outputs[0]?.sections[0]).toEqual({
      projectId: 'be',
      evidenceId: 'b',
      testDetail: 'detailed',
    })
    expect(s.getState().testDetails).toEqual({})
    expect(switchOf(s)).toMatchObject({ value: 'detailed', rewriting: false })
  })

  it('after a reload shows the detail the version was rewritten at, not its output’s', async () => {
    const s = await opened(view('b', { testDetail: 'detailed', outputDetail: 'plain' }))

    expect(switchOf(s)?.value).toBe('detailed')
  })

  it('goes back to the detail its version was written at, and says why, when it fails', async () => {
    const s = await opened(view('a', { testDetail: 'detailed' }))
    api.rewriteSignOffOutput.mockRejectedValueOnce(refused(502, 'The model failed.'))

    expect(await s.rewrite(KEY, 'plain')).toBe(false)

    expect(switchOf(s)).toMatchObject({
      value: 'detailed',
      rewriting: false,
      error: 'The model failed.',
    })
    expect(s.read).toHaveBeenCalledTimes(1)
  })

  it('ends a rewrite that takes too long in the failure, the detail before back', async () => {
    const s = await opened(view('a', { outputDetail: 'plain' }))
    api.rewriteSignOffOutput.mockRejectedValueOnce(timedOut)

    expect(await s.rewrite(KEY, 'detailed')).toBe(false)

    expect(switchOf(s)).toMatchObject({
      value: 'plain',
      rewriting: false,
      error: SIGN_OFF_OUTPUT_TEXT.rewriteTimedOut,
    })
  })

  it('reads the view again when its version is gone or the sign-off closed', async () => {
    const s = await opened()
    s.read.mockResolvedValueOnce(view('c'))
    api.rewriteSignOffOutput.mockRejectedValueOnce(refused(404, 'Superseded.'))

    expect(await s.rewrite(KEY, 'detailed')).toBe(false)

    expect(s.getState().rewriteErrors[KEY]).toBe('Superseded.')
    expect(s.getState().documents.c).toBeDefined()
    s.read.mockResolvedValueOnce({ ...view('c'), canEditOutputs: false })
    api.rewriteSignOffOutput.mockRejectedValueOnce(refused(409, 'Decided.'))
    await s.rewrite(KEY, 'detailed')
    expect(s.getState().data?.canEditOutputs).toBe(false)
  })

  it('clears the last failure when tried again', async () => {
    const s = await opened()
    api.rewriteSignOffOutput.mockRejectedValueOnce(refused(502, 'No.'))
    await s.rewrite(KEY, 'detailed')
    const again = deferred<SignOffOutputDocument>()
    api.rewriteSignOffOutput.mockReturnValueOnce(again.promise)

    const done = s.rewrite(KEY, 'detailed')

    expect(s.getState().rewriteErrors).toEqual({})
    again.resolve(doc('b'))
    await done
  })

  it('sends nothing for a section not written, while one is under way, or while it is edited', async () => {
    const empty = await opened(view(undefined))
    expect(await empty.rewrite(KEY, 'detailed')).toBe(false)

    const s = await opened()
    const rewriting = deferred<SignOffOutputDocument>()
    api.rewriteSignOffOutput.mockReturnValueOnce(rewriting.promise)
    const first = s.rewrite(KEY, 'detailed')
    expect(await s.rewrite(KEY, 'plain')).toBe(false)
    rewriting.resolve(doc('b'))
    await first

    const edited = await opened()
    edited.startEdit(KEY)
    expect(await edited.rewrite(KEY, 'detailed')).toBe(false)
    expect(api.rewriteSignOffOutput).toHaveBeenCalledTimes(1)
  })
})

describe('an edit after a rewrite', () => {
  it('keeps the detail the version was rewritten at', async () => {
    const s = await opened(view('a', { testDetail: 'detailed' }))
    api.saveSignOffOutput.mockResolvedValueOnce(doc('b', 'mine'))
    s.startEdit(KEY)
    s.changeDraft(KEY, 'mine')

    expect(await s.saveDraft(KEY)).toBe(true)

    expect(api.saveSignOffOutput).toHaveBeenCalledWith(TARGET, 'a', 'mine')
    expect(s.getState().data?.outputs[0]?.sections[0]).toEqual({
      projectId: 'be',
      evidenceId: 'b',
      testDetail: 'detailed',
    })
    expect(s.getState().drafts).toEqual({})
  })
})
