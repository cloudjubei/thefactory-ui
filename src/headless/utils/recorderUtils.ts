import {
  RECORDING_DEFAULT_TICKED,
  RECORDING_MANIFEST_VERSION,
  RECORDING_STREAM_FILES,
  RECORDING_UNCAPTURED_INPUT_TYPES,
} from 'thefactory-tools/constants'
import type {
  RecordingEntry,
  RecordingLineStreamName,
  RecordingManifest,
  RecordingStreamInfo,
  RecordingStreamName,
} from 'thefactory-tools/types'
import { redactRecording } from 'thefactory-tools/utils'
import type { ChatContext } from '../api/generated'
import {
  CHAT_RECORDINGS_PATH,
  RECORDER_BODY_MAX,
  RECORDER_CLIP_MIME_TYPES,
  RECORDER_CUT_MARK,
  RECORDER_LOCAL_PROTOCOL,
  RECORDER_LOCAL_ROOT,
  RECORDER_TEXT_MAX,
} from './recorderConstants'
import type { RecorderResult, RecordingDescription, RecordingLocalAddress } from './recorderTypes'

/** The best clip format the browser records, or none when it records no webm. Pure. */
export function clipMimeTypeOf(isSupported: (mimeType: string) => boolean): string | undefined {
  return RECORDER_CLIP_MIME_TYPES.find((mimeType) => isSupported(mimeType))
}

/** Whole milliseconds from the clip start to `at`; what came before the start is at 0. Pure. */
export function recordingTimeOf(at: number, origin: number): number {
  return Math.max(0, Math.round(at - origin))
}

/** The text, or its first `max` characters marked as cut. Pure. */
export function cutText(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, max)}${RECORDER_CUT_MARK}` : text
}

function jsonOrText(value: unknown): string {
  try {
    const json = JSON.stringify(value)
    if (json !== undefined) return json
  } catch {
    return String(value)
  }
  return String(value)
}

function valueText(value: unknown): string {
  if (typeof value === 'string') return redactRecording(value)
  if (value instanceof Error) return `${value.name}: ${redactRecording(value.message)}`
  if (value === undefined) return 'undefined'
  if (typeof value === 'object' && value !== null) return redactRecording(jsonOrText(value))
  return String(value)
}

/** A console call's arguments as the one line the console shows, each redacted before the line is cut. Pure. */
export function consoleTextOf(args: readonly unknown[]): string {
  return cutText(args.map(valueText).join(' '), RECORDER_TEXT_MAX)
}

/** What a thrown value or rejection says, with the stack when it is an error; redacted before it is cut. Pure. */
export function reasonOf(reason: unknown): { message: string; stack?: string } {
  if (reason instanceof Error) {
    return {
      message: cutText(redactRecording(reason.message), RECORDER_TEXT_MAX),
      ...(reason.stack ? { stack: redactRecording(reason.stack) } : {}),
    }
  }
  return { message: cutText(valueText(reason), RECORDER_TEXT_MAX) }
}

/** A request or response body as text, redacted before it is cut; none for no body or a binary one. Pure. */
export function bodyTextOf(body: unknown): string | undefined {
  if (body === undefined || body === null) return undefined
  if (typeof body === 'string') return cutText(redactRecording(body), RECORDER_BODY_MAX)
  if (typeof Blob !== 'undefined' && body instanceof Blob) return undefined
  if (body instanceof ArrayBuffer || ArrayBuffer.isView(body)) return undefined
  return cutText(redactRecording(jsonOrText(body)), RECORDER_BODY_MAX)
}

function plainHeaders(headers: unknown): Record<string, unknown> | undefined {
  if (typeof headers !== 'object' || headers === null) return undefined
  const toJSON = (headers as { toJSON?: unknown }).toJSON
  if (typeof toJSON === 'function') return toJSON.call(headers) as Record<string, unknown>
  return headers as Record<string, unknown>
}

/** Headers as name to text; none when there are none. Pure. */
export function headersOf(headers: unknown): Record<string, string> | undefined {
  const plain = plainHeaders(headers)
  if (!plain) return undefined
  const out: Record<string, string> = {}
  for (const [name, value] of Object.entries(plain)) {
    if (value === undefined || value === null || typeof value === 'function') continue
    out[name] = String(value)
  }
  return Object.keys(out).length > 0 ? out : undefined
}

/** The live connection's address, as a recording names it: never with its token. Pure. */
export function wsSocketUrlOf(baseUrl: string): string {
  return `${baseUrl.replace(/^http/, 'ws').replace(/\/+$/, '')}/ws`
}

/** The inputs a page recording never captures (passwords, files), as one CSS selector. Pure. */
export function uncapturedInputSelector(): string {
  return RECORDING_UNCAPTURED_INPUT_TYPES.map((type) => `input[type="${type}"]`).join(',')
}

/** The route and query that keep a recording's bundle in this chat. Pure. */
export function chatRecordingsUrlOf(context: ChatContext): string {
  return `${CHAT_RECORDINGS_PATH}?context=${encodeURIComponent(JSON.stringify(context))}`
}

function fileNameOf(path: string): string {
  return path.split('/').pop() ?? path
}

/**
 * A recording's manifest: when it ran, what it is of, the clip's file name
 * beside the bundle, each stream it holds, and what is ticked into the
 * message. The source is redacted. Pure.
 */
export function recordingManifestOf(
  result: RecorderResult,
  description: RecordingDescription,
  clipPath: string | null,
): RecordingManifest {
  const clip = clipPath === null ? null : fileNameOf(clipPath)
  const streams: Partial<Record<RecordingStreamName, RecordingStreamInfo>> = {}
  if (clip !== null) streams.video = { file: clip, count: 1, truncated: false }
  for (const [stream, entries] of Object.entries(result.streams) as [
    RecordingLineStreamName,
    RecordingEntry[],
  ][]) {
    streams[stream] = {
      file: RECORDING_STREAM_FILES[stream],
      count: entries.length,
      truncated: result.truncated[stream] === true,
    }
  }
  return {
    v: RECORDING_MANIFEST_VERSION as 1,
    startedAt: result.startedAt,
    durationMs: result.durationMs,
    clip,
    source: redactRecording(description.source),
    client: description.client,
    streams,
    ticked: [...(description.ticked ?? RECORDING_DEFAULT_TICKED)],
  }
}

/**
 * Where a page loaded from the disk sits, to name it by `route` in its recording; none for a page
 * served over the network, whose address names no folder of the person's. Pure.
 */
export function localAddressOf(
  location: { protocol: string; href: string },
  route: string,
): RecordingLocalAddress | null {
  if (location.protocol !== RECORDER_LOCAL_PROTOCOL) return null
  const page = location.href.split(/[?#]/)[0]
  return { page, folder: page.slice(0, page.lastIndexOf('/') + 1), route }
}

function withoutLocalText(text: string, address: RecordingLocalAddress): string {
  if (text.startsWith(address.page) && /^(?:[?#]|$)/.test(text.slice(address.page.length)))
    return address.route
  return text.split(address.folder).join(RECORDER_LOCAL_ROOT)
}

/**
 * A recorded value with the disk out of it, however deep: the page itself named by its route,
 * the app's files named from its root. Pure.
 */
export function withoutLocalAddress<T>(value: T, address: RecordingLocalAddress): T {
  if (typeof value === 'string') return withoutLocalText(value, address) as T
  if (Array.isArray(value)) return value.map((item) => withoutLocalAddress(item, address)) as T
  if (value && typeof value === 'object')
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, withoutLocalAddress(item, address)]),
    ) as T
  return value
}
