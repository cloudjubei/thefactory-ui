import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  groupReviewHandoffView,
  groupSignOffScreen,
  signOffSectionKey,
} from '../utils/groupSignOff'
import type { GroupSignOffData, SignOffOutputDocument } from '../utils/groupSignOffTypes'

const api = vi.hoisted(() => ({
  readGroupSignOff: vi.fn(),
  decideGroupSignOff: vi.fn(),
  deliverGroupReviewHandoff: vi.fn(),
  retryGroupSignOff: vi.fn(),
  bringInGroupSignOffPushed: vi.fn(),
  readSignOffOutput: vi.fn(),
  saveSignOffOutput: vi.fn(),
  readSignOffAttachment: vi.fn(),
  completeGroupSignOff: vi.fn(),
}))

vi.mock('../api/groupSignOffApi', () => api)
vi.mock('../api/signOffOutputApi', () => api)

import { GroupSignOffStore } from './groupSignOffStore'

const KEY = signOffSectionKey('PR Text', 'be')
const GROUP = { kind: 'group', groupRunId: 'g1' }

const view = (evidenceId: string | undefined, over: Partial<GroupSignOffData> = {}) =>
  ({
    groupRunId: 'g1',
    title: 'Work',
    status: 'parked',
    canDecide: true,
    canRetry: false,
    canEditOutputs: true,
    tickets: [],
    repos: [],
    outputs: [
      {
        label: 'PR Text',
        perRepo: true,
        sections: [{ projectId: 'be', ...(evidenceId ? { evidenceId } : {}) }],
      },
    ],
    goingLive: { steps: [], words: '' },
    walkthrough: [],
    attachments: [],
    leftForYou: { clean: true, needsYou: 0, followUps: 0, changes: 0 },
    ...over,
  }) as GroupSignOffData

