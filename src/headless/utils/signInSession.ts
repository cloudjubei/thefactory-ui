import type {
  SignInPromptChoice,
  SignInPromptInput,
  SignInSessionState,
  SignInSurface,
} from 'thefactory-tools/types'
import type {
  RemoteBrowserActionResult,
  RemoteBrowserApi,
  RemoteBrowserInput,
  RemoteBrowserSession,
} from './remoteBrowserTypes'
import {
  SIGN_IN_PAGE_LINK,
  SIGN_IN_SESSION_TEXT,
  SIGN_IN_STREAM_SCOPE,
} from './signInSessionConstants'
import type {
  SignInFallbackView,
  SignInPage,
  SignInReturnOutcome,
  SignInReturnState,
  SignInSessionInputView,
  SignInSessionView,
  SignInSessionsApi,
  SignInSessionsSnapshot,
} from './signInSessionTypes'

const STATUSES: readonly SignInSessionState['status'][] = [
  'open',
  'finished',
  'closed',
  'timed-out',
  'failed',
]

type PromptSurface = Extract<SignInSurface, { kind: 'prompt' }>

const text = (value: unknown): value is string => typeof value === 'string'

function choicesOf(told: unknown): SignInPromptChoice[] | undefined {
  if (!Array.isArray(told)) return undefined
  const choices = told.flatMap((one: unknown) => {
    const { label, answer } = (one ?? {}) as Record<string, unknown>
    return text(label) && text(answer) ? [{ label, answer }] : []
  })
  return choices.length > 0 ? choices : undefined
}

function inputOf(told: unknown): SignInPromptInput | undefined {
  const { label, choices, secret, fallback } = (told ?? {}) as Record<string, unknown>
  if (!text(label)) return undefined
  const offered = choicesOf(choices)
  return {
    label,
    ...(offered ? { choices: offered } : {}),
    ...(typeof secret === 'boolean' ? { secret } : {}),
    ...(typeof fallback === 'boolean' ? { fallback } : {}),
  }
}

function surfaceOf(told: unknown): SignInSurface | undefined {
  if (!told || typeof told !== 'object') return undefined
  const { kind, problem, message, url, code, input, alternative } = told as Record<string, unknown>
  if (kind === 'browser') return { kind }
  if (kind !== 'prompt') return undefined
  const asked = inputOf(input)
  return {
    kind,
    ...(text(problem) ? { problem } : {}),
    ...(text(message) ? { message } : {}),
    ...(text(url) ? { url } : {}),
    ...(text(code) ? { code } : {}),
    ...(asked ? { input: asked } : {}),
    ...(text(alternative) && alternative !== '' ? { alternative } : {}),
  }
}

/** The session a `signInSessions:changed` event tells, or `undefined` when it tells none. Pure. */
export function signInSessionChangeOf(data: unknown): SignInSessionState | undefined {
  const told = (data as { session?: unknown } | null | undefined)?.session
  if (!told || typeof told !== 'object') return undefined
  const { id, kind, subject, title, status, startedAt, expiresAt, error } = told as Record<
    string,
    unknown
  >
  const surface = surfaceOf((told as { surface?: unknown }).surface)
  if (!text(id) || id === '' || !text(kind) || !text(subject) || !text(title) || !surface) {
    return undefined
  }
  if (!STATUSES.some((known) => known === status)) return undefined
  return {
    id,
    kind,
    subject,
    title,
    status: status as SignInSessionState['status'],
    surface,
    startedAt: text(startedAt) ? startedAt : '',
    expiresAt: text(expiresAt) ? expiresAt : '',
    ...(text(error) ? { error } : {}),
  }
}

/** A sign-in session's page as the remote browser lists a browser of the person's. Pure. */
export function signInBrowserSessionOf(session: SignInSessionState): RemoteBrowserSession {
  return {
    sessionId: session.id,
    scope: SIGN_IN_STREAM_SCOPE,
    url: '',
    title: session.title,
    holder: { kind: 'person' },
    createdAt: Date.parse(session.startedAt) || 0,
  }
}

type Waiting = {
  input: RemoteBrowserInput
  heard: { resolve: (result: RemoteBrowserActionResult) => void; reject: (err: unknown) => void }[]
}

/**
 * `send`, one input at a time in the order given: what is typed reaches the
 * page as it was typed, however the requests would have raced. Letters typed
 * while one is on its way go together as one text. Pure.
 */
function inOrder(
  send: (input: RemoteBrowserInput) => Promise<RemoteBrowserActionResult>,
): (input: RemoteBrowserInput) => Promise<RemoteBrowserActionResult> {
  const waiting: Waiting[] = []
  let sending = false
  const drain = async () => {
    if (sending) return
    sending = true
    for (let next = waiting.shift(); next; next = waiting.shift()) {
      const { heard } = next
      await send(next.input).then(
        (result) => heard.forEach((one) => one.resolve(result)),
        (err: unknown) => heard.forEach((one) => one.reject(err)),
      )
    }
    sending = false
  }
  return (input) =>
    new Promise((resolve, reject) => {
      const last = waiting.at(-1)
      if (last && last.input.kind === 'text' && input.kind === 'text') {
        last.input = { kind: 'text', text: last.input.text + input.text }
        last.heard.push({ resolve, reject })
      } else {
        waiting.push({ input, heard: [{ resolve, reject }] })
      }
      void drain()
    })
}

