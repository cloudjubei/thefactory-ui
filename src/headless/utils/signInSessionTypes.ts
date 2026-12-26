import type { SignInPromptChoice, SignInSessionState } from 'thefactory-tools/types'
import type { HandOverSignInReturnResponse } from '../api/generated'
import type {
  RemoteBrowserActionResult,
  RemoteBrowserInput,
  RemoteBrowserSize,
} from './remoteBrowserTypes'

/** The routes every sign-in session is driven through, whatever it signs in to. */
export interface SignInSessionsApi {
  /** The person's open sessions. */
  list: () => Promise<SignInSessionState[]>
  close: (sessionId: string) => Promise<void>
  input: (sessionId: string, input: RemoteBrowserInput) => Promise<RemoteBrowserActionResult>
  resize: (sessionId: string, viewport: RemoteBrowserSize) => Promise<RemoteBrowserActionResult>
  /** Give a session the value its prompt asks for, or the address the person's browser ended on. */
  answer: (sessionId: string, text: string) => Promise<void>
  /** Switch a session to the provider's other way to finish: a new prompt follows on the socket. */
  alternative: (sessionId: string) => Promise<void>
  /** The link the backend's return page sends the person back into the app by. */
  returnLink: (sessionId: string, url: string) => Promise<void>
}

/** How a sign-in that came back to the app's own address went; `unmatched` when no open sign-in was waiting for it. */
export type SignInReturnOutcome = HandOverSignInReturnResponse['outcome'] | 'unmatched'

/** Where the app's own return page stands: handing the address over, how it went, or the backend not reached. */
export type SignInReturnState = 'sending' | SignInReturnOutcome | 'unsent'

/** A sign-in's page to open in the device's own browser, with the code to type there, if any. */
export interface SignInPage {
  url: string
  code?: string
}

/** A browser page readied by the click that starts a sign-in, before its address is known. */
export interface SignInPageTab {
  /** Send it to the page, its code copied first. */
  open: (page: SignInPage) => void
  /** Close it unused. */
  drop: () => void
}

/** How a host opens a sign-in's page in the device's own browser, where saved passwords and passkeys work. */
export interface SignInPageOpener {
  /** Open the page, its code copied first. */
  open: (page: SignInPage) => void
  /** Ready a page from the click itself, for a browser that opens one only on a click. */
  reserve?: () => SignInPageTab | undefined
  /** The link the browser comes back into the app by; none where the page's tab closes itself. */
  returnLink?: string
}

/** The sign-in the app shows now, as views draw it. */
export interface SignInSessionsSnapshot {
  /** The session shown; `undefined` while none is. */
  shown: SignInSessionState | undefined
  /** An answer to its prompt is on its way. */
  answering: boolean
  /** A switch to the provider's other way is on its way. */
  switching: boolean
  /** Why the last answer was not taken, or the session did not close. */
  error: string | undefined
}

/** A value a prompt asks the person for. */
export interface SignInSessionInputView {
  /** What the field is called, or the question the choices answer. */
  label: string
  /** The answers to pick one of, in place of typing: one press sends it. */
  choices?: readonly SignInPromptChoice[]
  secret?: boolean
}

/** The way to finish when the browser does not bring the person back: the provider's own other way, or the value the prompt asks for, such as the address the browser ended on. */
export type SignInFallbackView =
  | { kind: 'alternative'; label: string }
  | { kind: 'paste'; input: SignInSessionInputView }

/** The shown sign-in as its view draws it: a recording site's live page, or a prompt. */
export interface SignInSessionView {
  id: string
  title: string
  /** What happens once the person is signed in. */
  hint: string
  surface: 'browser' | 'prompt'
  /** Why the provider did not take the last answer. */
  problem?: string
  /** A prompt's line. */
  message?: string
  /** The provider's page, open in the device's own browser; the view opens it again. */
  url?: string
  /** A code the person types on that page. */
  code?: string
  /** The value a prompt with no page asks for. */
  input?: SignInSessionInputView
  /** What to do when the browser does not come back by itself. */
  fallback?: SignInFallbackView
  /** A prompt's answer is on its way. */
  answering?: boolean
  /** A switch to the other way is on its way. */
  switching?: boolean
  error?: string
}
