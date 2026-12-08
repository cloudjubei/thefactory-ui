import { DEPLOYMENT_NOT_NOW, needsProviderSignIn, useProviderSignIn } from '../../../headless'
import { Button } from '../../primitives/Button'

export type DeploymentSignInAskProps = {
  provider: string
  title: string
  line: string
  note?: string
  region?: string
  /** Leave the ask: a start waiting for the sign-in. */
  onDismiss?: () => void
}

/**
 * A deployment asking the person to sign in — before a start, while a run
 * has a deploy check ahead, or while one holds — with the same in-app
 * sign-in every provider connection uses. Its button goes once they are
 * signed in for good.
 */
export default function DeploymentSignInAsk({
  provider,
  title,
  line,
  note,
  region,
  onDismiss,
}: DeploymentSignInAskProps) {
  const signIn = useProviderSignIn(provider)
  const offered = !!signIn.spec && signIn.available
  return (
    <div className="flex flex-col gap-1.5 rounded-[10px] border border-(--status-on_hold-soft-border) bg-(--status-on_hold-soft-bg) p-3">
      <div className="text-[13px] font-semibold text-(--text-primary)">{title}</div>
      <div className="text-xs text-(--text-secondary)">{line}</div>
      {note ? <div className="text-[11px] text-(--text-muted)">{note}</div> : null}
      <div className="mt-1 flex flex-wrap items-center gap-2">
        {offered && signIn.spec ? (
          <Button
            variant={needsProviderSignIn(signIn.view) || !onDismiss ? 'primary' : 'secondary'}
            size="sm"
            loading={signIn.starting}
            onClick={() => signIn.signIn(region)}
          >
            {signIn.spec.action}
          </Button>
        ) : null}
        {onDismiss ? (
          <Button variant="ghost" size="sm" onClick={onDismiss}>
            {DEPLOYMENT_NOT_NOW}
          </Button>
        ) : null}
      </div>
      {signIn.error ? (
        <div className="text-xs text-(--status-stuck-soft-fg)">{signIn.error}</div>
      ) : null}
    </div>
  )
}
