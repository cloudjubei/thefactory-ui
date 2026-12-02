import type { ProviderSignInSpec } from './providerSignInTypes'

export const AWS_PROVIDER = 'aws'

/** The providers signed in to as the person, in the order the connections list shows them. */
export const PROVIDER_SIGN_INS: Readonly<Record<string, ProviderSignInSpec>> = {
  [AWS_PROVIDER]: { name: 'AWS', action: 'Sign in to AWS' },
}

/** How often a signed-in row looks again whether its session ended. */
export const PROVIDER_SIGN_IN_TICK_MS = 30_000

export const PROVIDER_SIGN_IN_COPY = {
  notSignedIn: 'Not signed in',
  sessionEnds: (clock: string) => `Session ends ${clock}`,
  sessionEnded: 'Session ended',
  signOut: 'Sign out',
  signOutTitle: (name: string) => `Sign out of ${name}`,
  signOutDescription: (name: string) =>
    `This removes the ${name} sign-in. Anything that uses it asks you to sign in again.`,
  signOutFailed: 'Could not sign out. Try again.',
} as const
