import type {
  ChatRecordingRef,
  RecordingClient,
  RecordingDomEvent,
  RecordingLineStreamName,
  RecordingManifest,
  RecordingSource,
  RecordingStreamEntries,
  RecordingStreamName,
  RecordingStreams,
} from 'thefactory-tools/types'
import type { ChatContext } from '../api/generated'
import type { UploadChatFile } from '../api/chatAttachmentUploadTypes'

/** Milliseconds since the epoch, as the recorder reads the time. */
export type RecorderNow = () => number

/** Where a source puts what it saw: each entry stamped with the time it happened. */
export interface RecorderSink {
  /** Milliseconds since the epoch, on the recorder's clock. */
  now(): number
  /** Keep an entry of a stream that happened at `at` (epoch ms); its `t` is made from the clip start. */
  push<S extends RecordingLineStreamName>(
    stream: S,
    at: number,
    entry: Omit<RecordingStreamEntries[S], 't'>,
  ): void
}

/** One thing the recorder watches while a clip runs. Started once; the function it returns stops it. */
export interface RecorderSource {
  readonly stream: RecordingLineStreamName
  start(sink: RecorderSink): () => void
}

/**
 * How a client gets the screen to record. Called synchronously inside the key
 * handler (or click) that asked for it, so the browser keeps the person's
 * gesture: web asks `getDisplayMedia` for the current tab, desktop the same,
 * served by its main process.
 */
export interface RecordingMediaHost {
  requestStream(): Promise<MediaStream>
}

/** What the clip recorder needs from the platform. */
export interface ClipRecorderPlatform {
  isTypeSupported(mimeType: string): boolean
  create(stream: MediaStream, options: MediaRecorderOptions): MediaRecorder
}

/** A recorded clip. */
export interface RecordedClip {
  blob: Blob
  mimeType: string
}

/** Everything one recording holds once stopped: the clip (if any), the redacted streams, and when it ran. */
export interface RecorderResult {
  /** ISO time the clip began. */
  startedAt: string
  durationMs: number
  clip: RecordedClip | null
  streams: RecordingStreams
  truncated: Partial<Record<RecordingLineStreamName, boolean>>
}

export type RecorderState = 'idle' | 'starting' | 'recording' | 'stopping'

export interface RecorderOptions {
  sources: readonly RecorderSource[]
  clip?: ClipRecorderPlatform
  now?: RecorderNow
  /** The longest clip; the recording stops on its own past it. */
  maxClipMs?: number
  /** Called when the recording stopped on its own (the cap, or the person ended the screen share). */
  onAutoStop?: (result: RecorderResult) => void
}

/** A network exchange seen by the API client, before it is a stream entry. */
export interface RecordingHttpTap {
  kind: 'http'
  at: number
  method?: string
  url: string
  status?: number
  durationMs?: number
  failure?: string
  requestHeaders?: Record<string, string>
  responseHeaders?: Record<string, string>
  requestBody?: unknown
  responseBody?: unknown
}

/** A WebSocket frame seen by the live connection. */
export interface RecordingWsTap {
  kind: 'ws'
  at: number
  url: string
  direction: 'in' | 'out'
  size: number
  body?: string
}

/** A render error caught by a screen's error boundary. */
export interface RecordingRenderErrorTap {
  kind: 'render'
  at: number
  message: string
  stack?: string
}

export type RecordingTap = RecordingHttpTap | RecordingWsTap | RecordingRenderErrorTap

export type RecordingTapListener = (tap: RecordingTap) => void

/** The rrweb recorder's `record()`, injected so headless never imports a DOM recorder. */
export type RrwebRecord = (options: {
  emit: (event: RecordingDomEvent) => void
  maskAllInputs?: boolean
  maskInputOptions?: Record<string, boolean>
  blockSelector?: string
}) => (() => void) | undefined

/**
 * A page loaded from the disk (the packaged desktop), so its recording names the route shown and
 * the app's own files instead of the folder it was installed in.
 */
export interface RecordingLocalAddress {
  /** The page's own file, without its query or route. */
  page: string
  /** The folder the page's files are loaded from, ending in a slash. */
  folder: string
  /** The route shown, named in place of the page. */
  route: string
}

/** What the console source patches. */
export type RecorderConsole = Pick<Console, 'log' | 'info' | 'warn' | 'error' | 'debug'>

/** The window events the errors source listens to. */
export interface RecorderEventTarget {
  addEventListener(type: string, listener: (event: Event) => void): void
  removeEventListener(type: string, listener: (event: Event) => void): void
}

/** A reading of how the page runs, as the diagnostics overlay shows it. */
export interface RecorderDiagnosticsReading {
  fps?: number
  heapMb?: number
  ws?: string
}

/** What the diagnostics source samples from the platform. */
export interface RecorderDiagnosticsPlatform {
  requestFrame(callback: () => void): number
  cancelFrame(handle: number): void
  heapMb(): number | undefined
  wsState(): string | undefined
  setInterval(callback: () => void, ms: number): ReturnType<typeof setInterval>
  clearInterval(handle: ReturnType<typeof setInterval>): void
}

/** What the recording is of, and who recorded it, for its manifest. */
export interface RecordingDescription {
  source: RecordingSource
  client: RecordingClient
  /** The streams ticked into the message; the video alone unless the person ticks others. */
  ticked?: readonly RecordingStreamName[]
}

/** What `POST /chat-recordings` is sent. */
export interface ChatRecordingBody {
  clip: string | null
  manifest: RecordingManifest
  streams: RecordingStreams
}

/** What `POST /chat-recordings` answers. */
export interface KeptChatRecording {
  bundle: string
  ref: ChatRecordingRef
}

/** Sends a recording's bundle into a chat, beside its uploaded clip. */
export type PostChatRecording = (
  context: ChatContext,
  body: ChatRecordingBody,
) => Promise<KeptChatRecording>

export interface RecordingUploadInput {
  context: ChatContext
  recording: RecorderResult
  description: RecordingDescription
  uploadClip: UploadChatFile
  postBundle: PostChatRecording
  /** Where an earlier try already kept the clip in the chat: it is not sent again. */
  clipPath?: string
  /** Told where the clip was kept, before the bundle is sent, so a retry can reuse it. */
  onClipKept?: (path: string) => void
}
