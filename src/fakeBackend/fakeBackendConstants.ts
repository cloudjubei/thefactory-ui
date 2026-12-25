/** Loopback only: the fake is never reachable from outside this machine. */
export const FAKE_BACKEND_HOST = '127.0.0.1'

export const FAKE_BACKEND_DEFAULT_PORT_ENV = 'PORT'

export const FAKE_BACKEND_DEFAULT_TOKEN_ENV = 'FAKE_BACKEND_TOKEN'

/** Every token the fake takes starts with this, which is what keeps a real one out of it. */
export const FAKE_BACKEND_TOKEN_PREFIX = 'fake-'

/** The variable naming the goal loop scene a fake starts in; without it the loop waits for a sign-off. */
export const FAKE_GOAL_LOOP_SCENE_ENV = 'FAKE_GOAL_LOOP_SCENE'

export const FAKE_BACKEND_WS_PATH = '/ws'

/** What the real backend answers as its version, spelt so a screenshot cannot pass for it. */
/** The GUID RFC 6455 fixes for the handshake's `Sec-WebSocket-Accept`. */
export const FAKE_BACKEND_WS_GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11'

export const FAKE_BACKEND_WS_TEXT_FRAME = 0x81

export const FAKE_BACKEND_WS_CLOSE_OPCODE = 0x08

export const FAKE_BACKEND_ALLOWED_METHODS = 'GET, POST, PUT, PATCH, DELETE, OPTIONS'

export const FAKE_BACKEND_ALLOWED_HEADERS = 'authorization, content-type'

export const FAKE_BACKEND_VERSION = '0.0.0-fake'

export const FAKE_BACKEND_UNKNOWN_ROUTE_CODE = 'FAKE_BACKEND_UNKNOWN_ROUTE'

export const FAKE_BACKEND_NO_RECORD_CODE = 'FAKE_BACKEND_NO_RECORD'

export const FAKE_BACKEND_BAD_BODY_CODE = 'FAKE_BACKEND_BAD_BODY'

/** The media type a file is uploaded as: its route is handed the bytes, never JSON. */
export const FAKE_BACKEND_RAW_BODY_MEDIA_TYPE = 'application/octet-stream'

/** Why the real backend refuses a chat's file or recording, word for word where it has words. */
export const FAKE_CHAT_ATTACHMENT_REFUSED = {
  badContext: '`context` must be a chat context, as JSON.',
  notProjectChat: (projectId: string) => `The chat is not one of project ${projectId}'s chats.`,
  noFile: 'The upload carries no file.',
  noName: 'The upload names no file.',
  notAChatVideo: 'This chat has no such video.',
  clip: (clip: string) => `${clip} is not a video attached in this chat.`,
  kept: (clip: string) =>
    `${clip} has a recording already: a clip keeps the one recording first sent with it.`,
} as const

/** Where the fake says a chat's file is served: nothing serves it, so a viewer shows no picture. */
export const FAKE_CHAT_MEDIA_URL = (path: string): string =>
  `/fake-media/${encodeURIComponent(path)}`

/** How long a fake media address is said to work. */
export const FAKE_CHAT_MEDIA_URL_TTL_MS = 60 * 60 * 1000

/** The `code` a refused recording answers with, as the real backend's. */
export const FAKE_CHAT_RECORDING_REFUSED_CODE = 'RECORDING_REFUSED'

/** The folder each chat's files are kept in, below the attachment store, before its number. */
export const FAKE_CHAT_ATTACHMENT_DIR_PREFIX = 'fake-chat-'

/** Where a chat's files are kept below a project, as the real store keeps them. */
export const FAKE_CHAT_ATTACHMENTS_DIR = '.factory/attachments'

/** What a recording's bundle path ends in, beside its clip. */
export const FAKE_RECORDING_BUNDLE_SUFFIX = '.recording'

/** The streams a recording may hold, in the recorder's order. */
export const FAKE_RECORDING_STREAM_NAMES: readonly string[] = [
  'video',
  'console',
  'network',
  'errors',
  'dom',
  'diagnostics',
]

/** How a recording with no clip names its bundle, before its number. */
export const FAKE_CHAT_RECORDING_NAME_PREFIX = 'recording-'

export const FAKE_BACKEND_BAD_REQUEST_CODE = 'FAKE_BACKEND_BAD_REQUEST'

export const FAKE_BACKEND_FAILED_CODE = 'FAKE_BACKEND_FAILED'

export const FAKE_BACKEND_UNAUTHORIZED_CODE = 'FAKE_BACKEND_UNAUTHORIZED'

/** The schemes a sign-in's return link may have: the app's own, desktop and phone. */
export const FAKE_SIGN_IN_RETURN_LINK_PROTOCOLS: readonly string[] = [
  'overseer:',
  'thefactory-overseer:',
]

/** Why the real backend refuses a sign-in request, word for word. */
export const FAKE_SIGN_IN_REFUSED = {
  notReturnLink: 'A return link must be the app’s own: overseer:// or thefactory-overseer://.',
  noSignInForAddress: 'No open sign-in has this address’s state.',
  takesNoAnswer: 'This sign-in asks for nothing.',
  noAlternative: 'This sign-in offers no other way to finish.',
} as const

/**
 * The routes the fake answers that the generated client does not know yet: the
 * UI calls them through hand-written requests until the SDK is generated from
 * the backend that serves them.
 */
export const FAKE_BACKEND_HAND_WRITTEN_ROUTES: readonly string[] = [
  'GET /api/v1/projects/{id}/deployment-recipe',
  'PUT /api/v1/projects/{id}/deployment-recipe',
  'GET /api/v1/projects/{id}/deployments',
  'POST /api/v1/projects/{id}/deployments',
  'POST /api/v1/projects/{id}/deployments/sign-in-check',
  'GET /api/v1/groups/{id}/deployments',
  'POST /api/v1/groups/{id}/deployments',
  'POST /api/v1/groups/{id}/deployments/sign-in-check',
  'GET /api/v1/deployment-group-runs/{id}',
  'GET /api/v1/projects/{projectId}/goal-loop',
  'POST /api/v1/goal-loops',
  'POST /api/v1/goal-loops/{id}/stop',
  'POST /api/v1/goal-loops/{id}/revive',
  'POST /api/v1/goal-loops/{id}/go-on',
  'POST /api/v1/goal-loops/{id}/look',
  'POST /api/v1/goal-loops/{id}/budget',
  'POST /api/v1/goal-loops/{id}/sign-off',
  'GET /api/v1/fake/goal-loop-scene',
  'POST /api/v1/fake/goal-loop-scene',
]

/** Every step kind, all run by the fake backend, so a showcase editor offers each a process can hold. */
export const FAKE_PROCESS_STEP_KINDS = [
  'agent',
  'check',
  'capture',
  'judge',
  'report',
  'gate',
  'process',
  'cleanup',
  'script',
  'action',
] as const

/** The fake accepts an admin key that starts so, for any provider, and refuses every other, as the real backend refuses a key its provider rejects. */
export const FAKE_PROVIDER_BILLING_ACCEPTED_PREFIX = 'fake-admin-'

export const FAKE_PROVIDER_BILLING_REFUSED = {
  notAnAdminKey: (provider: string) =>
    `${provider} refused this key: it may be revoked or not an admin key. Nothing was saved.`,
  noKey: (id: string) => `No provider billing key '${id}'.`,
  alreadySaved: 'This key is already saved',
} as const

/** What the fake broadcasts after a key is added, pulled or removed, as the backend does. */
export const FAKE_USAGE_UPDATED_EVENT = 'usage:summaries-updated'
