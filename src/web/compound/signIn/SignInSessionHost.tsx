import type { SignInSessionState } from 'thefactory-tools/types'
import {
  useSignInBrowser,
  useSignInPageOpener,
  useSignInSession,
  type SignInPageOpener,
} from '../../../headless'
import SignInSessionDialog from './SignInSessionDialog'
import SignInSessionPage from './SignInSessionPage'

export type SignInSessionHostProps = {
  /** How this host opens a sign-in's page in the device's own browser. Keep it the same object across renders. */
  opener: SignInPageOpener
}

function LivePage({ session }: { session: SignInSessionState }) {
  const { state, store } = useSignInBrowser(session)
  return <SignInSessionPage state={state} store={store} />
}

/**
 * Shows the sign-in the app has open, over whatever the person was on, and
 * goes by itself once it ends: they are back where they pressed. A prompt's
 * page opens in the device's own browser through the host's opener. Mounted
 * once per app; whatever starts a sign-in only hands its session to
 * `useSignInSession().show`.
 */
export default function SignInSessionHost({ opener }: SignInSessionHostProps) {
  useSignInPageOpener(opener)
  const { view, session, close, answer, openPage, alternative } = useSignInSession()
  if (!view || !session) return null
  return (
    <SignInSessionDialog
      view={view}
      page={view.surface === 'browser' ? <LivePage key={session.id} session={session} /> : null}
      onClose={close}
      onAnswer={answer}
      onOpenPage={openPage}
      onAlternative={alternative}
    />
  )
}
