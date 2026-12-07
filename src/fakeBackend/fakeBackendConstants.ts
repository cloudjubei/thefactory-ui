/** Loopback only: the fake is never reachable from outside this machine. */
export const FAKE_BACKEND_HOST = '127.0.0.1'

export const FAKE_BACKEND_DEFAULT_PORT_ENV = 'PORT'

export const FAKE_BACKEND_DEFAULT_TOKEN_ENV = 'FAKE_BACKEND_TOKEN'

/** Every token the fake takes starts with this, which is what keeps a real one out of it. */
export const FAKE_BACKEND_TOKEN_PREFIX = 'fake-'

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
