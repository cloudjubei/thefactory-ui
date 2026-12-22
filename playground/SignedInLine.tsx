import { useEffect, useState } from 'react'
import { currentUserFromCredentials, extractErrorMessage, useApi } from 'thefactory-ui/headless'
import { listGitCredentials } from '../src/headless/api'
import {
  PLAYGROUND_SIGN_IN_FAILED,
  PLAYGROUND_SIGNED_IN,
  PLAYGROUND_SIGNING_IN,
  playgroundSignedInLabel,
} from './session'

/**
 * Who the start screen is signed in as. Waits until the backend says it is
 * ready, then reads the git credentials once. A later answer replaces an
 * earlier one; a failed read says so and does not invent a person.
 */
export function SignedInLine() {
  const { backendReady } = useApi()
  const [label, setLabel] = useState(PLAYGROUND_SIGNING_IN)

  useEffect(() => {
    if (!backendReady) return
    let current = true
    listGitCredentials({ throwOnError: true })
      .then((response) => {
        if (!current) return
        const user = currentUserFromCredentials(response.data ?? [])
        setLabel(user ? playgroundSignedInLabel(user.name) : PLAYGROUND_SIGNED_IN)
      })
      .catch((err: unknown) => {
        if (current) setLabel(extractErrorMessage(err, PLAYGROUND_SIGN_IN_FAILED))
      })
    return () => {
      current = false
    }
  }, [backendReady])

  return (
    <p className="text-sm text-(--text-secondary)" role="status">
      {label}
    </p>
  )
}