const doc = (evidenceId: string, text = `text of ${evidenceId}`): SignOffOutputDocument => ({
  evidenceId,
  projectId: 'be',
  label: 'PR Text',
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

const store = () => new GroupSignOffStore('g1', () => 'web')

const opened = async (evidenceId = 'a') => {
  api.readGroupSignOff.mockResolvedValueOnce(view(evidenceId))
  const s = store()
  await s.refresh()
  return s
}

beforeEach(() => {
  for (const fn of Object.values(api)) fn.mockReset()
  api.readSignOffOutput.mockImplementation(async (_g: string, id: string) => doc(id))
})

describe('reading the sign-off', () => {
  it('reads the view, then every written document', async () => {
    const s = await opened()
    expect(s.getState().data?.title).toBe('Work')
    expect(s.getState().documents.a?.text).toBe('text of a')
  })

  it('reads a document once across reads of the view', async () => {
    const s = await opened()
    api.readGroupSignOff.mockResolvedValueOnce(view('a'))
    await s.refresh()
    expect(api.readSignOffOutput).toHaveBeenCalledTimes(1)
  })

  it('reads nothing for a section not written', async () => {
    api.readGroupSignOff.mockResolvedValueOnce(view(undefined))
    await store().refresh()
    expect(api.readSignOffOutput).not.toHaveBeenCalled()
  })

  it('folds events during a read into one more read', async () => {
    const first = deferred<GroupSignOffData>()
    api.readGroupSignOff.mockReturnValueOnce(first.promise).mockResolvedValue(view('b'))
    const s = store()
    const reading = s.refresh()
    void s.refresh()
    void s.refresh()
    first.resolve(view('a'))
    await reading
    expect(api.readGroupSignOff).toHaveBeenCalledTimes(2)
    expect(s.getState().data?.outputs[0]?.sections[0]?.evidenceId).toBe('b')
  })

  it('says why it could not be read, and keeps what it showed', async () => {
    const s = await opened()
    api.readGroupSignOff.mockRejectedValueOnce(refused(500, 'Disk full.'))
    await s.refresh()
    expect(s.getState().readError).toBe('Disk full.')
    expect(s.getState().data).toBeDefined()
    api.readGroupSignOff.mockResolvedValueOnce(view('a'))
    await s.refresh()
    expect(s.getState().readError).toBeNull()
  })

  it('reads the view again when a document was superseded, then the new one', async () => {
    api.readGroupSignOff.mockResolvedValueOnce(view('old')).mockResolvedValueOnce(view('new'))
    api.readSignOffOutput.mockImplementation(async (_g: string, id: string) => {
      if (id === 'old') throw refused(404, 'Superseded.')
      return doc(id)
    })
    const s = store()
    await s.refresh()
    expect(s.getState().documents.new?.text).toBe('text of new')
    expect(s.getState().documentErrors).toEqual({})
  })

  it('stops asking when the view keeps naming a version that is gone', async () => {
    api.readGroupSignOff.mockResolvedValue(view('old'))
    api.readSignOffOutput.mockRejectedValue(refused(404, 'Superseded.'))
    const s = store()
    await s.refresh()
    expect(api.readGroupSignOff).toHaveBeenCalledTimes(2)
    expect(s.getState().documentErrors[KEY]).toBe('Superseded.')
  })

  it('says a document could not be read, and clears that once it can', async () => {
    api.readGroupSignOff.mockResolvedValue(view('a'))
    api.readSignOffOutput.mockRejectedValueOnce(refused(500, 'Nope.'))
    const s = store()
    await s.refresh()
    expect(s.getState().documentErrors[KEY]).toBe('Nope.')
    await s.refresh()
    expect(s.getState().documentErrors).toEqual({})
    expect(s.getState().documents.a).toBeDefined()
  })
})

describe('an edit', () => {
  it('starts from the document as it stands, and changes as typed', async () => {
    const s = await opened()
    s.startEdit(KEY)
    expect(s.getState().drafts[KEY]).toEqual({ text: 'text of a', baseEvidenceId: 'a' })
    s.changeDraft(KEY, 'mine')
    expect(s.getState().drafts[KEY]?.text).toBe('mine')
  })

  it('does not start on a section with no document, nor restart over one going', async () => {
    api.readGroupSignOff.mockResolvedValueOnce(view(undefined))
    const empty = store()
    await empty.refresh()
    empty.startEdit(KEY)
    expect(empty.getState().drafts).toEqual({})
    const s = await opened()
    s.startEdit(KEY)
    s.changeDraft(KEY, 'mine')
    s.startEdit(KEY)
    expect(s.getState().drafts[KEY]?.text).toBe('mine')
  })

  it('goes on cancel', async () => {
    const s = await opened()
    s.startEdit(KEY)
    s.cancelEdit(KEY)
    expect(s.getState().drafts).toEqual({})
  })

  it('saves on the version it started from, and takes the new version the answer gives', async () => {
    const s = await opened()
    s.startEdit(KEY)
    s.changeDraft(KEY, 'mine')
    api.saveSignOffOutput.mockResolvedValueOnce(doc('b', 'mine'))
    api.readGroupSignOff.mockResolvedValueOnce(view('b'))
    expect(await s.saveDraft(KEY)).toBe(true)
    expect(api.saveSignOffOutput).toHaveBeenCalledWith(GROUP, 'a', 'mine')
    expect(s.getState().drafts).toEqual({})
    expect(s.getState().documents.b?.text).toBe('mine')
    expect(s.getState().data?.outputs[0]?.sections[0]?.evidenceId).toBe('b')
    expect(s.getState().saving).toEqual([])
  })

  it('never sends what the route would refuse', async () => {
    const s = await opened()
    s.startEdit(KEY)
    s.changeDraft(KEY, '  ')
    expect(await s.saveDraft(KEY)).toBe(false)
    expect(api.saveSignOffOutput).not.toHaveBeenCalled()
  })

  it('is not saved twice at once', async () => {
    const s = await opened()
    s.startEdit(KEY)
    s.changeDraft(KEY, 'mine')
    const saving = deferred<SignOffOutputDocument>()
    api.saveSignOffOutput.mockReturnValueOnce(saving.promise)
    api.readGroupSignOff.mockResolvedValue(view('b'))
    const first = s.saveDraft(KEY)
    expect(await s.saveDraft(KEY)).toBe(false)
    saving.resolve(doc('b', 'mine'))
    await first
    expect(api.saveSignOffOutput).toHaveBeenCalledTimes(1)
  })

  it('survives a read of the view that moved the version, and says so', async () => {
    const s = await opened()
    s.startEdit(KEY)
    s.changeDraft(KEY, 'mine')
    api.readGroupSignOff.mockResolvedValueOnce(view('b'))
    await s.refresh()
    expect(s.getState().drafts[KEY]).toEqual({
      text: 'mine',
      baseEvidenceId: 'a',
      notice: 'changed',
    })
  })

  it('survives a read that says the sign-off was decided, and says so', async () => {
    const s = await opened()
    s.startEdit(KEY)
    s.changeDraft(KEY, 'mine')
    api.readGroupSignOff.mockResolvedValueOnce(view('a', { canEditOutputs: false }))
    await s.refresh()
    expect(s.getState().drafts[KEY]).toMatchObject({ text: 'mine', notice: 'closed' })
  })

  it('keeps the text when its version was superseded on save, and reads the view again', async () => {
    const s = await opened()
    s.startEdit(KEY)
    s.changeDraft(KEY, 'mine')
    api.saveSignOffOutput.mockRejectedValueOnce(refused(404, 'Superseded.'))
    api.readGroupSignOff.mockResolvedValueOnce(view('b'))
    expect(await s.saveDraft(KEY)).toBe(false)
    expect(s.getState().drafts[KEY]).toMatchObject({ text: 'mine', notice: 'changed' })
    expect(s.getState().documents.b).toBeDefined()
  })

  it('keeps the text when the sign-off closed on save', async () => {
    const s = await opened()
    s.startEdit(KEY)
    s.changeDraft(KEY, 'mine')
    api.saveSignOffOutput.mockRejectedValueOnce(refused(409, 'Decided.'))
    api.readGroupSignOff.mockResolvedValueOnce(view('a', { canEditOutputs: false }))
    expect(await s.saveDraft(KEY)).toBe(false)
    expect(s.getState().drafts[KEY]).toMatchObject({ text: 'mine', notice: 'closed' })
  })

  it('says the sign-off closed even when the read after it fails', async () => {
    const s = await opened()
    s.startEdit(KEY)
    s.changeDraft(KEY, 'mine')
    api.saveSignOffOutput.mockRejectedValueOnce(refused(409, 'Decided.'))
    api.readGroupSignOff.mockRejectedValueOnce(refused(500, 'Down.'))
    await s.saveDraft(KEY)
    expect(s.getState().drafts[KEY]).toMatchObject({ text: 'mine', notice: 'closed' })
  })

  it('keeps the text and the reason when a save failed some other way', async () => {
    const s = await opened()
    s.startEdit(KEY)
    s.changeDraft(KEY, 'mine')
    api.saveSignOffOutput.mockRejectedValueOnce(refused(500, 'Disk full.'))
    expect(await s.saveDraft(KEY)).toBe(false)
    expect(s.getState().drafts[KEY]).toMatchObject({ text: 'mine', error: 'Disk full.' })
    expect(s.getState().saving).toEqual([])
  })

  it('clears a save’s error as the person types', async () => {
    const s = await opened()
    s.startEdit(KEY)
    s.changeDraft(KEY, 'mine')
    api.saveSignOffOutput.mockRejectedValueOnce(refused(500, 'Disk full.'))
    await s.saveDraft(KEY)
    s.changeDraft(KEY, 'mine!')
    expect(s.getState().drafts[KEY]?.error).toBeUndefined()
  })

  it('goes over the new version when the person keeps it', async () => {
    const s = await opened()
    s.startEdit(KEY)
    s.changeDraft(KEY, 'mine')
    api.readGroupSignOff.mockResolvedValueOnce(view('b'))
    await s.refresh()
    api.saveSignOffOutput.mockResolvedValueOnce(doc('c', 'mine'))
    api.readGroupSignOff.mockResolvedValueOnce(view('c'))
    expect(await s.keepEdit(KEY)).toBe(true)
    expect(api.saveSignOffOutput).toHaveBeenCalledWith(GROUP, 'b', 'mine')
    expect(s.getState().drafts).toEqual({})
  })

  it('cannot be kept over a section that no longer has a version', async () => {
    const s = await opened()
    s.startEdit(KEY)
    s.changeDraft(KEY, 'mine')
    api.readGroupSignOff.mockResolvedValueOnce(view(undefined))
    await s.refresh()
    expect(await s.keepEdit(KEY)).toBe(false)
    expect(s.getState().drafts[KEY]?.text).toBe('mine')
  })

  it('is not undone by a read that started before the save', async () => {
    const s = await opened()
    s.startEdit(KEY)
    s.changeDraft(KEY, 'mine')
    const stale = deferred<GroupSignOffData>()
    api.readGroupSignOff.mockReturnValueOnce(stale.promise).mockResolvedValue(view('b'))
    const reading = s.refresh()
    api.saveSignOffOutput.mockResolvedValueOnce(doc('b', 'mine'))
    await s.saveDraft(KEY)
    stale.resolve(view('a'))
    await reading
    expect(s.getState().data?.outputs[0]?.sections[0]?.evidenceId).toBe('b')
  })
})

describe('the decision', () => {
  it('sends who took it and shows the answer, without reading again', async () => {
    const s = await opened()
    api.decideGroupSignOff.mockResolvedValueOnce(
      view('a', { canDecide: false, canEditOutputs: false }),
    )
    expect(await s.decide({ choice: 'approve' })).toBe(true)
    expect(api.decideGroupSignOff).toHaveBeenCalledWith('g1', {
      choice: 'approve',
      decidedVia: 'web',
    })
    expect(s.getState().data?.canDecide).toBe(false)
    expect(s.getState().acting).toBeUndefined()
  })

  it('says the client it was taken on', async () => {
    api.readGroupSignOff.mockResolvedValueOnce(view('a'))
    const s = new GroupSignOffStore('g1', () => 'mobile')
    await s.refresh()
    api.decideGroupSignOff.mockResolvedValueOnce(view('a'))
    await s.decide({ choice: 'reject' })
    expect(api.decideGroupSignOff).toHaveBeenCalledWith('g1', {
      choice: 'reject',
      decidedVia: 'mobile',
    })
  })

  it('shows it is on its way', async () => {
    const s = await opened()
    const deciding = deferred<GroupSignOffData>()
    api.decideGroupSignOff.mockReturnValueOnce(deciding.promise)
    const sent = s.decide({ choice: 'reject' })
    expect(s.getState().acting).toBe('reject')
    deciding.resolve(view('a'))
    await sent
  })

  it('takes one decision at a time', async () => {
    const s = await opened()
    const deciding = deferred<GroupSignOffData>()
    api.decideGroupSignOff.mockReturnValueOnce(deciding.promise)
    const sent = s.decide({ choice: 'approve' })
    expect(await s.decide({ choice: 'reject' })).toBe(false)
    deciding.resolve(view('a'))
    await sent
    expect(api.decideGroupSignOff).toHaveBeenCalledTimes(1)
  })

  it('says why it was refused, and reads where things stand', async () => {
    const s = await opened()
    api.decideGroupSignOff.mockRejectedValueOnce(refused(400, 'Not ready.'))
    api.readGroupSignOff.mockResolvedValueOnce(view('a', { canDecide: false }))
    expect(await s.decide({ choice: 'approve' })).toBe(false)
    expect(s.getState().actionError).toBe('Not ready.')
    expect(s.getState().data?.canDecide).toBe(false)
  })

  it('clears the last refusal on the next decision', async () => {
    const s = await opened()
    api.decideGroupSignOff.mockRejectedValueOnce(refused(400, 'Not ready.'))
    api.readGroupSignOff.mockResolvedValueOnce(view('a'))
    await s.decide({ choice: 'approve' })
    api.decideGroupSignOff.mockResolvedValueOnce(view('a'))
    await s.decide({ choice: 'approve' })
    expect(s.getState().actionError).toBeNull()
  })

  it('is not undone by a read that started before it', async () => {
    const s = await opened()
    const stale = deferred<GroupSignOffData>()
    api.readGroupSignOff
      .mockReturnValueOnce(stale.promise)
      .mockResolvedValue(view('a', { canDecide: false }))
    const reading = s.refresh()
    api.decideGroupSignOff.mockResolvedValueOnce(view('a', { canDecide: false }))
    await s.decide({ choice: 'approve' })
    const seen: boolean[] = []
    s.subscribe(() => seen.push(s.getState().data?.canDecide === true))
    stale.resolve(view('a', { canDecide: true }))
    await reading
    expect(seen).not.toContain(true)
    expect(s.getState().data?.canDecide).toBe(false)
  })

  it('tells of an edit the decision closed', async () => {
    const s = await opened()
    s.startEdit(KEY)
    s.changeDraft(KEY, 'mine')
    api.decideGroupSignOff.mockResolvedValueOnce(
      view('a', { canDecide: false, canEditOutputs: false }),
    )
    await s.decide({ choice: 'request-changes', legId: 'be' })
    expect(s.getState().drafts[KEY]).toMatchObject({ text: 'mine', notice: 'closed' })
  })

  it('retries on the sign-off’s route, and says why not', async () => {
    const s = await opened()
    api.retryGroupSignOff.mockResolvedValueOnce(view('a', { canRetry: false }))
    expect(await s.retry()).toBe(true)
    api.retryGroupSignOff.mockRejectedValueOnce(refused(400, 'Nothing failed.'))
    api.readGroupSignOff.mockResolvedValueOnce(view('a'))
    expect(await s.retry()).toBe(false)
    expect(s.getState().actionError).toBe('Nothing failed.')
  })

  it('brings their commits in on the sign-off’s route, and says why not', async () => {
    const s = await opened()
    api.bringInGroupSignOffPushed.mockResolvedValueOnce(view('a', { canRetry: false }))
    expect(await s.bringInPushed()).toBe(true)
    expect(api.bringInGroupSignOffPushed).toHaveBeenCalledWith('g1')
    api.bringInGroupSignOffPushed.mockRejectedValueOnce(refused(400, 'No push was refused.'))
    api.readGroupSignOff.mockResolvedValueOnce(view('a'))
    expect(await s.bringInPushed()).toBe(false)
    expect(s.getState().actionError).toBe('No push was refused.')
  })
})

describe('review handoff delivery', () => {
  const handoffView = (delivery: NonNullable<GroupSignOffData['reviewHandoff']>['delivery']) =>
    view(undefined, {
      reviewHandoff: {
        offered: true,
        text: 'Review the PRs',
        problems: [],
        delivery,
        ...(delivery === 'failed' ? { deliveryDetail: 'Slack rejected the request.' } : {}),
      },
    })
  const readyToSend = async (initial = handoffView('ready')) => {
    api.readGroupSignOff.mockResolvedValueOnce(initial)
    const s = store()
    await s.refresh()
    return s
  }
  const projected = (s: GroupSignOffStore) =>
    groupReviewHandoffView(s.getState().data!, s.getState())

  it('marks the request pending synchronously and retries only after a recorded refusal', async () => {
    const s = await readyToSend()
    const pending = deferred<GroupSignOffData>()
    api.deliverGroupReviewHandoff.mockReturnValueOnce(pending.promise)
    const send = s.deliverHandoff('send')
    expect(projected(s)).toMatchObject({ pending: 'send', delivery: 'ready' })
    expect(await s.deliverHandoff('send')).toBe(false)
    api.readGroupSignOff.mockResolvedValueOnce(handoffView('failed'))
    pending.reject(refused(400, 'Slack rejected the request.'))
    expect(await send).toBe(false)
    expect(projected(s)).toMatchObject({ delivery: 'failed', action: 'send' })
    api.deliverGroupReviewHandoff.mockResolvedValueOnce(handoffView('posted'))
    await s.deliverHandoff('send')
    expect(api.deliverGroupReviewHandoff).toHaveBeenCalledTimes(2)
    expect(projected(s)).toMatchObject({ delivery: 'posted', action: 'resume-tracking' })
  })

  it('restores Retry on reconnect when a later read confirms the same refusal', async () => {
    const s = await readyToSend()
    api.deliverGroupReviewHandoff.mockRejectedValueOnce(refused(400, 'Slack rejected the request.'))
    api.readGroupSignOff.mockRejectedValueOnce(new Error('Offline'))
    expect(await s.deliverHandoff('send')).toBe(false)
    expect(projected(s)).toMatchObject({ delivery: 'uncertain' })
    expect(projected(s)?.action).toBeUndefined()

    api.readGroupSignOff.mockResolvedValueOnce(handoffView('ready'))
    await s.refresh()
    expect(projected(s)?.action).toBeUndefined()
    expect(await s.deliverHandoff('send')).toBe(false)
    expect(api.deliverGroupReviewHandoff).toHaveBeenCalledTimes(1)

    api.readGroupSignOff.mockResolvedValueOnce(handoffView('failed'))
    await s.refresh()
    expect(projected(s)).toMatchObject({ delivery: 'failed', action: 'send' })
  })

  it.each([
    { initial: 'ready', error: 'The handoff preview changed.' },
    { initial: 'failed', error: 'The handoff preview changed.' },
  ] as const)(
    'does not reuse a previous or unrelated failure after a 400 from $initial',
    async ({ initial, error }) => {
      const s = await readyToSend(handoffView(initial))
      api.deliverGroupReviewHandoff.mockRejectedValueOnce(refused(400, error))
      api.readGroupSignOff.mockResolvedValueOnce(handoffView('failed'))
      expect(await s.deliverHandoff('send')).toBe(false)
      expect(projected(s)).toMatchObject({ delivery: 'uncertain' })
      api.readGroupSignOff.mockResolvedValueOnce(handoffView('failed'))
      await s.refresh()
      expect(projected(s)?.action).toBeUndefined()
      expect(await s.deliverHandoff('send')).toBe(false)
      expect(api.deliverGroupReviewHandoff).toHaveBeenCalledTimes(1)
    },
  )

  it.each(['immediate read', 'reconnect'])(
    'offers a deliberate Retry without confirming an identical second refusal on %s',
    async (read) => {
      const s = await readyToSend()
      const detail = 'Slack rejected the request.'
      api.deliverGroupReviewHandoff.mockRejectedValueOnce(refused(400, detail))
      api.readGroupSignOff.mockResolvedValueOnce(handoffView('failed'))
      expect(await s.deliverHandoff('send')).toBe(false)
      expect(projected(s)).toMatchObject({ delivery: 'failed', action: 'send' })

      api.deliverGroupReviewHandoff.mockRejectedValueOnce(refused(400, detail))
      if (read === 'reconnect') api.readGroupSignOff.mockRejectedValueOnce(new Error('Offline'))
      else api.readGroupSignOff.mockResolvedValueOnce(handoffView('failed'))
      expect(await s.deliverHandoff('send')).toBe(false)
      if (read === 'reconnect') {
        expect(projected(s)).toMatchObject({ delivery: 'uncertain', detail })
        expect(await s.deliverHandoff('send')).toBe(false)
        api.readGroupSignOff.mockResolvedValueOnce(handoffView('ready'))
        await s.refresh()
        expect(projected(s)?.action).toBeUndefined()
        api.readGroupSignOff.mockResolvedValueOnce(handoffView('failed'))
        await s.refresh()
      }
      expect(projected(s)).toMatchObject({
        delivery: 'uncertain',
        detail,
        action: 'send',
        retryWithRisk: true,
      })
      expect(api.readGroupSignOff).toHaveBeenCalledTimes(read === 'reconnect' ? 5 : 3)
      expect(api.deliverGroupReviewHandoff).toHaveBeenCalledTimes(2)

      api.deliverGroupReviewHandoff.mockResolvedValueOnce(handoffView('posted'))
      await s.deliverHandoff('send')
      expect(api.deliverGroupReviewHandoff).toHaveBeenCalledTimes(3)
      expect(projected(s)).toMatchObject({ delivery: 'posted', action: 'resume-tracking' })
    },
  )

  it('does not offer a deliberate Retry after the backend explicitly reports uncertainty', async () => {
    const s = await readyToSend(handoffView('failed'))
    api.deliverGroupReviewHandoff.mockRejectedValueOnce(refused(400, 'Slack rejected the request.'))
    api.readGroupSignOff.mockResolvedValueOnce(handoffView('uncertain'))
    expect(await s.deliverHandoff('send')).toBe(false)
    api.readGroupSignOff.mockResolvedValueOnce(handoffView('failed'))
    await s.refresh()
    expect(projected(s)?.action).toBeUndefined()
    expect(api.deliverGroupReviewHandoff).toHaveBeenCalledTimes(1)
  })

  it.each(['ready', 'failed', 'uncertain', 'manual-only', 'unavailable'] as const)(
    'never blindly resends after a transport error and a %s read',
    async (delivery) => {
      const s = await readyToSend()
      api.deliverGroupReviewHandoff.mockRejectedValueOnce(new Error('Connection lost'))
      if (delivery === 'unavailable')
        api.readGroupSignOff.mockRejectedValueOnce(new Error('Offline'))
      else api.readGroupSignOff.mockResolvedValueOnce(handoffView(delivery))
      expect(await s.deliverHandoff('send')).toBe(false)
      expect(projected(s)).toMatchObject({ delivery: 'uncertain' })
      expect(projected(s)?.action).toBeUndefined()
      api.readGroupSignOff.mockResolvedValueOnce(handoffView('failed'))
      await s.refresh()
      expect(projected(s)?.action).toBeUndefined()
      expect(await s.deliverHandoff('send')).toBe(false)
      expect(api.deliverGroupReviewHandoff).toHaveBeenCalledTimes(1)
    },
  )

  it.each([
    { initial: 'ready', action: 'send', recorded: 'posted' },
    { initial: 'manual-only', action: 'confirm-manual', recorded: 'manual-confirmed' },
  ] as const)(
    'resumes tracking after $recorded is read and the board is reloaded',
    async ({ initial, action, recorded }) => {
      const initialStore = await readyToSend(handoffView(initial))
      const saved = { ...handoffView(recorded), canDecide: false }
      expect(await initialStore.deliverHandoff('resume-tracking')).toBe(false)
      api.deliverGroupReviewHandoff.mockRejectedValueOnce(
        refused(400, 'Interrupted before tracking'),
      )
      api.readGroupSignOff.mockResolvedValueOnce(saved)
      expect(await initialStore.deliverHandoff(action)).toBe(false)
      expect(projected(initialStore)).toMatchObject({
        delivery: recorded,
        action: 'resume-tracking',
      })
      expect(await initialStore.deliverHandoff(action)).toBe(false)

      const reloaded = await readyToSend(saved)
      expect(projected(reloaded)).toMatchObject({ delivery: recorded, action: 'resume-tracking' })
      expect(api.deliverGroupReviewHandoff).toHaveBeenCalledTimes(1)
      const pending = deferred<GroupSignOffData>()
      api.deliverGroupReviewHandoff.mockReturnValueOnce(pending.promise)
      const resumed = reloaded.deliverHandoff('resume-tracking')
      expect(projected(reloaded)).toMatchObject({ pending: 'resume-tracking' })
      expect(await reloaded.deliverHandoff('resume-tracking')).toBe(false)
      expect(api.deliverGroupReviewHandoff).toHaveBeenCalledTimes(2)
      expect(api.deliverGroupReviewHandoff).toHaveBeenLastCalledWith('g1', action, 'web')
      pending.resolve({
        ...saved,
        reviewHandoff: {
          ...saved.reviewHandoff!,
          review: {
            id: 'review',
            at: 1,
            by: 'person',
            legs: {},
            held: {},
            observations: {},
            status: 'awaiting-review',
          },
        },
      })
      expect(await resumed).toBe(true)
      expect(
        groupSignOffScreen(reloaded.getState().data!, reloaded.getState(), (id) => id),
      ).toMatchObject({
        badge: { label: 'Awaiting review' },
        reviewHandoff: { delivery: recorded, tracking: true },
        choices: [],
      })
      expect(projected(reloaded)?.action).toBeUndefined()
    },
  )

  it('reports a failed resume and waits for a fresh read before offering it again', async () => {
    const saved = handoffView('posted')
    const s = await readyToSend(saved)
    api.deliverGroupReviewHandoff.mockRejectedValueOnce(refused(400, 'Tracking unavailable'))
    api.readGroupSignOff.mockRejectedValueOnce(new Error('Offline'))
    expect(await s.deliverHandoff('resume-tracking')).toBe(false)
    expect(s.getState().actionError).toBe('Tracking unavailable')
    expect(projected(s)?.action).toBeUndefined()
    expect(await s.deliverHandoff('send')).toBe(false)
    api.readGroupSignOff.mockResolvedValueOnce(saved)
    await s.refresh()
    expect(projected(s)).toMatchObject({ delivery: 'posted', action: 'resume-tracking' })
    expect(s.getState().actionError).toBe('Tracking unavailable')
    expect(api.deliverGroupReviewHandoff).toHaveBeenCalledTimes(1)
  })

  it('clears the resume error when a reconnect confirms tracking after response loss', async () => {
    const saved = handoffView('posted')
    const s = await readyToSend(saved)
    api.deliverGroupReviewHandoff.mockRejectedValueOnce(new Error('Response lost'))
    api.readGroupSignOff.mockRejectedValueOnce(new Error('Offline'))
    expect(await s.deliverHandoff('resume-tracking')).toBe(false)
    expect(s.getState()).toMatchObject({ actionError: 'Response lost', readError: 'Offline' })

    api.readGroupSignOff.mockResolvedValueOnce({
      ...saved,
      canDecide: false,
      reviewHandoff: {
        ...saved.reviewHandoff!,
        review: {
          id: 'review',
          at: 1,
          by: 'person',
          legs: {},
          held: {},
          observations: {},
          status: 'awaiting-review',
        },
      },
    })
    await s.refresh()

    const state = s.getState()
    expect(groupSignOffScreen(state.data!, state, (id) => id)).toMatchObject({
      badge: { label: 'Awaiting review' },
      reviewHandoff: { tracking: true },
    })
    expect(state.readError).toBeNull()
    expect(state.actionError).toBeNull()
    expect(api.deliverGroupReviewHandoff).toHaveBeenCalledTimes(1)
  })

  it('offers manual confirmation after a credential refusal disables Slack posting', async () => {
    const s = await readyToSend()
    const detail = 'Slack did not post the update. Reconnect your Slack account.'
    const manual = handoffView('manual-only')
    manual.reviewHandoff!.deliveryDetail = detail
    api.deliverGroupReviewHandoff.mockRejectedValueOnce(refused(400, detail))
    api.readGroupSignOff.mockResolvedValueOnce(manual)
    expect(await s.deliverHandoff('send')).toBe(false)
    expect(projected(s)).toMatchObject({
      delivery: 'manual-only',
      action: 'confirm-manual',
      detail,
    })
    expect(await s.deliverHandoff('send')).toBe(false)
    expect(api.deliverGroupReviewHandoff).toHaveBeenCalledTimes(1)
  })

  it('uses readiness, sends once, and adopts the server response', async () => {
    const handoff = {
      offered: true,
      text: 'exact update',
      problems: [],
      delivery: 'manual-only',
    } as const
    api.readGroupSignOff.mockResolvedValueOnce(
      view(undefined, { reviewHandoff: { ...handoff, problems: [] } }),
    )
    const s = store()
    await s.refresh()
    expect(await s.deliverHandoff('send')).toBe(false)
    expect(api.deliverGroupReviewHandoff).not.toHaveBeenCalled()
    const pending = deferred<GroupSignOffData>()
    api.deliverGroupReviewHandoff.mockReturnValueOnce(pending.promise)
    const delivery = s.deliverHandoff('confirm-manual')
    expect(s.getState().acting).toBe('confirm-manual')
    expect(await s.deliverHandoff('confirm-manual')).toBe(false)
    expect(api.deliverGroupReviewHandoff).toHaveBeenCalledExactlyOnceWith(
      'g1',
      'confirm-manual',
      'web',
    )
    pending.resolve(
      view(undefined, {
        canDecide: false,
        reviewHandoff: {
          ...handoff,
          problems: [],
          delivery: 'manual-confirmed',
          review: {
            id: 'review',
            at: 1,
            by: 'person',
            legs: {},
            held: {},
            observations: {},
            status: 'awaiting-review',
          },
        },
      }),
    )
    expect(await delivery).toBe(true)
    expect(await s.deliverHandoff('confirm-manual')).toBe(false)
    expect(api.decideGroupSignOff).not.toHaveBeenCalled()
  })
})

describe('Complete', () => {
  const offered = { pullRequests: 2, ticketKey: 'ZNR-821', moveTo: 'In QA' }
  const ready = async () => {
    api.readGroupSignOff.mockResolvedValueOnce(view('a', { complete: offered }))
    const s = store()
    await s.refresh()
    return s
  }

  it('shows it completing at once, before the answer, and sends who took it', async () => {
    const s = await ready()
    const completing = deferred<unknown>()
    api.completeGroupSignOff.mockReturnValueOnce(completing.promise)
    api.readGroupSignOff.mockResolvedValueOnce(
      view('a', {
        canDecide: false,
        complete: { ...offered, completing: true, resolving: ['be'] },
      }),
    )
    const sent = s.complete()
    expect(s.getState().acting).toBe('complete')
    expect(s.getState().data).toMatchObject({
      canDecide: false,
      complete: { ...offered, completing: true },
    })
    completing.resolve({ id: 'g1' })
    expect(await sent).toBe(true)
    expect(api.completeGroupSignOff).toHaveBeenCalledWith('g1', { decidedVia: 'web' })
    expect(s.getState().data?.complete?.resolving).toEqual(['be'])
    expect(s.getState().acting).toBeUndefined()
  })

  it('rolls back and says why when it is refused', async () => {
    const s = await ready()
    api.completeGroupSignOff.mockRejectedValueOnce(refused(400, 'web has no open pull request.'))
    api.readGroupSignOff.mockResolvedValueOnce(view('a', { complete: offered }))
    expect(await s.complete()).toBe(false)
    expect(s.getState().actionError).toBe('web has no open pull request.')
    expect(s.getState().data).toMatchObject({ canDecide: true, complete: offered })
    expect(s.getState().data?.complete?.completing).toBeUndefined()
  })

  it('sends it once, however often it is pressed', async () => {
    const s = await ready()
    const completing = deferred<unknown>()
    api.completeGroupSignOff.mockReturnValueOnce(completing.promise)
    api.readGroupSignOff.mockResolvedValue(
      view('a', { complete: { ...offered, completing: true } }),
    )
    const sent = s.complete()
    expect(await s.complete()).toBe(false)
    completing.resolve({ id: 'g1' })
    await sent
    expect(await s.complete()).toBe(false)
    expect(api.completeGroupSignOff).toHaveBeenCalledTimes(1)
  })

  it('sends nothing when the sign-off does not offer it', async () => {
    const s = await opened()
    expect(await s.complete()).toBe(false)
    expect(api.completeGroupSignOff).not.toHaveBeenCalled()
  })
})

describe('an attachment', () => {
  const attachment = {
    evidenceId: 'e',
    projectId: 'be',
    kind: 'file' as const,
    name: 'log.txt',
    downloadPath: '/projects/be/review-evidence/e/content?download=true',
  }

  it('is fetched by its path, busy until it comes', async () => {
    const s = store()
    const fetching = deferred<ArrayBuffer>()
    api.readSignOffAttachment.mockReturnValueOnce(fetching.promise)
    const read = s.readAttachment(attachment)
    expect(s.getState().fetches.e).toEqual({ busy: true })
    const bytes = new ArrayBuffer(1)
    fetching.resolve(bytes)
    expect(await read).toBe(bytes)
    expect(s.getState().fetches).toEqual({})
  })

  it('says when it could not be fetched', async () => {
    const s = store()
    api.readSignOffAttachment.mockRejectedValueOnce(refused(404, 'Gone.'))
    expect(await s.readAttachment(attachment)).toBeUndefined()
    expect(s.getState().fetches.e).toEqual({ busy: false, error: 'Gone.' })
  })

  it('has nothing to fetch for a link', async () => {
    expect(await store().readAttachment({ ...attachment, downloadPath: undefined })).toBeUndefined()
    expect(api.readSignOffAttachment).not.toHaveBeenCalled()
  })
})
