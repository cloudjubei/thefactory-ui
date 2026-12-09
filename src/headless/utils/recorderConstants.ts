import type { RecorderConsole } from './recorderTypes'

/** The clip formats the recorder asks for, best first: webm with vp9, then vp8, then any webm. */
export const RECORDER_CLIP_MIME_TYPES: readonly string[] = [
  'video/webm;codecs=vp9',
  'video/webm;codecs=vp8',
  'video/webm',
]

/** How often the clip recorder hands over what it has, so a stop loses at most this much. */
export const RECORDER_CLIP_TIMESLICE_MS = 1_000

/** The clip's file name, as it is kept in the chat. */
export const RECORDER_CLIP_NAME = (startedAt: string): string =>
  `recording-${startedAt.replace(/[:.]/g, '-')}.webm`

/** The console methods the console stream records. */
export const RECORDER_CONSOLE_LEVELS: readonly (keyof RecorderConsole)[] = [
  'log',
  'info',
  'warn',
  'error',
  'debug',
]

/** The most characters one console line or error message keeps. */
export const RECORDER_TEXT_MAX = 2_000

/** The most characters one request or response body keeps. */
export const RECORDER_BODY_MAX = 10_000

/** How often the diagnostics stream takes a reading. */
export const RECORDER_DIAGNOSTICS_INTERVAL_MS = 1_000

/** What a cut text is followed by. */
export const RECORDER_CUT_MARK = '…'

/** The route that keeps a recording's bundle in a chat. */
export const CHAT_RECORDINGS_PATH = '/api/v1/chat-recordings'

/** What a refused or broken recording upload says when the server gave no reason. */
export const RECORDING_UPLOAD_FAILED = 'The recording could not be kept in the chat.'

/** What a browser is asked for when the person records the screen: this tab first, video only. */
export const RECORDER_DISPLAY_MEDIA_OPTIONS = {
  video: { frameRate: 30 },
  audio: false,
  preferCurrentTab: true,
  selfBrowserSurface: 'include',
  surfaceSwitching: 'exclude',
} as const

/** Why the screen cannot be recorded where the browser offers no screen capture. */
export const RECORDER_SCREEN_UNAVAILABLE = 'This browser cannot record the screen.'

/** The address scheme of a page loaded from the disk, as the packaged desktop loads Overseer. */
export const RECORDER_LOCAL_PROTOCOL = 'file:'

/** What a page loaded from the disk names its own files from: the app's root. */
export const RECORDER_LOCAL_ROOT = '/'
