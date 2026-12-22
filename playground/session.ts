import type { TokenStorage } from 'thefactory-ui/headless'

/** Shown on the start screen until the account read answers. */
export const PLAYGROUND_SIGNING_IN = 'Signing in…'

/** Shown when the account read names nobody. */
export const PLAYGROUND_SIGNED_IN = 'Signed in'

/** Shown when the account read fails. */
export const PLAYGROUND_SIGN_IN_FAILED = 'Could not sign in'

/** The start screen's settled line for the account the backend names. */
export function playgroundSignedInLabel(name: string): string {
  return `Signed in as ${name}`
}

export interface PlaygroundSession {
  baseUrl: string
  token: string
}

/**
 * The session the playground opens on, from the backend address and token it was
 * built or served with. Either one missing means the ordinary showcase: no
 * backend, and no login.
 */
export function playgroundSession(env: {
  url?: string | undefined
  token?: string | undefined
}): PlaygroundSession | null {
  const baseUrl = env.url?.trim().replace(/\/+$/, '') ?? ''
  const token = env.token?.trim() ?? ''
  if (!baseUrl || !token) return null
  return { baseUrl, token }
}

/** Keeps the token the build was given. Nothing writes another one, and there is no login to show. */
export function playgroundTokenStorage(token: string): TokenStorage {
  return {
    read: () => token,
    write: () => {
      // The served build stays on the token it was given.
    },
  }
}