/**
 * The routes the remote browser's store drives a sign-in session's page
 * through: the one page, its input — sent in the order made — and size, and
 * its closing. It opens no other page and takes no picks or marks. Pure.
 */
export function signInBrowserApi(
  session: SignInSessionState,
  api: SignInSessionsApi,
): RemoteBrowserApi {
  const refuse = async (): Promise<never> => {
    throw new Error(SIGN_IN_SESSION_TEXT.onlyThisPage)
  }
  const input = inOrder((made) => api.input(session.id, made))
  return {
    list: async () => [signInBrowserSessionOf(session)],
    open: refuse,
    close: (_scope, _context, sessionId) => api.close(sessionId),
    input: (_scope, _context, _sessionId, made) => input(made),
    resize: (_scope, _context, sessionId, viewport) => api.resize(sessionId, viewport),
    pick: refuse,
    mark: refuse,
    allowHost: refuse,
    startRecording: refuse,
    stopRecording: refuse,
  }
}

/** Why a sign-in that did not finish ended, for whoever started it to show; nothing for one finished or closed by hand. Pure. */
export function signInEndedNotice(session: SignInSessionState): string | undefined {
  if (session.status === 'timed-out') return SIGN_IN_SESSION_TEXT.timedOut
  if (session.status === 'failed') return session.error ?? SIGN_IN_SESSION_TEXT.failed
  return undefined
}

/** The page a session's prompt opens in the device's own browser, with its code; `undefined` for a session that opens none. Pure. */
export function signInPageOf(session: SignInSessionState): SignInPage | undefined {
  const { surface } = session
  if (surface.kind !== 'prompt' || !surface.url || !SIGN_IN_PAGE_LINK.test(surface.url)) {
    return undefined
  }
  return { url: surface.url, ...(surface.code ? { code: surface.code } : {}) }
}

/**
 * What a page readied by a click does once its session shows: `open` its
 * page, `wait` while the prompt has said nothing yet, or `drop` for a session
 * that opens no page. Pure.
 */
export function signInTabFate(session: SignInSessionState): 'open' | 'wait' | 'drop' {
  if (signInPageOf(session)) return 'open'
  const { surface } = session
  if (surface.kind !== 'prompt') return 'drop'
  return !surface.message && !surface.url && !surface.input && !surface.code ? 'wait' : 'drop'
}

/** A pasted text as the web address it holds, trimmed; `undefined` for anything else. Pure. */
export function pastedAddressOf(pasted: string): string | undefined {
  const address = pasted.trim()
  if (!SIGN_IN_PAGE_LINK.test(address) || /\s/.test(address)) return undefined
  try {
    new URL(address)
    return address
  } catch {
    return undefined
  }
}

function fallbackOf(surface: PromptSurface, page: boolean): SignInFallbackView | undefined {
  if (surface.alternative) return { kind: 'alternative', label: surface.alternative }
  return page && surface.input?.fallback
    ? { kind: 'paste', input: inputViewOf(surface.input) }
    : undefined
}

function inputViewOf({ label, choices, secret }: SignInPromptInput): SignInSessionInputView {
  return { label, ...(choices ? { choices } : {}), ...(secret ? { secret } : {}) }
}

const sentence = (line: string) =>
  line
    .trim()
    .replace(/[.!…]+$/, '')
    .toLowerCase()

/** The shown sign-in as its view draws it; `undefined` while none is shown. Pure. */
export function signInSessionView(snapshot: SignInSessionsSnapshot): SignInSessionView | undefined {
  const { shown } = snapshot
  if (!shown) return undefined
  const base = { id: shown.id, title: shown.title, hint: SIGN_IN_SESSION_TEXT.closesItself }
  const surface: SignInSurface = shown.surface
  if (surface.kind === 'browser') return { ...base, surface: 'browser' }
  const nothingYet = !surface.message && !surface.url && !surface.input && !surface.code
  const page = signInPageOf(shown)
  const fallback = fallbackOf(surface, !!page)
  const repeatsHeading =
    !!page &&
    !!surface.message &&
    sentence(surface.message) === sentence(SIGN_IN_SESSION_TEXT.inBrowser)
  return {
    ...base,
    surface: 'prompt',
    ...(surface.problem ? { problem: surface.problem } : {}),
    ...(surface.message && !repeatsHeading
      ? { message: surface.message }
      : nothingYet
        ? { message: SIGN_IN_SESSION_TEXT.starting }
        : {}),
    ...(page ? { url: page.url } : {}),
    ...(surface.code ? { code: surface.code } : {}),
    ...(surface.input && !(page && surface.input.fallback)
      ? { input: inputViewOf(surface.input) }
      : {}),
    ...(fallback ? { fallback } : {}),
    answering: snapshot.answering,
    switching: snapshot.switching,
    ...(snapshot.error ? { error: snapshot.error } : {}),
  }
}

/** How handing the backend the address a provider sent the browser back to went: `unsent` when the backend was not reached. */
export async function signInReturnOf(
  send: (address: string) => Promise<SignInReturnOutcome>,
  address: string,
): Promise<SignInReturnState> {
  try {
    return await send(address)
  } catch {
    return 'unsent'
  }
}

/** Whether the return page's tab may close itself: the app already shows how the sign-in went. Pure. */
export function signInReturnCloses(state: SignInReturnState): boolean {
  return state === 'signed-in' || state === 'declined' || state === 'failed'
}
