import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  PROJECT_APP_DOCUMENT_MEDIA_TYPES,
  PROJECT_APP_FILE_NAME_HIDDEN,
  PROJECT_APP_FILE_NAME_SEPARATOR,
  PROJECT_APP_FILE_NOT_KEPT,
  PROJECT_APP_FILE_SAVE_ONE_SOURCE,
  PROJECT_APP_FILES_NONE,
  PROJECT_APP_SPREADSHEET_MEDIA_TYPE,
} from 'thefactory-tools/constants'
import { dispatchFilesBridge } from './filesBridge'
import {
  listProjectAppFiles,
  makeProjectAppDocument,
  makeProjectAppSpreadsheet,
  putProjectAppFiles,
  readProjectAppFile,
  removeProjectAppFile,
} from './generated'
import {
  APP_FILES_LIST_FAILED,
  APP_FILES_MAKE_FAILED,
  APP_FILES_NO_PROJECT,
  APP_FILES_READ_FAILED,
  APP_FILES_SAVE_FAILED,
} from '../utils/appFilesConstants'
import type { SaveAppFile } from '../utils/appFilesTypes'

vi.mock('./generated', () => ({
  listProjectAppFiles: vi.fn(),
  makeProjectAppDocument: vi.fn(),
  makeProjectAppSpreadsheet: vi.fn(),
  putProjectAppFiles: vi.fn(),
  readProjectAppFile: vi.fn(),
  removeProjectAppFile: vi.fn(),
}))

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const asMock = (fn: unknown) => fn as any

const FILE = { name: 'route.gpx', mediaType: 'application/gpx+xml', base64: 'aGk=' }
const KEPT = {
  folder: 'Walks',
  name: 'route.gpx',
  mediaType: 'application/gpx+xml',
  bytes: 2,
  keptAt: '2026-01-02T03:04:05.000Z',
}

const save = vi.fn<SaveAppFile>()
const ask = (name: string, payload?: unknown, projectId: string | undefined = 'trails') =>
  dispatchFilesBridge(projectId, { type: `overseer:${name}`, payload }, save)

const refusal = (status: number, data: unknown) =>
  Object.assign(new Error(`Request failed with status code ${status}`), {
    isAxiosError: true,
    response: { status, data },
  })

const calls = () =>
  [
    listProjectAppFiles,
    makeProjectAppDocument,
    makeProjectAppSpreadsheet,
    putProjectAppFiles,
    readProjectAppFile,
    removeProjectAppFile,
  ].flatMap((fn) => asMock(fn).mock.calls)

beforeEach(() => {
  vi.resetAllMocks()
  save.mockResolvedValue(true)
})

