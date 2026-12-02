import type { ChatContext } from '../api/generated'

/** WS topic announcing that a sign-in session opened, shows something else, or ended. */
export const SIGN_IN_SESSIONS_EVENT = 'signInSessions:changed'

/** What a `remoteBrowser:watch` names in place of a project to watch a sign-in session's page. */
export const SIGN_IN_STREAM_SCOPE = '@sign-in'

/** The chat the remote browser's store is given for a sign-in page: none of the routes behind it reads one. */
export const SIGN_IN_BROWSER_CONTEXT: ChatContext = {
  type: 'PROJECT',
  projectId: SIGN_IN_STREAM_SCOPE,
}

/** What a sign-in's page address must start with to be opened in the device's browser. */
export const SIGN_IN_PAGE_LINK = /^https?:\/\//i

/** Where the app's own address is registered for providers to send the browser back to: the backend's callback paths, and the one kept from before them. */
export const SIGN_IN_RETURN_PATHS: readonly string[] = [
  '/auth/:provider/callback',
  '/api/v1/github/oauth/callback',
  '/api/v1/mcp-servers/oauth/callback',
  '/api/v1/provider-connections/oauth/callback',
  '/api/v1/provider-connections/oauth/:provider/callback',
]

/** What the app's own return page says, by how the sign-in went. */
export const SIGN_IN_RETURN_TEXT = {
  sending: 'Finishing the sign-in…',
  'signed-in': 'Signed in, back to Overseer',
  declined: 'Sign-in cancelled',
  failed: 'Sign-in did not finish',
  unmatched: 'No sign-in is waiting for this',
  unsent: 'Couldn’t reach Overseer',
  closeTab: 'You can close this tab.',
} as const

export const SIGN_IN_SESSION_TEXT = {
  close: 'Close',
  closesItself: 'This closes by itself once you’re signed in.',
  opening: 'Opening the sign-in page…',
  finishing: 'Finishing…',
  starting: 'Starting the sign-in…',
  copyCode: 'Copy',
  copied: 'Copied',
  codeLabel: 'Code',
  send: 'Send',
  type: 'Type',
  typeHide: 'Hide what I type',
  keys: 'Keys',
  enter: 'Enter',
  tab: 'Tab',
  backspace: 'Delete',
  timedOut: 'The sign-in was open too long and closed. Start it again when you’re ready.',
  failed: 'The sign-in stopped before it finished.',
  inBrowser: 'Finish signing in in your browser',
  openPage: 'Open sign-in page',
  notBack: 'Not back in Overseer?',
  paste: 'Paste',
  alternativeFailed: 'Couldn’t switch to that.',
  answerFailed: 'That wasn’t taken.',
  closeFailed: 'The sign-in didn’t close.',
  onlyThisPage: 'A sign-in shows only its own page.',
} as const
