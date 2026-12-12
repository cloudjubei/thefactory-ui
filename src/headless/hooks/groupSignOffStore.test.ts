import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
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
  resolveGroupSignOffLegBase: vi.fn(),
  readSignOffOutput: vi.fn(),
  saveSignOffOutput: vi.fn(),
  rewriteSignOffOutput: vi.fn(),
  readSignOffAttachment: vi.fn(),
  completeGroupSignOff: vi.fn(),
  holdGroupSignOffComplete: vi.fn(),
  resumeGroupSignOffComplete: vi.fn(),
  saveGroupRecordingLink: vi.fn(),
  uploadGroupRecordingFile: vi.fn(),
  addGroupRecordingExtra: vi.fn(),
  editGroupRecordingExtra: vi.fn(),
  removeGroupRecordingExtra: vi.fn(),
  removeGroupSignOffAttachment: vi.fn(),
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
    recordingRequired: true,
    recording: { script: [], extras: [], videos: [] },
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

describe('retrying a failed read', () => {
  const manual = (text: string) =>
    view('a', {
      reviewHandoff: { offered: true, delivery: 'manual-only', problems: [], text },
    })
  const projected = (s: GroupSignOffStore) =>
    groupReviewHandoffView(s.getState().data!, s.getState())
  const failedRead = async (s: GroupSignOffStore) => {
    api.readGroupSignOff.mockRejectedValueOnce(new Error('Offline'))
    await s.refresh()
    expect(s.getState().readError).toBe('Offline')
  }

  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('retries with backoff while watched until a read brings the preview back', async () => {
    api.readGroupSignOff.mockResolvedValueOnce(manual('Old text'))
    const s = store()
    await s.refresh()
    const stop = s.watch()
    await failedRead(s)
    expect(projected(s)).toMatchObject({ previewRefreshing: true })
    expect(projected(s)?.action).toBeUndefined()

    api.readGroupSignOff.mockRejectedValueOnce(new Error('Still offline'))
    await vi.advanceTimersByTimeAsync(1_999)
    expect(api.readGroupSignOff).toHaveBeenCalledTimes(2)
    await vi.advanceTimersByTimeAsync(1)
    expect(api.readGroupSignOff).toHaveBeenCalledTimes(3)
    expect(s.getState().readError).toBe('Still offline')

    api.readGroupSignOff.mockResolvedValueOnce(manual('New text'))
    await vi.advanceTimersByTimeAsync(4_999)
    expect(api.readGroupSignOff).toHaveBeenCalledTimes(3)
    await vi.advanceTimersByTimeAsync(1)
    expect(api.readGroupSignOff).toHaveBeenCalledTimes(4)
    expect(s.getState().readError).toBeNull()
    expect(projected(s)).toMatchObject({ text: 'New text', action: 'confirm-manual' })
    expect(projected(s)?.previewRefreshing).toBeUndefined()

    await vi.advanceTimersByTimeAsync(120_000)
    expect(api.readGroupSignOff).toHaveBeenCalledTimes(4)
    stop()
  })

  it('backs off to a steady interval and never stacks retries', async () => {
    api.readGroupSignOff.mockResolvedValueOnce(manual('Text'))
    const s = store()
    await s.refresh()
    const stop = s.watch()
    api.readGroupSignOff.mockRejectedValue(new Error('Offline'))
    await s.refresh()
    await s.refresh()
    await s.refresh()
    expect(api.readGroupSignOff).toHaveBeenCalledTimes(4)
    for (const [wait, calls] of [
      [2_000, 5],
      [5_000, 6],
      [15_000, 7],
      [30_000, 8],
      [30_000, 9],
    ] as const) {
      await vi.advanceTimersByTimeAsync(wait - 1)
      expect(api.readGroupSignOff).toHaveBeenCalledTimes(calls - 1)
      await vi.advanceTimersByTimeAsync(1)
      expect(api.readGroupSignOff).toHaveBeenCalledTimes(calls)
    }
    stop()
  })

  it('does not retry once stopped, or while nothing watches', async () => {
    api.readGroupSignOff.mockResolvedValueOnce(manual('Text'))
    const s = store()
    await s.refresh()
    api.readGroupSignOff.mockRejectedValue(new Error('Offline'))
    await failedRead(s)
    await vi.advanceTimersByTimeAsync(60_000)
    expect(api.readGroupSignOff).toHaveBeenCalledTimes(2)

    const stop = s.watch()
    stop()
    stop()
    await vi.advanceTimersByTimeAsync(60_000)
    expect(api.readGroupSignOff).toHaveBeenCalledTimes(2)

    const again = s.watch()
    await vi.advanceTimersByTimeAsync(2_000)
    expect(api.readGroupSignOff).toHaveBeenCalledTimes(3)
    again()
    await vi.advanceTimersByTimeAsync(120_000)
    expect(api.readGroupSignOff).toHaveBeenCalledTimes(3)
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
    expect(api.bringInGroupSignOffPushed).toHaveBeenCalledWith('g1', { decidedVia: 'web' })
    api.bringInGroupSignOffPushed.mockRejectedValueOnce(refused(400, 'No push was refused.'))
    api.readGroupSignOff.mockResolvedValueOnce(view('a'))
    expect(await s.bringInPushed()).toBe(false)
    expect(s.getState().actionError).toBe('No push was refused.')
  })
})

describe('bringing in one repo’s pushed commits', () => {
  it('sends the leg and who asked, shows that repo working at once, and only it', async () => {
    const s = await opened()
    const answer = deferred<GroupSignOffData>()
    api.bringInGroupSignOffPushed.mockReturnValueOnce(answer.promise)
    const sent = s.bringInPushed('be')
    expect(s.getState()).toMatchObject({ acting: 'bring-in-pushed', bringingInLeg: 'be' })
    expect(await s.bringInPushed('web')).toBe(false)
    answer.resolve(view('a'))
    expect(await sent).toBe(true)
    expect(api.bringInGroupSignOffPushed).toHaveBeenCalledTimes(1)
    expect(api.bringInGroupSignOffPushed).toHaveBeenCalledWith('g1', {
      legId: 'be',
      decidedVia: 'web',
    })
    expect(s.getState().bringingInLeg).toBeUndefined()
  })
})