describe('dispatchFilesBridge', () => {
  it.each(['data.query', 'files.rename', 'files'])('passes %s through', async (name) => {
    expect(await ask(name, { folder: 'Walks' })).toBeUndefined()
    expect(calls()).toEqual([])
  })

  it('keeps the files handed over, in the app’s own project whatever the payload names', async () => {
    asMock(putProjectAppFiles).mockResolvedValue({ data: { files: [KEPT] } })
    const payload = {
      folder: 'Walks',
      files: [{ ...FILE, projectId: 'other' }],
      projectId: 'other',
      path: { projectId: 'other' },
    }
    expect(await ask('files.put', payload)).toEqual({ files: [KEPT] })
    expect(asMock(putProjectAppFiles).mock.calls).toEqual([
      [
        {
          path: { projectId: 'trails' },
          body: { folder: 'Walks', files: [FILE] },
          throwOnError: true,
        },
      ],
    ])
  })

  it.each([
    [{ folder: 'Walks', projectId: 'other' }, { folder: 'Walks' }],
    [{}, {}],
    [undefined, {}],
  ])('lists the kept files for %j', async (payload, query) => {
    asMock(listProjectAppFiles).mockResolvedValue({ data: [KEPT] })
    expect(await ask('files.list', payload)).toEqual([KEPT])
    expect(asMock(listProjectAppFiles).mock.calls).toEqual([
      [{ path: { projectId: 'trails' }, query, throwOnError: true }],
    ])
  })

  it.each([true, false])('removes one kept file, answering removed %s', async (removed) => {
    asMock(removeProjectAppFile).mockResolvedValue({ data: { removed } })
    const payload = { folder: 'Walks', name: 'route.gpx', projectId: 'other' }
    expect(await ask('files.remove', payload)).toEqual({ removed })
    expect(asMock(removeProjectAppFile).mock.calls).toEqual([
      [
        {
          path: { projectId: 'trails' },
          query: { folder: 'Walks', name: 'route.gpx' },
          throwOnError: true,
        },
      ],
    ])
  })

  it.each([true, false])('saves a file the app made, answering saved %s', async (saved) => {
    save.mockResolvedValue(saved)
    expect(await ask('files.save', FILE)).toEqual({ saved })
    expect(save.mock.calls).toEqual([[FILE]])
    expect(calls()).toEqual([])
  })

  it.each([
    [undefined, 'route.gpx'],
    ['Sunday.gpx', 'Sunday.gpx'],
  ])('saves a kept file’s bytes, asked under the name %s', async (name, savedAs) => {
    const blob = new Blob([new Uint8Array([0, 255, 128])], { type: 'application/gpx+xml' })
    asMock(readProjectAppFile).mockResolvedValue({ data: blob })
    const kept = { folder: 'Walks', name: 'route.gpx', projectId: 'other' }
    expect(await ask('files.save', { kept, ...(name ? { name } : {}) })).toEqual({ saved: true })
    expect(asMock(readProjectAppFile).mock.calls).toEqual([
      [
        {
          path: { projectId: 'trails' },
          query: { folder: 'Walks', name: 'route.gpx' },
          responseType: 'blob',
          throwOnError: true,
        },
      ],
    ])
    expect(save.mock.calls).toEqual([[{ name: savedAs, mediaType: 'application/gpx+xml', blob }]])
    expect((save.mock.calls[0]![0] as { blob: Blob }).blob).toBe(blob)
  })

  it('saves a kept file of no known type as plain bytes', async () => {
    asMock(readProjectAppFile).mockResolvedValue({ data: new Blob(['x']) })
    await ask('files.save', { kept: { folder: 'Walks', name: 'route' } })
    expect(save.mock.calls[0]![0]).toMatchObject({ mediaType: 'application/octet-stream' })
  })

  it.each([
    [
      'files.put',
      { folder: '../up', files: [FILE] },
      PROJECT_APP_FILE_NAME_SEPARATOR('The folder name'),
    ],
    ['files.put', { folder: 'Walks', files: [] }, PROJECT_APP_FILES_NONE],
    ['files.list', { folder: '.git' }, PROJECT_APP_FILE_NAME_HIDDEN('The folder name')],
    [
      'files.remove',
      { folder: 'Walks', name: 'a/b' },
      PROJECT_APP_FILE_NAME_SEPARATOR('The file name'),
    ],
    [
      'files.save',
      { ...FILE, name: '..\\run.bat' },
      PROJECT_APP_FILE_NAME_SEPARATOR('The file name'),
    ],
    [
      'files.save',
      { kept: { folder: 'Walks', name: 'route.gpx' }, name: '.profile' },
      PROJECT_APP_FILE_NAME_HIDDEN('The file name'),
    ],
    [
      'files.save',
      { ...FILE, kept: { folder: 'Walks', name: 'a' } },
      PROJECT_APP_FILE_SAVE_ONE_SOURCE,
    ],
  ])('refuses %s of %j before anything is sent or saved', async (name, payload, reason) => {
    await expect(ask(name, payload)).rejects.toThrow(reason)
    expect(calls()).toEqual([])
    expect(save).not.toHaveBeenCalled()
  })

  it('refuses every message while no project is open', async () => {
    for (const name of ['files.put', 'files.list', 'files.remove', 'files.save']) {
      await expect(
        dispatchFilesBridge(undefined, { type: `overseer:${name}`, payload: FILE }, save),
      ).rejects.toThrow(APP_FILES_NO_PROJECT)
    }
    expect(calls()).toEqual([])
    expect(save).not.toHaveBeenCalled()
  })

  it.each([
    [putProjectAppFiles, 'files.put', { folder: 'Walks', files: [FILE] }],
    [listProjectAppFiles, 'files.list', {}],
    [removeProjectAppFile, 'files.remove', { folder: 'Walks', name: 'a' }],
  ])('says what the backend said when a call is refused', async (call, name, payload) => {
    asMock(call).mockRejectedValue(refusal(400, { error: 'This project is full.' }))
    await expect(ask(name, payload)).rejects.toThrow(/^This project is full\.$/)
  })

  it('says something readable when the backend gave no reason', async () => {
    asMock(listProjectAppFiles).mockRejectedValue('')
    await expect(ask('files.list')).rejects.toThrow(APP_FILES_LIST_FAILED)
  })

  it('reads the backend’s reason out of a refused read’s bytes', async () => {
    const reason = PROJECT_APP_FILE_NOT_KEPT({ folder: 'Walks', name: 'gone' })
    const body = new Blob([JSON.stringify({ error: reason })], { type: 'application/json' })
    asMock(readProjectAppFile).mockRejectedValue(refusal(404, body))
    await expect(ask('files.save', { kept: { folder: 'Walks', name: 'gone' } })).rejects.toThrow(
      reason,
    )
    expect(save).not.toHaveBeenCalled()
  })

  it('stays readable when a refused read’s bytes hold no reason', async () => {
    asMock(readProjectAppFile).mockRejectedValue(refusal(502, new Blob(['<html>'])))
    await expect(ask('files.save', { kept: { folder: 'Walks', name: 'a' } })).rejects.toThrow(
      'The backend is temporarily unavailable. Try again in a moment.',
    )
    asMock(readProjectAppFile).mockRejectedValue('')
    await expect(ask('files.save', { kept: { folder: 'Walks', name: 'a' } })).rejects.toThrow(
      APP_FILES_READ_FAILED,
    )
  })

  it('says why the device could not save it', async () => {
    save.mockRejectedValueOnce(new Error('Update the app to save files.'))
    await expect(ask('files.save', FILE)).rejects.toThrow('Update the app to save files.')
    save.mockRejectedValueOnce(undefined)
    await expect(ask('files.save', FILE)).rejects.toThrow(APP_FILES_SAVE_FAILED)
  })

  describe('a document', () => {
    const document = { title: 'A walk', blocks: [{ kind: 'paragraph', text: 'Uphill.' }] }
    const WALK = { name: 'walk.docx', format: 'word', document }

    it('is made for the app’s own project and saved by its name', async () => {
      const blob = new Blob(['word'])
      asMock(makeProjectAppDocument).mockResolvedValue({ data: blob })
      expect(await ask('files.save', { ...WALK, projectId: 'other' })).toEqual({ saved: true })
      expect(asMock(makeProjectAppDocument).mock.calls).toEqual([
        [
          {
            path: { projectId: 'trails' },
            body: WALK,
            responseType: 'blob',
            throwOnError: true,
          },
        ],
      ])
      expect(save.mock.calls).toEqual([
        [{ name: 'walk.docx', mediaType: PROJECT_APP_DOCUMENT_MEDIA_TYPES.word, blob }],
      ])
    })

    it('that is wrong is refused before anything is sent', async () => {
      const wrong = { ...WALK, document: { title: 'A walk' } }
      await expect(ask('files.save', wrong)).rejects.toThrow('blocks')
      expect(calls()).toEqual([])
    })

    it('that could not be made says why, and saves nothing', async () => {
      const bytes = new Blob([JSON.stringify({ error: 'The printer is out.' })])
      asMock(makeProjectAppDocument).mockRejectedValueOnce(refusal(500, bytes))
      await expect(ask('files.save', WALK)).rejects.toThrow('The printer is out.')
      asMock(makeProjectAppDocument).mockRejectedValueOnce(new Error(''))
      await expect(ask('files.save', WALK)).rejects.toThrow(APP_FILES_MAKE_FAILED)
      expect(save).not.toHaveBeenCalled()
    })
  })

  describe('a spreadsheet', () => {
    const spreadsheet = { sheets: [{ name: 'Walks', cells: [{ address: 'A1', value: 4 }] }] }
    const WALKS = { name: 'walks.xlsx', spreadsheet }

    it('is made for the app’s own project and saved by its name', async () => {
      const blob = new Blob(['excel'])
      asMock(makeProjectAppSpreadsheet).mockResolvedValue({ data: blob })
      expect(await ask('files.save', { ...WALKS, projectId: 'other' })).toEqual({ saved: true })
      expect(asMock(makeProjectAppSpreadsheet).mock.calls[0][0]).toMatchObject({
        path: { projectId: 'trails' },
        body: WALKS,
      })
      expect(save.mock.calls).toEqual([
        [{ name: 'walks.xlsx', mediaType: PROJECT_APP_SPREADSHEET_MEDIA_TYPE, blob }],
      ])
    })

    it('that is wrong is refused before anything is sent', async () => {
      const wrong = { ...WALKS, spreadsheet: { sheets: [] } }
      await expect(ask('files.save', wrong)).rejects.toThrow('has no sheets')
      expect(calls()).toEqual([])
    })
  })
})
