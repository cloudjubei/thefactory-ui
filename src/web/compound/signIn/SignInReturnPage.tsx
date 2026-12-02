import { SIGN_IN_RETURN_TEXT as TEXT, type SignInReturnState } from '../../../headless'
import Spinner from '../../primitives/Spinner'

export type SignInReturnPageProps = {
  state: SignInReturnState
}

/**
 * The app's own page a provider sends the browser back to, in the tab the
 * sign-in opened: it hands the address over and says how the sign-in went,
 * in fixed words only. The tab closes itself once the app shows the outcome;
 * where the browser keeps it open, it says it can be closed.
 */
export default function SignInReturnPage({ state }: SignInReturnPageProps) {
  const sending = state === 'sending'
  return (
    <main className="flex h-full w-full items-center justify-center bg-(--surface-base) p-6">
      <div
        role="status"
        className="flex max-w-sm flex-col items-center gap-2 rounded-lg border border-(--border-subtle) bg-(--surface-raised) px-6 py-5 text-center"
      >
        <p className="m-0 flex items-center gap-2 text-sm font-semibold text-(--text-primary)">
          {sending ? <Spinner size={16} className="text-(--text-muted)" /> : null}
          {TEXT[state]}
        </p>
        {sending ? null : (
          <p className="m-0 text-[13px] text-(--text-secondary)">{TEXT.closeTab}</p>
        )}
      </div>
    </main>
  )
}
