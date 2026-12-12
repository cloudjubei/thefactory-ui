import { beforeEach, describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({
  readRunSignOffAttachments: vi.fn(),
  removeRunSignOffAttachment: vi.fn(),
}))
vi.mock('../api/runSignOffAttachmentsApi', () => api)
const files = vi.hoisted(() => ({ readSignOffAttachment: vi.fn() }))
vi.mock('../api/groupSignOffApi', () => files)

import { RunSignOffAttachmentsStore } from './runSignOffAttachmentsStore'

const shot = (evidenceId: string) => ({
  evidenceId,
  projectId: 'site',
  name: `Screen ${evidenceId}`,
  kind: 'screenshot' as const,
  downloadPath: `/d/${evidenceId}`,
})
const DATA = { attachments: [shot('e1'), shot('e2')], canRemove: true }

const deferred = <T>() => {
  let resolve!: (value: T) => void
  let reject!: (err: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

const opened = async () => {
  const store = new RunSignOffAttachmentsStore('r1')
  await store.refresh()
  return store
}

beforeEach(() => {
  for (const fn of [...Object.values(api), ...Object.values(files)]) fn.mockReset()
  api.readRunSignOffAttachments.mockResolvedValue(DATA)
})

describe('RunSignOffAttachmentsStore', () => {
  it('reads the run’s attachments', async () => {
    const store = await opened()
    expect(api.readRunSignOffAttachments).toHaveBeenCalledWith('r1')
    expect(store.getState()).toMatchObject({ data: DATA, readError: null })
  })

  it('says why it could not be read, keeping what it showed', async () => {
    const store = await opened()
    api.readRunSignOffAttachments.mockRejectedValueOnce(new Error('Disk full.'))
    await store.refresh()
    expect(store.getState()).toMatchObject({ data: DATA, readError: 'Disk full.' })
  })

  it('takes one off at once, then reads the list again once the host answers', async () => {
    const store = await opened()
    const answer = deferred<void>()
    api.removeRunSignOffAttachment.mockReturnValueOnce(answer.promise)
    const removing = store.remove('e1')
    expect(store.getState().removing).toEqual(['e1'])
    api.readRunSignOffAttachments.mockResolvedValueOnce({ ...DATA, attachments: [shot('e2')] })
    answer.resolve()
    expect(await removing).toBe(true)
    expect(api.removeRunSignOffAttachment).toHaveBeenCalledWith('r1', 'e1')
    expect(store.getState()).toMatchObject({ removing: [], data: { attachments: [shot('e2')] } })
  })

  it('takes it out of the run’s open edits at once, by its name, and keeps that once the host agrees', async () => {
    const store = await opened()
    const undo = vi.fn()
    const outputs = vi.fn(() => undo)
    api.removeRunSignOffAttachment.mockResolvedValueOnce(undefined)
    expect(await store.remove('e1', outputs)).toBe(true)
    expect(outputs).toHaveBeenCalledWith({ evidenceId: 'e1', names: ['Screen e1'] })
    expect(undo).not.toHaveBeenCalled()
  })

  it('puts the run’s open edits back when refused, and leaves them alone for one not listed', async () => {
    const store = await opened()
    const undo = vi.fn()
    const outputs = vi.fn(() => undo)
    api.removeRunSignOffAttachment.mockRejectedValueOnce(new Error('This sign-off is over.'))
    expect(await store.remove('e1', outputs)).toBe(false)
    expect(undo).toHaveBeenCalledTimes(1)
    expect(await store.remove('ghost', outputs)).toBe(false)
    expect(outputs).toHaveBeenCalledTimes(1)
  })

  it('puts it back and says why when refused', async () => {
    const store = await opened()
    api.removeRunSignOffAttachment.mockRejectedValueOnce(new Error('This sign-off is over.'))
    expect(await store.remove('e1')).toBe(false)
    expect(store.getState()).toMatchObject({ removing: [], actionError: 'This sign-off is over.' })
  })

  it('sends it once however often it is pressed, nothing for one not listed or once ended', async () => {
    const store = await opened()
    const answer = deferred<void>()
    api.removeRunSignOffAttachment.mockReturnValueOnce(answer.promise)
    const removing = store.remove('e1')
    expect(await store.remove('e1')).toBe(false)
    expect(await store.remove('ghost')).toBe(false)
    answer.resolve()
    await removing
    api.readRunSignOffAttachments.mockResolvedValueOnce({ ...DATA, canRemove: false })
    await store.refresh()
    expect(await store.remove('e2')).toBe(false)
    expect(api.removeRunSignOffAttachment).toHaveBeenCalledTimes(1)
  })

  it('fetches a file for its download, showing it working, and says why it failed', async () => {
    const store = await opened()
    const bytes = deferred<ArrayBuffer>()
    files.readSignOffAttachment.mockReturnValueOnce(bytes.promise)
    const reading = store.readAttachment(shot('e1'))
    expect(store.getState().fetches.e1).toEqual({ busy: true })
    bytes.resolve(new ArrayBuffer(2))
    expect((await reading)?.byteLength).toBe(2)
    expect(store.getState().fetches.e1).toBeUndefined()
    files.readSignOffAttachment.mockRejectedValueOnce(new Error('Gone.'))
    expect(await store.readAttachment(shot('e1'))).toBeUndefined()
    expect(store.getState().fetches.e1).toEqual({ busy: false, error: 'Gone.' })
  })
})
