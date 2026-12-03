import type { SignInSessionState } from 'thefactory-tools/types'
import type { RedactedProviderConnectionEntry } from '../../headless/api/generated/types.gen'
import { FAKE_AT, FAKE_STAMP } from './stamps'

/** The account and user the fake's AWS sign-in is. */
export const FAKE_AWS_ACCOUNT = '123456789012'
export const FAKE_AWS_LOGIN_SESSION = `arn:aws:iam::${FAKE_AWS_ACCOUNT}:user/kamil`

/** When the fake's live AWS session ends: far off, so it shows signed in on any day. */
export const FAKE_AWS_SIGN_IN_ENDS = '2099-12-01T21:41:00.000Z'

/** When the fake's ended AWS session ended: long before any day it is drawn on. */
export const FAKE_AWS_SIGN_IN_ENDED = '2026-10-25T22:00:00.000Z'

/** The AWS connection a sign-in makes, signed in until `signInEndsAt`. No secret is in it. */
export function fakeAwsConnection(signInEndsAt: string): RedactedProviderConnectionEntry {
  return {
    id: 'conn-aws',
    name: 'AWS',
    provider: 'aws',
    tokenSource: 'oauth',
    expiresAt: signInEndsAt,
    signInEndsAt,
    config: {
      region: 'us-east-1',
      clientId: 'arn:aws:signin:::devtools/same-device',
      loginSession: FAKE_AWS_LOGIN_SESSION,
      accountId: FAKE_AWS_ACCOUNT,
    },
    hasToken: true,
    hasRefreshToken: true,
    ...FAKE_STAMP,
  }
}

/** Signed in to AWS, the session going on. */
export const FAKE_AWS_CONNECTION = fakeAwsConnection(FAKE_AWS_SIGN_IN_ENDS)

/** Signed in to AWS once, the session over: it has to be signed in again. */
export const FAKE_AWS_ENDED_CONNECTION = fakeAwsConnection(FAKE_AWS_SIGN_IN_ENDED)

const AWS_SIGN_IN_URL = 'https://us-east-1.signin.aws.amazon.com/v1/authorize?fake=1'
const AWS_CODE_URL = 'https://us-east-1.signin.aws.amazon.com/v1/authorize?fake=1&cross-device=1'

/** The AWS sign-in's prompt: its page, carrying the sign-in's `state`, opens in the device's own browser, or a code from any browser. */
export function fakeAwsSignIn(id: string, state: string, withCode = false): SignInSessionState {
  return {
    id,
    kind: 'provider-connection',
    subject: 'aws',
    title: 'Sign in to AWS',
    status: 'open',
    surface: withCode
      ? {
          kind: 'prompt',
          message: 'Sign in to AWS in any browser, then paste the code AWS shows.',
          url: AWS_CODE_URL,
          input: { label: 'Code from AWS' },
        }
      : {
          kind: 'prompt',
          message: 'Finish signing in in your browser.',
          url: `${AWS_SIGN_IN_URL}&state=${encodeURIComponent(state)}`,
          alternative: 'Use a code instead',
        },
    startedAt: FAKE_AT,
    expiresAt: '2026-10-25T10:15:00.000Z',
  }
}
