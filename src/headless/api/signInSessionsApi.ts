import { errorStatus } from './errorMessage'
import {
  answerSignInSession,
  closeSignInSession,
  handOverSignInReturn,
  listSignInSessions,
  resizeSignInSession,
  sendSignInSessionInput,
  setSignInSessionReturnLink,
  switchSignInSessionAlternative,
} from './generated'
import type { SignInReturnOutcome, SignInSessionsApi } from '../utils/signInSessionTypes'

/** The person's sign-in sessions, through the backend's `sign-in-sessions` routes. */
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
    await switchSignInSessionAlternative({ path: { sessionId }, throwOnError: true })
  },
  returnLink: async (sessionId, url) => {
    await setSignInSessionReturnLink({ path: { sessionId }, body: { url }, throwOnError: true })
  },
}

/**
 * Hand the backend the address a provider sent the browser back to, on the
 * app's own address, for the open sign-in it belongs to.
 */
export async function sendSignInReturn(address: string): Promise<SignInReturnOutcome> {
  try {
    const { data } = await handOverSignInReturn({ body: { address }, throwOnError: true })
    return data.outcome
  } catch (err) {
    if (errorStatus(err) === 404) return 'unmatched'
    throw err
  }
}
