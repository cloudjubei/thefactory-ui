import { errorStatus } from './errorMessage'
import {
  answerSignInSession,
  closeSignInSession,
  listSignInSessions,
  resizeSignInSession,
  sendSignInSessionInput,
} from './generated'
import { client } from './generated/client.gen'
import type { SignInReturnOutcome, SignInSessionsApi } from '../utils/signInSessionTypes'

const JSON_HEADERS = { 'Content-Type': 'application/json' }

const sessionUrl = (sessionId: string, route: string) =>
  `/api/v1/sign-in-sessions/${encodeURIComponent(sessionId)}/${route}`

/** The person's sign-in sessions, through the backend's `sign-in-sessions` routes. `alternative` and `returnLink` are written by hand until the SDK is generated from them. */
export const SIGN_IN_SESSION_ROUTES: SignInSessionsApi = {
  list: async () => (await listSignInSessions({ throwOnError: true })).data.sessions,
  close: async (sessionId) => {
    await closeSignInSession({ path: { sessionId }, throwOnError: true })
  },
  input: async (sessionId, input) =>
    (await sendSignInSessionInput({ path: { sessionId }, body: input, throwOnError: true })).data,
  resize: async (sessionId, viewport) =>
    (await resizeSignInSession({ path: { sessionId }, body: viewport, throwOnError: true })).data,
  answer: async (sessionId, text) => {
    await answerSignInSession({ path: { sessionId }, body: { text }, throwOnError: true })
  },
  alternative: async (sessionId) => {
    await client.post({ url: sessionUrl(sessionId, 'alternative'), throwOnError: true })
  },
  returnLink: async (sessionId, url) => {
    await client.put({
      url: sessionUrl(sessionId, 'return-link'),
      body: { url },
      headers: JSON_HEADERS,
      throwOnError: true,
    })
  },
}

/**
 * Hand the backend the address a provider sent the browser back to, on the
 * app's own address, for the open sign-in it belongs to. Written by hand
 * until the SDK is generated from the route.
 */
export async function sendSignInReturn(address: string): Promise<SignInReturnOutcome> {
  try {
    const { data } = await client.post({
      url: '/api/v1/sign-in-returns',
      body: { address },
      headers: JSON_HEADERS,
      throwOnError: true,
    })
    return (data as { outcome: Exclude<SignInReturnOutcome, 'unmatched'> }).outcome
  } catch (err) {
    if (errorStatus(err) === 404) return 'unmatched'
    throw err
  }
}
