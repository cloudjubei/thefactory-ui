import { useCallback, useMemo, useState } from 'react'
import { extractErrorMessage } from '../api/errorMessage'
import { useOptionalProviderConnections } from '../contexts/ProviderConnectionsContext'
import {
  hasSignInEnded,
  providerSignInConnectionOf,
  providerSignInSpec,
  providerSignInStartBody,
  providerSignInView,
} from '../utils/providerSignIn'
import { PROVIDER_SIGN_IN_COPY, PROVIDER_SIGN_IN_TICK_MS } from '../utils/providerSignInConstants'
import type { ProviderSignInSpec, ProviderSignInView } from '../utils/providerSignInTypes'
import { useDurationTimer } from './useDurationTimer'
import { useProviderOAuthFlow } from './useProviderOAuthFlow'

export type UseProviderSignIn = {
  spec: ProviderSignInSpec | undefined
  /** The provider can be signed in to here: the backend has it, and the app holds connections. */
  available: boolean
  view: ProviderSignInView
  /** Sign in, or in again in place once the session ended; a press while it is open shows it again. */
  signIn: (region?: string) => void
  /** Sign out: gone at once, back with why when the backend refuses. */
  signOut: () => void
  /** The sign-in is on its way to opening. */
  starting: boolean
  error: string | null
}

const NO_CONNECTIONS: readonly never[] = []

/**
 * A provider the person signs in to as themselves, such as AWS: where its
 * sign-in stands, kept current as the session runs out, and signing in and
 * out through the same in-app sign-in every provider connection uses.
 */
export function useProviderSignIn(provider: string): UseProviderSignIn {
  const context = useOptionalProviderConnections()
  const flow = useProviderOAuthFlow(context?.oauth)
  const [signingOut, setSigningOut] = useState<string | null>(null)
  const [signOutError, setSignOutError] = useState<string | null>(null)
  const spec = providerSignInSpec(provider)
  const connections = context?.connections ?? NO_CONNECTIONS
  const shown = useMemo(
    () => connections.filter((connection) => connection.id !== signingOut),
    [connections, signingOut],
  )
  const at = Date.now()
  const held = providerSignInConnectionOf(shown, provider)
  useDurationTimer(!!held && !hasSignInEnded(held, at), PROVIDER_SIGN_IN_TICK_MS)
  const view = providerSignInView(shown, provider, at)
  const available = !!spec && !!context && context.oauth.setup[provider] === true

  const { start } = flow
  const signIn = useCallback(
    (region?: string) => {
      if (!spec || !available) return
      setSignOutError(null)
      void start(provider, providerSignInStartBody(spec, view, region))
    },
    [spec, available, start, provider, view],
  )

  const deleteConnection = context?.deleteConnection
  const signOut = useCallback(() => {
    if (view.kind === 'signed-out' || !deleteConnection) return
    const id = view.connectionId
    setSigningOut(id)
    setSignOutError(null)
    deleteConnection(id).catch((err: unknown) => {
      setSigningOut((current) => (current === id ? null : current))
      setSignOutError(extractErrorMessage(err, PROVIDER_SIGN_IN_COPY.signOutFailed))
    })
  }, [view, deleteConnection])

  return {
    spec,
    available,
    view,
    signIn,
    signOut,
    starting: flow.step === 'starting',
    error: signOutError ?? flow.error,
  }
}
