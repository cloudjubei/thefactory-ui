import type { SignInSessionState } from 'thefactory-tools/types'
import type { ProviderOAuthState } from 'thefactory-ui/headless'

/** npm's login page as the showcase names it: a made-up address, never opened. */
const NPM_LOGIN_PAGE = 'https://www.npmjs.com/login?next=/login/cli/showcase'

const NPM_SESSION: SignInSessionState = {
  id: 'sign-in-npm',
  kind: 'npm',
  subject: 'https://registry.npmjs.org',
  title: 'Sign in to npm',
  status: 'open',
  surface: {
    kind: 'prompt',
    message: 'Sign in on npm’s page in your browser, then come back here.',
    url: NPM_LOGIN_PAGE,
  },
  startedAt: '2026-12-11T12:00:00.000Z',
  expiresAt: '2026-12-11T12:15:00.000Z',
}

/** The npm sign-in's fixed states, as the web scene and the phone's view show them. */
export type NpmSignInStanding = 'idle' | 'waiting' | 'signed-in' | 'failed'

/** The npm sign-in's fixed states: before it, waiting on the browser, signed in, and failed. */
export const NPM_SIGN_IN_STANDINGS: Record<NpmSignInStanding, ProviderOAuthState> = {
  idle: { step: 'ready', error: null },
  waiting: { step: 'open', signInId: 'npm-sign-in', session: NPM_SESSION, error: null },
  'signed-in': { step: 'done', error: null },
  failed: { step: 'ready', error: 'The npm sign-in was open too long. Sign in again.' },
}
