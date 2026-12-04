import type { ChatAttachmentFile, SendFileFromUri } from './chatAttachmentUploadTypes'
import { errorStatus, extractErrorMessage } from './errorMessage'
import { client } from './generated/client.gen'

const FILE_MEDIA_TYPE = 'application/octet-stream'

/** A refused or broken upload. `status` is absent when the backend never answered. */
export class RawFileUploadError extends Error {
  readonly status: number | undefined

  constructor(message: string, status?: number) {
    super(message)
    this.name = 'RawFileUploadError'
    this.status = status
  }
}

/** How a file reaches the backend: a web file over the API client, a native one from its uri. */
export type RawFileUploadOptions = {
  apiBaseUrl: string | null
  token: string | null
  sendFileFromUri: SendFileFromUri | undefined
  onProgress?: (sentBytes: number, totalBytes: number | undefined) => void
}

/** What an upload says when the backend gives no reason, and when a native app has no way to send. */
export type RawFileUploadText = { failed: string; noUriSender: string }

function refusalReason(body: string, failed: string): string {
  try {
    const error = (JSON.parse(body) as { error?: unknown }).error
    if (typeof error === 'string' && error.trim()) return error.trim()
  } catch {
    return failed
  }
  return failed
}

async function sendBlob<T>(
  url: string,
  file: Extract<ChatAttachmentFile, { blob: Blob }>,
  onProgress: RawFileUploadOptions['onProgress'],
  text: RawFileUploadText,
): Promise<T> {
  try {
    const { data } = await client.instance.post<T>(url, file.blob, {
      baseURL: client.getConfig().baseURL ?? '',
      headers: { 'Content-Type': FILE_MEDIA_TYPE },
      timeout: 0,
      onUploadProgress: ({ loaded, total }) => onProgress?.(loaded, total ?? file.size),
    })
    return data
  } catch (err) {
    throw new RawFileUploadError(extractErrorMessage(err, text.failed), errorStatus(err))
  }
}

async function sendFromUri<T>(
  url: string,
  file: Extract<ChatAttachmentFile, { uri: string }>,
  { apiBaseUrl, token, sendFileFromUri, onProgress }: RawFileUploadOptions,
  text: RawFileUploadText,
): Promise<T> {
  if (!sendFileFromUri || !apiBaseUrl) throw new RawFileUploadError(text.noUriSender, 0)
  const { status, body } = await sendFileFromUri({
    uri: file.uri,
    url: `${apiBaseUrl.replace(/\/+$/, '')}${url}`,
    headers: {
      'Content-Type': FILE_MEDIA_TYPE,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(onProgress ? { onProgress } : {}),
  })
  if (status < 200 || status >= 300) {
    throw new RawFileUploadError(refusalReason(body, text.failed), status)
  }
  return JSON.parse(body) as T
}

/**
 * Send a file as the raw request body to `url` (under `/api/v1`), so it streams
 * whatever its size, and answer what the backend returned. Written by hand
 * beside the generated client, which only knows a JSON body; a web file rides
 * the same axios instance, so auth and the 401 handling apply.
 */
export function sendRawFile<T>(
  url: string,
  file: ChatAttachmentFile,
  options: RawFileUploadOptions,
  text: RawFileUploadText,
): Promise<T> {
  return 'blob' in file
    ? sendBlob<T>(url, file, options.onProgress, text)
    : sendFromUri<T>(url, file, options, text)
}
