import { useEffect, useState } from 'react'
import { sendSignInReturn } from '../api/signInSessionsApi'
import { signInReturnOf } from '../utils/signInSession'
import type { SignInReturnOutcome, SignInReturnState } from '../utils/signInSessionTypes'

const sent = new Map<string, Promise<SignInReturnState>>()

/**
 * The app's own return page: hands the backend the address a provider sent
 * the browser back to, once however often it mounts, and answers how the
 * sign-in went.
 */
export function useSignInReturn(
  address: string,
  send: (address: string) => Promise<SignInReturnOutcome> = sendSignInReturn,
): SignInReturnState {
  const [state, setState] = useState<SignInReturnState>('sending')
  useEffect(() => {
    let live = true
    let answer = sent.get(address)
    if (!answer) {
      answer = signInReturnOf(send, address)
      sent.set(address, answer)
    }
    void answer.then((done) => {
      if (live) setState(done)
    })
    return () => {
      live = false
    }
  }, [address, send])
  return state
}
