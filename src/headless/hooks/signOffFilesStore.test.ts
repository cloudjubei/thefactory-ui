import { beforeEach, describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({ addSignOffFile: vi.fn() }))
vi.mock('../api/signOffFileApi', () => api)

import { SIGN_OFF_FILE_TEXT } from '../utils/signOffFileConstants'
import { SignOffFilesStore } from './signOffFilesStore'

const TARGET = { kind: 'run' as const, runId: 'r1' }
const FILE = { name: 'a.png', size: 1, blob: new Blob(['x']) }
const sender = { apiBaseUrl: 'http://backend', token: 't', sendFileFromUri: undefined }
const FILED = {
  evidenceId: 'e1',
  projectId: 'p',
  name: 'a.png',
  kind: 'screenshot',
  mediaType: 'image/png',
  downloadPath: '/x',
}

beforeEach(() => {
  api.addSignOffFile.mockReset()
})

describe('SignOffFilesStore', () => {
  it('says the file is on its way at once, then lists it as added', async () => {
    let finish: (value: unknown) => void = () => {}
    api.addSignOffFile.mockReturnValue(new Promise((resolve) => (finish = resolve)))
    const store = new SignOffFilesStore(() => sender)
    const adding = store.add(TARGET, FILE)
    expect(store.getState()).toEqual({ adding: 'a.png', error: null, added: [] })
    finish(FILED)
    expect(await adding).toMatchObject({ name: FILE.name })
    expect(store.getState()).toEqual({ adding: null, error: null, added: [FILED] })
    expect(api.addSignOffFile).toHaveBeenCalledWith(TARGET, FILE, sender)
  })

  it('sends what a file proves with it', async () => {
    api.addSignOffFile.mockResolvedValue(FILED)
    const store = new SignOffFilesStore(() => sender)
    const proof = { featureId: 'f1', label: 'After reload' }
    await store.add(TARGET, FILE, proof)
    expect(api.addSignOffFile).toHaveBeenCalledWith(TARGET, FILE, sender, proof)
  })

  it('takes one file at a time', async () => {
    api.addSignOffFile.mockReturnValue(new Promise(() => {}))
    const store = new SignOffFilesStore(() => sender)
    void store.add(TARGET, FILE)
    expect(await store.add(TARGET, { ...FILE, name: 'b.png' })).toBeUndefined()
    expect(store.getState()).toMatchObject({ adding: 'a.png', error: SIGN_OFF_FILE_TEXT.busy })
    expect(api.addSignOffFile).toHaveBeenCalledTimes(1)
  })

  it('says why a file was not added, and clears that on the next', async () => {
    api.addSignOffFile.mockRejectedValueOnce(new Error('Too large.'))
    const store = new SignOffFilesStore(() => sender)
    const listener = vi.fn()
    store.subscribe(listener)
    expect(await store.add(TARGET, FILE)).toBeUndefined()
    expect(store.getState()).toEqual({ adding: null, error: 'Too large.', added: [] })
    api.addSignOffFile.mockResolvedValueOnce(FILED)
    expect(await store.add(TARGET, FILE)).toBeDefined()
    expect(store.getState().error).toBeNull()
    expect(listener).toHaveBeenCalled()
  })
})