describe('removing an attachment from the sign-off', () => {
  const shot = {
    evidenceId: 'e1',
    projectId: 'be',
    name: 'Screen of be',
    kind: 'screenshot' as const,
    downloadPath: '/projects/be/evidence/e1/file?download=true',
  }
  const other = { ...shot, evidenceId: 'e2', name: 'Screen of web' }
  const withShots = (attachments = [shot, other]) =>
    view('a', {
      attachments,
      reviewHandoff: {
        offered: true,
        delivery: 'ready',
        problems: [],
        attachments: attachments.map((a) => ({ ...a, name: `${a.name}.png` })),
      },
    })
  const shown = (s: GroupSignOffStore) =>
    groupSignOffScreen(s.getState().data!, s.getState(), (id) => id).attachments.map(
      (row) => row.key,
    )
  const openedWithShots = async () => {
    api.readGroupSignOff.mockResolvedValueOnce(withShots())
    const s = store()
    await s.refresh()
    return s
  }

  it('takes it off the list at once, then shows the sign-off as the host answers', async () => {
    const s = await openedWithShots()
    const answer = deferred<GroupSignOffData>()
    api.removeGroupSignOffAttachment.mockReturnValueOnce(answer.promise)
    const removing = s.removeAttachment('e1')
    expect(shown(s)).toEqual(['e2'])
    answer.resolve(withShots([other]))
    expect(await removing).toBe(true)
    expect(api.removeGroupSignOffAttachment).toHaveBeenCalledWith('g1', 'e1')
    expect(s.getState().removingAttachments).toEqual([])
    expect(shown(s)).toEqual(['e2'])
  })

  it('puts it back and says why when refused', async () => {
    const s = await openedWithShots()
    api.removeGroupSignOffAttachment.mockRejectedValueOnce(refused(400, 'This sign-off is over.'))
    expect(await s.removeAttachment('e1')).toBe(false)
    expect(shown(s)).toEqual(['e1', 'e2'])
    expect(s.getState().actionError).toBe('This sign-off is over.')
  })

  it('takes it out of an open edit and flags each line that still speaks of it', async () => {
    api.readSignOffOutput.mockImplementation(async (_g: string, id: string) =>
      doc(id, 'Before `&be/evidence/e1` and after.\n• `&be/evidence/e1`'),
    )
    const s = await openedWithShots()
    s.startEdit(KEY)
    s.changeDraft(KEY, 'Mine: `Screen of be.png`, done')
    const answer = deferred<GroupSignOffData>()
    api.removeGroupSignOffAttachment.mockReturnValueOnce(answer.promise)
    const removing = s.removeAttachment('e1')
    expect(s.getState().drafts[KEY]?.text).toBe('Mine:, done')
    expect(s.getState().attachmentFlags).toEqual({
      [KEY]: [{ name: 'Screen of be', lines: ['Mine:, done'] }],
    })
    answer.resolve(withShots([other]))
    expect(await removing).toBe(true)
    expect(s.getState().attachmentFlags?.[KEY]).toHaveLength(1)
  })

  it('flags the filed document’s lines when no edit is open, until the section is saved', async () => {
    api.readSignOffOutput.mockImplementation(async (_g: string, id: string) =>
      doc(id, 'Before `&be/evidence/e1` and after.'),
    )
    const s = await openedWithShots()
    api.removeGroupSignOffAttachment.mockResolvedValueOnce(withShots([other]))
    await s.removeAttachment('e1')
    expect(s.getState().drafts).toEqual({})
    expect(s.getState().attachmentFlags).toEqual({
      [KEY]: [{ name: 'Screen of be', lines: ['Before and after.'] }],
    })
    s.startEdit(KEY)
    s.changeDraft(KEY, 'Reworded')
    api.saveSignOffOutput.mockResolvedValueOnce(doc('b', 'Reworded'))
    expect(await s.saveDraft(KEY)).toBe(true)
    expect(s.getState().attachmentFlags).toEqual({})
  })

  it('puts the edit back and drops its flags when refused', async () => {
    api.readSignOffOutput.mockImplementation(async (_g: string, id: string) => doc(id, 'Filed'))
    const s = await openedWithShots()
    s.startEdit(KEY)
    s.changeDraft(KEY, 'Mine `&be/evidence/e1` here')
    api.removeGroupSignOffAttachment.mockRejectedValueOnce(refused(400, 'This sign-off is over.'))
    expect(await s.removeAttachment('e1')).toBe(false)
    expect(s.getState().drafts[KEY]?.text).toBe('Mine `&be/evidence/e1` here')
    expect(s.getState().attachmentFlags).toEqual({})
  })

  it('sends it once however often it is pressed, and nothing for one not listed', async () => {
    const s = await openedWithShots()
    const answer = deferred<GroupSignOffData>()
    api.removeGroupSignOffAttachment.mockReturnValueOnce(answer.promise)
    const removing = s.removeAttachment('e1')
    expect(await s.removeAttachment('e1')).toBe(false)
    expect(await s.removeAttachment('ghost')).toBe(false)
    answer.resolve(withShots([other]))
    await removing
    expect(api.removeGroupSignOffAttachment).toHaveBeenCalledTimes(1)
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

  it.each([
    { delivery: 'ready', action: 'send' },
    { delivery: 'manual-only', action: 'confirm-manual' },
  ] as const)(
    'blocks $action through the recording save and preview read',
    async ({ delivery, action }) => {
      const initial = handoffView(delivery)
      const s = await readyToSend(initial)
      const primary = 'https://www.loom.com/share/new-recording'
      const recording = { ...initial.recording, primary }
      const write = deferred<typeof recording>()
      const read = deferred<GroupSignOffData>()
      const updated = {
        ...initial,
        recording,
        reviewHandoff: { ...initial.reviewHandoff!, text: primary },
      }
      api.saveGroupRecordingLink.mockReturnValueOnce(write.promise)
      api.readGroupSignOff.mockReturnValueOnce(read.promise)
      api.deliverGroupReviewHandoff.mockResolvedValue(updated)

      const saving = s.saveRecordingLink(primary)
      const duringWrite = s.deliverHandoff(action)
      expect(api.deliverGroupReviewHandoff).not.toHaveBeenCalled()
      expect(await duringWrite).toBe(false)

      write.resolve(recording)
      await vi.waitFor(() => expect(api.readGroupSignOff).toHaveBeenCalledTimes(2))
      expect(projected(s)).toMatchObject({
        text: initial.reviewHandoff?.text,
        previewRefreshing: true,
      })
      const duringRead = s.deliverHandoff(action)
      expect(api.deliverGroupReviewHandoff).not.toHaveBeenCalled()
      expect(await duringRead).toBe(false)

      read.resolve(updated)
      expect(await saving).toBe(true)
      expect(projected(s)).toMatchObject({ text: primary, action })
      expect(projected(s)?.previewRefreshing).toBeUndefined()
      await s.deliverHandoff(action)
      expect(api.deliverGroupReviewHandoff).toHaveBeenCalledTimes(1)
    },
  )

  it('blocks delivery until a rewritten output is reflected in the preview', async () => {
    const initial = view('a', { reviewHandoff: handoffView('ready').reviewHandoff! })
    api.readSignOffOutput.mockResolvedValueOnce(doc('a', 'original'))
    const s = await readyToSend(initial)
    const write = deferred<SignOffOutputDocument>()
    const read = deferred<GroupSignOffData>()
    api.rewriteSignOffOutput.mockReturnValueOnce(write.promise)
    api.readGroupSignOff.mockReturnValueOnce(read.promise)

    const rewriting = s.rewrite(KEY, 'detailed')
    expect(await s.deliverHandoff('send')).toBe(false)
    write.resolve(doc('b', 'rewritten'))
    await vi.waitFor(() => expect(api.readGroupSignOff).toHaveBeenCalledTimes(2))
    expect(await s.deliverHandoff('send')).toBe(false)
    expect(api.deliverGroupReviewHandoff).not.toHaveBeenCalled()

    read.resolve(view('b', { reviewHandoff: { ...initial.reviewHandoff!, text: 'rewritten' } }))
    expect(await rewriting).toBe(true)
    expect(projected(s)).toMatchObject({ text: 'rewritten', action: 'send' })
  })

  it.each([
    { delivery: 'ready', action: 'send' },
    { delivery: 'manual-only', action: 'confirm-manual' },
  ] as const)(
    'keeps $action blocked after a lost rewrite response until a fresh read',
    async ({ delivery, action }) => {
      const handoff = handoffView(delivery).reviewHandoff!
      const initial = view('a', { reviewHandoff: handoff })
      const s = await readyToSend(initial)
      const read = deferred<GroupSignOffData>()
      api.rewriteSignOffOutput.mockRejectedValueOnce(new Error('Rewrite response lost'))
      api.readGroupSignOff.mockReturnValueOnce(read.promise)

      const rewriting = s.rewrite(KEY, 'detailed')
      await vi.waitFor(() => expect(api.readGroupSignOff).toHaveBeenCalledTimes(2))
      expect(await s.deliverHandoff(action)).toBe(false)
      read.reject(new Error('Offline'))
      expect(await rewriting).toBe(false)
      expect(s.getState().rewriteErrors[KEY]).toBe('Rewrite response lost')
      expect(projected(s)).toMatchObject({ text: handoff.text, previewRefreshing: true })
      expect(await s.deliverHandoff(action)).toBe(false)
      expect(api.deliverGroupReviewHandoff).not.toHaveBeenCalled()

      const updated = view('b', { reviewHandoff: { ...handoff, text: 'Rewritten preview' } })
      api.readGroupSignOff.mockResolvedValueOnce(updated)
      await s.refresh()
      expect(projected(s)).toMatchObject({ text: 'Rewritten preview', action })
      expect(projected(s)?.previewRefreshing).toBeUndefined()
    },
  )

  it('does not expose a stale preview when a failed edit is discarded before reconnect', async () => {
    const handoff = handoffView('manual-only').reviewHandoff!
    const s = await readyToSend(view('a', { reviewHandoff: handoff }))
    s.startEdit(KEY)
    s.changeDraft(KEY, 'my edit')
    api.saveSignOffOutput.mockRejectedValueOnce(new Error('Save response lost'))
    api.readGroupSignOff.mockRejectedValueOnce(new Error('Offline'))

    expect(await s.saveDraft(KEY)).toBe(false)
    expect(s.getState().drafts[KEY]?.error).toBe('Save response lost')
    s.cancelEdit(KEY)
    expect(projected(s)?.previewRefreshing).toBe(true)
    expect(await s.deliverHandoff('confirm-manual')).toBe(false)
    expect(api.deliverGroupReviewHandoff).not.toHaveBeenCalled()

    api.readGroupSignOff.mockResolvedValueOnce(
      view('b', { reviewHandoff: { ...handoff, text: 'Saved preview' } }),
    )
    await s.refresh()
    expect(projected(s)).toMatchObject({ text: 'Saved preview', action: 'confirm-manual' })
  })

  it.each([true, false])(
    'waits for a fresh preview after an offline read (write acknowledged: %s)',
    async (acknowledged) => {
      const initial = handoffView('manual-only')
      const s = await readyToSend(initial)
      const primary = 'https://www.loom.com/share/new-recording'
      if (acknowledged) {
        api.saveGroupRecordingLink.mockResolvedValueOnce({ ...initial.recording, primary })
      } else {
        api.saveGroupRecordingLink.mockRejectedValueOnce(new Error('Write response lost'))
      }
      api.readGroupSignOff.mockRejectedValueOnce(new Error('Offline'))
      expect(await s.saveRecordingLink(primary)).toBe(acknowledged)
      expect(s.getState().readError).toBe('Offline')
      expect(projected(s)?.previewRefreshing).toBe(true)
      expect(await s.deliverHandoff('confirm-manual')).toBe(false)
      expect(api.deliverGroupReviewHandoff).not.toHaveBeenCalled()

      const reviewHandoff = { ...initial.reviewHandoff!, text: 'Updated preview' }
      api.readGroupSignOff.mockResolvedValueOnce({ ...initial, reviewHandoff })
      await s.refresh()
      expect(projected(s)).toMatchObject({ text: 'Updated preview', action: 'confirm-manual' })
    },
  )

  it.each([
    { delivery: 'ready', action: 'send' },
    { delivery: 'manual-only', action: 'confirm-manual' },
  ] as const)(
    'does not start a recording link write during $action',
    async ({ delivery, action }) => {
      const initial = handoffView(delivery)
      const s = await readyToSend(initial)
      const pending = deferred<GroupSignOffData>()
      api.deliverGroupReviewHandoff.mockReturnValueOnce(pending.promise)
      const deliveryRequest = s.deliverHandoff(action)
      const saving = s.saveRecordingLink('https://www.loom.com/share/new-recording')
      expect(api.saveGroupRecordingLink).not.toHaveBeenCalled()
      expect(await saving).toBe(false)
      pending.resolve(initial)
      await deliveryRequest
    },
  )

  it.each(['ready', 'failed', 'manual-only'] as const)(
    'records the person’s own post while delivery is %s, showing it pending at once',
    async (delivery) => {
      const s = await readyToSend(handoffView(delivery))
      const pending = deferred<GroupSignOffData>()
      api.deliverGroupReviewHandoff.mockReturnValueOnce(pending.promise)
      const link = 'https://acme.slack.com/archives/C1/p1700000600000200'

      const recording = s.deliverHandoff('confirm-manual', `  ${link} `)

      expect(projected(s)).toMatchObject({ pending: 'confirm-manual' })
      expect(api.deliverGroupReviewHandoff).toHaveBeenCalledWith(
        'g1',
        'confirm-manual',
        'web',
        link,
      )
      pending.resolve(handoffView('posted'))
      await recording
    },
  )

  it('records the person’s own post with no link when none is given', async () => {
    const s = await readyToSend()
    api.deliverGroupReviewHandoff.mockResolvedValueOnce(handoffView('manual-confirmed'))
    await s.deliverHandoff('confirm-manual', '   ')
    expect(api.deliverGroupReviewHandoff).toHaveBeenCalledWith('g1', 'confirm-manual', 'web')
  })

  it.each(['blocked', 'uncertain'] as const)(
    'does not record the person’s own post while delivery is %s',
    async (delivery) => {
      const s = await readyToSend(handoffView(delivery))
      expect(await s.deliverHandoff('confirm-manual')).toBe(false)
      expect(api.deliverGroupReviewHandoff).not.toHaveBeenCalled()
    },
  )

  it('says why a link was refused and keeps Send offered, nothing having been sent', async () => {
    const s = await readyToSend()
    const why = 'That message is not in the group’s watched thread.'
    api.deliverGroupReviewHandoff.mockRejectedValueOnce(refused(400, why))
    api.readGroupSignOff.mockResolvedValueOnce(handoffView('ready'))

    expect(await s.deliverHandoff('confirm-manual', 'https://acme.slack.com/x')).toBe(false)

    expect(s.getState().actionError).toBe(why)
    expect(projected(s)).toMatchObject({ delivery: 'ready', action: 'send', ownPost: true })
  })

  it('reads what was recorded when the answer to the person’s own post is lost', async () => {
    const s = await readyToSend()
    api.deliverGroupReviewHandoff.mockRejectedValueOnce(new Error('Network down'))
    api.readGroupSignOff.mockResolvedValueOnce(handoffView('ready'))

    expect(await s.deliverHandoff('confirm-manual', 'https://acme.slack.com/x')).toBe(false)

    expect(projected(s)).toMatchObject({ delivery: 'uncertain' })
    expect(projected(s)?.ownPost).toBeUndefined()
  })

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

  it('offers the manual path once a reconnect reads the credential refusal as manual-only', async () => {
    const s = await readyToSend()
    const detail = 'Slack did not post the update. Reconnect your Slack account.'
    const manual = handoffView('manual-only')
    manual.reviewHandoff!.deliveryDetail = detail
    api.deliverGroupReviewHandoff.mockRejectedValueOnce(refused(400, detail))
    api.readGroupSignOff.mockRejectedValueOnce(new Error('Offline'))
    expect(await s.deliverHandoff('send')).toBe(false)
    expect(projected(s)).toMatchObject({ delivery: 'uncertain' })
    expect(projected(s)?.action).toBeUndefined()

    api.readGroupSignOff.mockResolvedValueOnce(manual)
    await s.refresh()
    expect(projected(s)).toMatchObject({
      delivery: 'manual-only',
      action: 'confirm-manual',
      detail,
      text: 'Review the PRs',
    })
    expect(projected(s)?.previewRefreshing).toBeUndefined()
    expect(projected(s)?.retryWithRisk).toBeUndefined()
    expect(await s.deliverHandoff('send')).toBe(false)
    expect(api.deliverGroupReviewHandoff).toHaveBeenCalledTimes(1)
    api.deliverGroupReviewHandoff.mockResolvedValueOnce(handoffView('manual-confirmed'))
    await s.deliverHandoff('confirm-manual')
    expect(api.deliverGroupReviewHandoff).toHaveBeenLastCalledWith('g1', 'confirm-manual', 'web')
  })

  it('keeps a repeated refusal unconfirmed when the next read is manual-only', async () => {
    const s = await readyToSend(handoffView('failed'))
    const detail = handoffView('failed').reviewHandoff!.deliveryDetail!
    const manual = handoffView('manual-only')
    manual.reviewHandoff!.deliveryDetail = detail
    api.deliverGroupReviewHandoff.mockRejectedValueOnce(refused(400, detail))
    api.readGroupSignOff.mockResolvedValueOnce(manual)
    expect(await s.deliverHandoff('send')).toBe(false)
    expect(projected(s)).toMatchObject({ delivery: 'uncertain', detail })
    expect(projected(s)?.action).toBeUndefined()
    expect(await s.deliverHandoff('confirm-manual')).toBe(false)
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

describe('bringing a repo’s base in', () => {
  const conflicting = {
    legId: 'leg-be',
    projectId: 'be',
    baseRef: 'main',
    baseStandingView: {
      state: 'conflicts',
      badge: 'Conflicts with main',
      text: 'Bringing main in conflicts.',
      resolve: { label: 'Resolve conflicts', detail: 'An agent brings the base in.' },
    },
  } as unknown as GroupSignOffData['repos'][number]
  const withConflict = async () => {
    api.readGroupSignOff.mockResolvedValueOnce(view('a', { repos: [conflicting] }))
    const s = store()
    await s.refresh()
    return s
  }

  it('shows the bring-in working at once, then takes what the route answers', async () => {
    const s = await withConflict()
    const answer = deferred<GroupSignOffData>()
    api.resolveGroupSignOffLegBase.mockReturnValueOnce(answer.promise)
    const sent = s.resolveBase('leg-be')
    expect(s.getState()).toMatchObject({ acting: 'resolve-base', resolvingBase: 'leg-be' })
    answer.resolve(view('a', { canDecide: false, repos: [{ ...conflicting, status: 'running' }] }))
    expect(await sent).toBe(true)
    expect(api.resolveGroupSignOffLegBase).toHaveBeenCalledWith('g1', 'leg-be', 'web')
    expect(s.getState().acting).toBeUndefined()
    expect(s.getState().resolvingBase).toBeUndefined()
    expect(s.getState().data?.canDecide).toBe(false)
  })

  it('goes back and says why when it is refused', async () => {
    const s = await withConflict()
    api.resolveGroupSignOffLegBase.mockRejectedValueOnce(refused(400, 'be is not held.'))
    api.readGroupSignOff.mockResolvedValueOnce(view('a', { repos: [conflicting] }))
    expect(await s.resolveBase('leg-be')).toBe(false)
    expect(s.getState().actionError).toBe('be is not held.')
    expect(s.getState().resolvingBase).toBeUndefined()
  })

  it('sends it once, however often it is pressed', async () => {
    const s = await withConflict()
    const answer = deferred<GroupSignOffData>()
    api.resolveGroupSignOffLegBase.mockReturnValueOnce(answer.promise)
    const sent = s.resolveBase('leg-be')
    expect(await s.resolveBase('leg-be')).toBe(false)
    answer.resolve(view('a'))
    await sent
    expect(api.resolveGroupSignOffLegBase).toHaveBeenCalledTimes(1)
  })

  it('sends nothing for a repo the sign-off offers no bring-in for', async () => {
    const s = await withConflict()
    expect(await s.resolveBase('leg-web')).toBe(false)
    api.readGroupSignOff.mockResolvedValueOnce(
      view('a', { repos: [{ ...conflicting, baseStandingView: undefined }] }),
    )
    await s.refresh()
    expect(await s.resolveBase('leg-be')).toBe(false)
    expect(api.resolveGroupSignOffLegBase).not.toHaveBeenCalled()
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

  it('sends nothing while a repo has work not published', async () => {
    api.readGroupSignOff.mockResolvedValueOnce(
      view('a', { complete: { ...offered, unpublished: ['be'] } }),
    )
    const s = store()
    await s.refresh()
    expect(await s.complete()).toBe(false)
    expect(api.completeGroupSignOff).not.toHaveBeenCalled()
  })
})

describe('Complete on a run awaiting review', () => {
  const offered = { pullRequests: 2, ticketKey: 'ZNR-859', moveTo: 'In QA' }
  const review = {
    id: 'review',
    at: 1,
    by: 'person' as const,
    held: {},
    status: 'awaiting-review' as const,
    legs: {},
    observations: {},
  }
  const handoff = (status: 'awaiting-review' | 'complete' = 'awaiting-review') => ({
    offered: true,
    delivery: 'posted' as const,
    problems: [],
    review: { ...review, status },
  })
  const awaiting = async (reviewHandoff: GroupSignOffData['reviewHandoff'] = handoff()) => {
    api.readGroupSignOff.mockResolvedValueOnce(
      view('a', { canDecide: false, complete: offered, reviewHandoff }),
    )
    const s = store()
    await s.refresh()
    return s
  }

  it('shows it completing at once, the review set aside, and sends who took it', async () => {
    const s = await awaiting()
    const completing = deferred<unknown>()
    api.completeGroupSignOff.mockReturnValueOnce(completing.promise)
    api.readGroupSignOff.mockResolvedValueOnce(
      view('a', { canDecide: false, complete: { ...offered, completing: true } }),
    )
    const sent = s.complete()
    expect(s.getState().acting).toBe('complete')
    expect(s.getState().data?.complete).toEqual({ ...offered, completing: true })
    expect(s.getState().data).not.toHaveProperty('reviewHandoff')
    completing.resolve({ id: 'g1' })
    expect(await sent).toBe(true)
    expect(api.completeGroupSignOff).toHaveBeenCalledWith('g1', { decidedVia: 'web' })
  })

  it('puts the review back, saying why, when it is refused', async () => {
    const s = await awaiting()
    api.completeGroupSignOff.mockRejectedValueOnce(refused(400, 'web already merged on the host.'))
    api.readGroupSignOff.mockResolvedValueOnce(
      view('a', { canDecide: false, complete: offered, reviewHandoff: handoff() }),
    )
    expect(await s.complete()).toBe(false)
    expect(s.getState().actionError).toBe('web already merged on the host.')
    expect(s.getState().data?.reviewHandoff?.review?.status).toBe('awaiting-review')
    expect(s.getState().data?.complete?.completing).toBeUndefined()
  })

  it('sends nothing for a handoff offered but not sent, nor one already complete', async () => {
    for (const reviewHandoff of [
      { offered: true, delivery: 'ready' as const, problems: [] },
      handoff('complete'),
    ]) {
      const s = await awaiting(reviewHandoff)
      expect(await s.complete()).toBe(false)
    }
    expect(api.completeGroupSignOff).not.toHaveBeenCalled()
  })
})

describe('holding and resuming a Complete', () => {
  const completing = { pullRequests: 2, completing: true as const }
  const under = async (complete: GroupSignOffData['complete'] = completing) => {
    api.readGroupSignOff.mockResolvedValueOnce(view('a', { canDecide: false, complete }))
    const s = store()
    await s.refresh()
    return s
  }

  it('shows it held at once, before the answer, and sends who held it', async () => {
    const s = await under()
    const holding = deferred<unknown>()
    api.holdGroupSignOffComplete.mockReturnValueOnce(holding.promise)
    api.readGroupSignOff.mockResolvedValueOnce(
      view('a', { canDecide: false, complete: { ...completing, held: true } }),
    )
    const sent = s.holdComplete()
    expect(s.getState().acting).toBe('hold')
    expect(s.getState().data?.complete?.held).toBe(true)
    holding.resolve({ id: 'g1' })
    expect(await sent).toBe(true)
    expect(api.holdGroupSignOffComplete).toHaveBeenCalledWith('g1', { decidedVia: 'web' })
    expect(s.getState().acting).toBeUndefined()
  })

  it('shows it resumed at once and sends who resumed it', async () => {
    const s = await under({ ...completing, held: true })
    api.resumeGroupSignOffComplete.mockResolvedValueOnce({ id: 'g1' })
    api.readGroupSignOff.mockResolvedValueOnce(
      view('a', { canDecide: false, complete: completing }),
    )
    const sent = s.resumeComplete()
    expect(s.getState().data?.complete?.held).toBeUndefined()
    expect(await sent).toBe(true)
    expect(api.resumeGroupSignOffComplete).toHaveBeenCalledWith('g1', { decidedVia: 'web' })
  })

  it('goes back and says why when the hold is refused', async () => {
    const s = await under()
    api.holdGroupSignOffComplete.mockRejectedValueOnce(refused(400, 'This group run has ended.'))
    api.readGroupSignOff.mockResolvedValueOnce(
      view('a', { canDecide: false, complete: completing }),
    )
    expect(await s.holdComplete()).toBe(false)
    expect(s.getState().actionError).toBe('This group run has ended.')
    expect(s.getState().data?.complete?.held).toBeUndefined()
  })

  it('sends nothing with no Complete under way, or one already the way asked', async () => {
    const idle = await opened()
    expect(await idle.holdComplete()).toBe(false)
    const held = await under({ ...completing, held: true })
    expect(await held.holdComplete()).toBe(false)
    const going = await under()
    expect(await going.resumeComplete()).toBe(false)
    expect(api.holdGroupSignOffComplete).not.toHaveBeenCalled()
    expect(api.resumeGroupSignOffComplete).not.toHaveBeenCalled()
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

describe('the ticket recording', () => {
  const primary = 'https://www.loom.com/share/8c1d2f'
  const saved = {
    script: [],
    extras: [] as { id: string; url: string; label?: string }[],
    videos: [] as { id: string; name: string; evidenceId: string }[],
    primary,
  }
  const uploadOptions = { apiBaseUrl: null, token: null, sendFileFromUri: undefined }

  it('saves a link, refreshes, and does not post or decide', async () => {
    const s = await opened()
    const pending = deferred<typeof saved>()
    api.saveGroupRecordingLink.mockReturnValueOnce(pending.promise)
    const saving = s.saveRecordingLink(primary)
    expect(s.getState().recordingBusy).toBe('link')
    expect(s.getState().acting).toBeUndefined()
    expect(s.getState().data?.recording.primary).toBeUndefined()
    api.readGroupSignOff.mockResolvedValueOnce(view('a', { recording: saved }))
    pending.resolve(saved)
    expect(await saving).toBe(true)
    expect(api.saveGroupRecordingLink).toHaveBeenCalledWith('g1', primary)
    expect(api.decideGroupSignOff).not.toHaveBeenCalled()
    expect(api.completeGroupSignOff).not.toHaveBeenCalled()
    expect(api.retryGroupSignOff).not.toHaveBeenCalled()
    expect(s.getState().acting).toBeUndefined()
    expect(s.getState().data?.recording.primary).toBe(primary)
  })

  it('replaces only the loom block of an unsaved draft, and keeps a pasted link', async () => {
    const s = await opened('c')
    s.startEdit(KEY)
    s.changeDraft(KEY, 'Intro\n{{loom}}\nSee also https://pasted.example/keep')
    const withExtra = {
      ...saved,
      extras: [{ id: 'e', url: 'https://www.loom.com/share/extra', label: 'Mobile' }],
      videos: [{ id: 'v', name: 'clip.mp4', evidenceId: 'vid' }],
    }
    api.saveGroupRecordingLink.mockResolvedValueOnce(withExtra)
    api.readGroupSignOff.mockResolvedValueOnce(view('c2', { recording: withExtra }))
    expect(await s.saveRecordingLink(primary)).toBe(true)
    expect(s.getState().drafts[KEY]).toMatchObject({
      text: 'Intro\n<!-- loom -->\nhttps://www.loom.com/share/8c1d2f\nMobile https://www.loom.com/share/extra\n<!-- /loom -->\nSee also https://pasted.example/keep',
      baseEvidenceId: 'c',
      notice: 'changed',
    })
    expect(s.getState().drafts[KEY]?.text).not.toContain('clip.mp4')
    expect(api.decideGroupSignOff).not.toHaveBeenCalled()
  })

  it('keeps the draft and the decision when the save fails', async () => {
    const s = await opened()
    s.startEdit(KEY)
    s.changeDraft(KEY, 'Leave {{loom}}')
    api.saveGroupRecordingLink.mockRejectedValueOnce(refused(400, 'Not a Loom link.'))
    expect(await s.saveRecordingLink(primary)).toBe(false)
    expect(s.getState().recordingError).toBe('Not a Loom link.')
    expect(s.getState().drafts[KEY]?.text).toBe('Leave {{loom}}')
    expect(s.getState().acting).toBeUndefined()
    expect(s.getState().data?.recording.primary).toBeUndefined()
    expect(api.readGroupSignOff).toHaveBeenCalledTimes(1)
    expect(api.decideGroupSignOff).not.toHaveBeenCalled()
  })

  it('does not send a link that is not http', async () => {
    const s = await opened()
    expect(await s.saveRecordingLink('ftp://a.b/c')).toBe(false)
    expect(api.saveGroupRecordingLink).not.toHaveBeenCalled()
    expect(s.getState().recordingError).toBe('A link must start with http:// or https://.')
    expect(await s.saveRecordingLink('  ')).toBe(false)
    expect(api.saveGroupRecordingLink).not.toHaveBeenCalled()
  })

  it('uploads a report video without rewriting the draft or deciding', async () => {
    const s = await opened()
    s.startEdit(KEY)
    s.changeDraft(KEY, 'Keep {{loom}} please')
    const uploaded = {
      script: [],
      extras: [],
      videos: [{ id: 'v', name: 'clip.mp4', evidenceId: 'vid' }],
    }
    api.uploadGroupRecordingFile.mockResolvedValueOnce(uploaded)
    api.readGroupSignOff.mockResolvedValueOnce(view('a', { recording: uploaded }))
    expect(
      await s.uploadRecording({ name: 'clip.mp4', size: 3, blob: new Blob(['x']) }, uploadOptions),
    ).toBe(true)
    expect(s.getState().drafts[KEY]?.text).toBe('Keep {{loom}} please')
    expect(s.getState().data?.recording.videos).toEqual(uploaded.videos)
    expect(api.saveGroupRecordingLink).not.toHaveBeenCalled()
    expect(api.decideGroupSignOff).not.toHaveBeenCalled()
    expect(api.completeGroupSignOff).not.toHaveBeenCalled()
  })

  it('does not touch the Slack draft after sign-off', async () => {
    const s = await opened()
    api.readGroupSignOff.mockResolvedValueOnce(
      view('c', { canDecide: false, canEditOutputs: true }),
    )
    await s.refresh()
    s.startEdit(KEY)
    s.changeDraft(KEY, 'Leave {{loom}}')
    api.saveGroupRecordingLink.mockResolvedValueOnce(saved)
    api.readGroupSignOff.mockResolvedValueOnce(
      view('c', { canDecide: false, canEditOutputs: true, recording: saved }),
    )
    expect(await s.saveRecordingLink(primary)).toBe(true)
    expect(s.getState().drafts[KEY]?.text).toBe('Leave {{loom}}')
    expect(api.decideGroupSignOff).not.toHaveBeenCalled()
  })

  it('does not invent a recording when the sign-off cannot be read', async () => {
    api.readGroupSignOff.mockRejectedValueOnce(refused(500, 'Disk full.'))
    const s = store()
    await s.refresh()
    expect(s.getState().data).toBeUndefined()
    expect(s.getState().readError).toBe('Disk full.')
  })

  it('adds extras in the server’s order, and does not post or decide', async () => {
    api.readGroupSignOff.mockResolvedValueOnce(view('c', { recording: saved }))
    const s = store()
    await s.refresh()
    s.startEdit(KEY)
    s.changeDraft(KEY, 'Intro\n{{loom}}\nSee also https://pasted.example/keep')
    const pending = deferred<typeof saved>()
    api.addGroupRecordingExtra.mockReturnValueOnce(pending.promise)
    const adding = s.addRecordingExtra('https://www.loom.com/share/a', 'Mobile')
    expect(s.getState().recordingBusy).toBe('extra')
    expect(s.getState().data?.recording.extras).toEqual([])
    expect(s.getState().drafts[KEY]?.text).toContain('{{loom}}')
    expect(await s.addRecordingExtra('https://www.loom.com/share/b')).toBe(false)
    expect(api.addGroupRecordingExtra).toHaveBeenCalledTimes(1)
    const server = {
      ...saved,
      extras: [
        { id: 'b', url: 'https://www.loom.com/share/b' },
        { id: 'a', url: 'https://www.loom.com/share/a', label: 'Mobile' },
      ],
    }
    api.readGroupSignOff.mockResolvedValueOnce(view('c', { recording: server }))
    pending.resolve(server)
    expect(await adding).toBe(true)
    expect(api.addGroupRecordingExtra).toHaveBeenCalledWith('g1', {
      url: 'https://www.loom.com/share/a',
      label: 'Mobile',
    })
    expect(s.getState().data?.recording.extras).toEqual(server.extras)
    expect(s.getState().drafts[KEY]?.text).toBe(
      'Intro\n<!-- loom -->\nhttps://www.loom.com/share/8c1d2f\nhttps://www.loom.com/share/b\nMobile https://www.loom.com/share/a\n<!-- /loom -->\nSee also https://pasted.example/keep',
    )
    expect(s.getState().acting).toBeUndefined()
    expect(api.decideGroupSignOff).not.toHaveBeenCalled()
    expect(api.completeGroupSignOff).not.toHaveBeenCalled()
    expect(api.retryGroupSignOff).not.toHaveBeenCalled()
    expect(api.bringInGroupSignOffPushed).not.toHaveBeenCalled()
    expect(api.saveGroupRecordingLink).not.toHaveBeenCalled()
  })

  it('edits and removes one extra, and a refusal leaves the last good list', async () => {
    const start = {
      ...saved,
      extras: [
        { id: 'a', url: 'https://www.loom.com/share/a', label: 'Mobile' },
        { id: 'b', url: 'https://www.loom.com/share/b' },
      ],
    }
    api.readGroupSignOff.mockResolvedValueOnce(view('c', { recording: start }))
    const s = store()
    await s.refresh()
    const edited = {
      ...start,
      extras: [{ id: 'a', url: 'https://www.loom.com/share/a' }, start.extras[1]!],
    }
    api.editGroupRecordingExtra.mockResolvedValueOnce(edited)
    api.readGroupSignOff.mockResolvedValueOnce(view('c', { recording: edited }))
    expect(await s.editRecordingExtra('a', 'https://www.loom.com/share/a', '   ')).toBe(true)
    expect(api.editGroupRecordingExtra).toHaveBeenCalledWith('g1', 'a', {
      url: 'https://www.loom.com/share/a',
      label: '',
    })
    expect(s.getState().data?.recording.extras).toEqual(edited.extras)
    expect(api.decideGroupSignOff).not.toHaveBeenCalled()

    api.removeGroupRecordingExtra.mockRejectedValueOnce(refused(404, 'That recording is gone.'))
    const reads = api.readGroupSignOff.mock.calls.length
    expect(await s.removeRecordingExtra('a')).toBe(false)
    expect(s.getState().recordingError).toBe('That recording is gone.')
    expect(s.getState().data?.recording.extras).toEqual(edited.extras)
    expect(s.getState().data?.recording.primary).toBe(primary)
    expect(api.readGroupSignOff).toHaveBeenCalledTimes(reads)

    const removed = { ...edited, extras: [edited.extras[1]!] }
    api.removeGroupRecordingExtra.mockResolvedValueOnce(removed)
    api.readGroupSignOff.mockResolvedValueOnce(view('c', { recording: removed }))
    expect(await s.removeRecordingExtra('a')).toBe(true)
    expect(s.getState().data?.recording.extras).toEqual([
      { id: 'b', url: 'https://www.loom.com/share/b' },
    ])
    expect(api.decideGroupSignOff).not.toHaveBeenCalled()
    expect(api.completeGroupSignOff).not.toHaveBeenCalled()
  })

  it('does not let an extra stand in for a missing primary', async () => {
    const s = await opened()
    s.startEdit(KEY)
    s.changeDraft(KEY, 'Keep {{loom}} and https://pasted.example/keep')
    const extraOnly = {
      script: [],
      extras: [{ id: 'e', url: 'https://www.loom.com/share/e', label: 'Mobile' }],
      videos: [] as { id: string; name: string; evidenceId: string }[],
    }
    api.addGroupRecordingExtra.mockResolvedValueOnce(extraOnly)
    api.readGroupSignOff.mockResolvedValueOnce(view('a', { recording: extraOnly }))
    expect(await s.addRecordingExtra('https://www.loom.com/share/e', 'Mobile')).toBe(true)
    expect(s.getState().drafts[KEY]?.text).toBe('Keep {{loom}} and https://pasted.example/keep')
    expect(s.getState().data?.recording.primary).toBeUndefined()
    expect(s.getState().data?.recording.extras).toEqual(extraOnly.extras)
    expect(api.decideGroupSignOff).not.toHaveBeenCalled()
  })

  it('does not send a broken extra, and leaves the list alone', async () => {
    const s = await opened()
    expect(await s.addRecordingExtra('https://www.loom.com/share/e', 'a\nb')).toBe(false)
    expect(s.getState().recordingError).toBe('A label stays on one line.')
    expect(await s.editRecordingExtra('e', 'ftp://a.b/c', 'Mobile')).toBe(false)
    expect(await s.addRecordingExtra('  ')).toBe(false)
    expect(await s.removeRecordingExtra('')).toBe(false)
    expect(api.addGroupRecordingExtra).not.toHaveBeenCalled()
    expect(api.editGroupRecordingExtra).not.toHaveBeenCalled()
    expect(api.removeGroupRecordingExtra).not.toHaveBeenCalled()
    expect(api.decideGroupSignOff).not.toHaveBeenCalled()
    expect(s.getState().data?.recording.extras).toEqual([])
  })

  it('leaves the Slack draft and the sign-off alone after sign-off', async () => {
    const start = {
      ...saved,
      extras: [{ id: 'a', url: 'https://www.loom.com/share/a', label: 'Mobile' }],
    }
    api.readGroupSignOff.mockResolvedValueOnce(
      view('c', { canDecide: false, canEditOutputs: true, status: 'succeeded', recording: start }),
    )
    const s = store()
    await s.refresh()
    s.startEdit(KEY)
    s.changeDraft(KEY, 'Leave {{loom}} and https://pasted.example/keep\nSigned off.')
    const edited = {
      ...start,
      extras: [{ id: 'a', url: 'https://www.loom.com/share/next', label: 'Phone' }],
    }
    api.editGroupRecordingExtra.mockResolvedValueOnce(edited)
    api.readGroupSignOff.mockResolvedValueOnce(
      view('c', {
        canDecide: false,
        canEditOutputs: true,
        status: 'succeeded',
        recording: edited,
      }),
    )
    expect(await s.editRecordingExtra('a', 'https://www.loom.com/share/next', 'Phone')).toBe(true)
    expect(s.getState().drafts[KEY]?.text).toBe(
      'Leave {{loom}} and https://pasted.example/keep\nSigned off.',
    )
    expect(s.getState().data?.canDecide).toBe(false)
    expect(s.getState().data?.status).toBe('succeeded')
    expect(s.getState().data?.recording.extras).toEqual(edited.extras)
    expect(api.decideGroupSignOff).not.toHaveBeenCalled()
    expect(api.saveGroupRecordingLink).not.toHaveBeenCalled()
  })

  it('keeps extras on the recording when a later read fails', async () => {
    const recording = {
      ...saved,
      extras: [{ id: 'e', url: 'https://www.loom.com/share/extra', label: 'Mobile' }],
    }
    api.readGroupSignOff.mockResolvedValueOnce(view('a', { recording, attachments: [] }))
    const s = store()
    await s.refresh()
    api.readGroupSignOff.mockRejectedValueOnce(refused(500, 'Disk full.'))
    await s.refresh()
    expect(s.getState().readError).toBe('Disk full.')
    expect(s.getState().data?.recording.extras).toEqual(recording.extras)
    expect(s.getState().data?.attachments).toEqual([])
    expect(s.getState().data?.repos).toEqual([])
  })
})
