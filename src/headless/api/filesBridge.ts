import {
  PROJECT_APP_DEFAULT_MIME_TYPE,
  PROJECT_APP_DOCUMENT_MEDIA_TYPES,
  PROJECT_APP_FILES_LIST_MESSAGE,
  PROJECT_APP_FILES_PUT_MESSAGE,
  PROJECT_APP_FILES_REMOVE_MESSAGE,
  PROJECT_APP_FILES_SAVE_MESSAGE,
  PROJECT_APP_SPREADSHEET_MEDIA_TYPE,
} from 'thefactory-tools/constants'
import type {
  ProjectAppDocumentFile,
  ProjectAppFileRef,
  ProjectAppFileRemoveResult,
  ProjectAppFileSaveResult,
  ProjectAppFilesPutResult,
  ProjectAppKeptFile,
  ProjectAppSpreadsheetFile,
} from 'thefactory-tools/types'
import {
  projectAppFileRefOf,
  projectAppFileSaveOf,
  projectAppFilesPutOf,
  projectAppFilesQueryOf,
} from 'thefactory-tools/utils'
import {
  listProjectAppFiles,
  makeProjectAppDocument,
  makeProjectAppSpreadsheet,
  putProjectAppFiles,
  readProjectAppFile,
  removeProjectAppFile,
} from './generated'
import { extractErrorMessage } from './errorMessage'
import { bridgeMessageName, type BridgeRequest } from '../utils/appBridge'
import {
  APP_FILES_LIST_FAILED,
  APP_FILES_MAKE_FAILED,
  APP_FILES_NO_PROJECT,
  APP_FILES_PUT_FAILED,
  APP_FILES_READ_FAILED,
  APP_FILES_REMOVE_FAILED,
  APP_FILES_SAVE_FAILED,
} from '../utils/appFilesConstants'
import type { AppFileToSave, SaveAppFile } from '../utils/appFilesTypes'

type FilesBridgeAnswer =
  | ProjectAppFilesPutResult
  | ProjectAppKeptFile[]
  | ProjectAppFileRemoveResult
  | ProjectAppFileSaveResult

async function readably<T>(failed: string, act: () => Promise<T>): Promise<T> {
  try {
    return await act()
  } catch (err) {
    throw new Error(extractErrorMessage(err, failed))
  }
}

/** A read asked for as bytes is refused in bytes too: its reason is read out of them. */
async function withRefusalRead(err: unknown): Promise<unknown> {
  const response = (err as { response?: { data?: unknown } } | null | undefined)?.response
  if (!(response?.data instanceof Blob)) return err
  const data: unknown = await new Response(response.data).json().catch(() => undefined)
  return Object.assign(err as object, { response: { ...response, data } })
}

async function bytesOf(answer: Promise<{ data: unknown }>): Promise<Blob> {
  try {
    return (await answer).data as Blob
  } catch (err) {
    throw await withRefusalRead(err)
  }
}

const readKeptFile = (projectId: string, query: ProjectAppFileRef): Promise<Blob> =>
  bytesOf(
    readProjectAppFile({
      path: { projectId },
      query,
      responseType: 'blob',
      throwOnError: true,
    }),
  )

const makeDocument = (projectId: string, body: ProjectAppDocumentFile): Promise<Blob> =>
  bytesOf(
    makeProjectAppDocument({
      path: { projectId },
      body,
      responseType: 'blob',
      throwOnError: true,
    }),
  )

const makeSpreadsheet = (projectId: string, body: ProjectAppSpreadsheetFile): Promise<Blob> =>
  bytesOf(
    makeProjectAppSpreadsheet({
      path: { projectId },
      body,
      responseType: 'blob',
      throwOnError: true,
    }),
  )

async function fileToSave(projectId: string, payload: unknown): Promise<AppFileToSave> {
  const asked = projectAppFileSaveOf(payload)
  if (asked.from === 'app') return asked.file
  if (asked.from === 'document') {
    const { name, format, document } = asked
    const blob = await readably(APP_FILES_MAKE_FAILED, () =>
      makeDocument(projectId, { name, format, document }),
    )
    return { name, mediaType: PROJECT_APP_DOCUMENT_MEDIA_TYPES[format], blob }
  }
  if (asked.from === 'spreadsheet') {
    const { name, spreadsheet } = asked
    const blob = await readably(APP_FILES_MAKE_FAILED, () =>
      makeSpreadsheet(projectId, { name, spreadsheet }),
    )
    return { name, mediaType: PROJECT_APP_SPREADSHEET_MEDIA_TYPE, blob }
  }
  const blob = await readably(APP_FILES_READ_FAILED, () => readKeptFile(projectId, asked.ref))
  return { name: asked.name, mediaType: blob.type || PROJECT_APP_DEFAULT_MIME_TYPE, blob }
}

/**
 * `overseer:files.put`, `files.list`, `files.remove` and `files.save`: the files an app hands over,
 * kept for its own project whatever the payload names, and saved to the person's device by the
 * platform's `save`. Other messages pass through.
 */
export async function dispatchFilesBridge(
  projectId: string | undefined,
  req: BridgeRequest,
  save: SaveAppFile,
): Promise<FilesBridgeAnswer | undefined> {
  const own = (): { projectId: string } => {
    if (!projectId) throw new Error(APP_FILES_NO_PROJECT)
    return { projectId }
  }
  switch (bridgeMessageName(req.type)) {
    case PROJECT_APP_FILES_PUT_MESSAGE: {
      const path = own()
      const body = projectAppFilesPutOf(req.payload)
      return readably(
        APP_FILES_PUT_FAILED,
        async () => (await putProjectAppFiles({ path, body, throwOnError: true })).data,
      )
    }
    case PROJECT_APP_FILES_LIST_MESSAGE: {
      const path = own()
      const query = projectAppFilesQueryOf(req.payload)
      return readably(
        APP_FILES_LIST_FAILED,
        async () => (await listProjectAppFiles({ path, query, throwOnError: true })).data,
      )
    }
    case PROJECT_APP_FILES_REMOVE_MESSAGE: {
      const path = own()
      const query = projectAppFileRefOf(req.payload)
      return readably(
        APP_FILES_REMOVE_FAILED,
        async () => (await removeProjectAppFile({ path, query, throwOnError: true })).data,
      )
    }
    case PROJECT_APP_FILES_SAVE_MESSAGE: {
      const file = await fileToSave(own().projectId, req.payload)
      return { saved: await readably(APP_FILES_SAVE_FAILED, () => save(file)) }
    }
    default:
      return undefined
  }
}
