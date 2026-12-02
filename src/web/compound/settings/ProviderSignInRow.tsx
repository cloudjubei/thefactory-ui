import { useState } from 'react'
import { PROVIDER_SIGN_IN_COPY, useProviderSignIn } from '../../../headless'
import { Button, ConfirmDialog } from '../..'

export type ProviderSignInRowProps = {
  /** The provider signed in to as the person, such as `aws`. */
  provider: string
}

/**
 * A provider the person signs in to as themselves, as a row of the connections
 * list: who is signed in and when the session ends, Sign in while there is
 * none or once it ended, and Sign out, which asks first.
 */
export default function ProviderSignInRow({ provider }: ProviderSignInRowProps) {
  const { spec, available, view, signIn, signOut, starting, error } = useProviderSignIn(provider)
  const [asking, setAsking] = useState(false)
  if (!spec || (!available && view.kind === 'signed-out')) return null

  return (
    <div className="p-3 flex flex-row flex-wrap items-center gap-2 justify-between">
      <div className="min-w-[14rem] flex-1">
        <div className="font-medium truncate">{spec.name}</div>
        <div className="text-sm text-(--text-secondary) truncate">{view.line}</div>
        {error ? <div className="text-sm text-(--status-stuck-soft-fg)">{error}</div> : null}
      </div>
      <div className="flex items-center gap-2 shrink-0">
        {view.kind !== 'signed-in' && available ? (
          <Button size="sm" loading={starting} onClick={() => signIn()}>
            {spec.action}
          </Button>
        ) : null}
        {view.kind !== 'signed-out' ? (
          <Button size="sm" variant="secondary" onClick={() => setAsking(true)}>
            {PROVIDER_SIGN_IN_COPY.signOut}
          </Button>
        ) : null}
      </div>
      <ConfirmDialog
        isOpen={asking}
        onClose={() => setAsking(false)}
        onConfirm={signOut}
        title={PROVIDER_SIGN_IN_COPY.signOutTitle(spec.name)}
        description={PROVIDER_SIGN_IN_COPY.signOutDescription(spec.name)}
        confirmLabel={PROVIDER_SIGN_IN_COPY.signOut}
        destructive
      />
    </div>
  )
}
