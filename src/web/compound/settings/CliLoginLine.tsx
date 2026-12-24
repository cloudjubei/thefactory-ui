import { CLI_AGENT_CARD_TEXT } from '../../../headless/utils/cliAgentCardConstants'
import type { CliLoginLineView } from '../../../headless/utils/cliAgentCardTypes'
import type { CliPlanViewInput } from '../../../headless/utils/cliPlanTypes'
import { CLI_SIGN_IN_TEXT } from '../../../headless/utils/cliSignInConstants'
import type { PlanWindowChipView } from '../../../headless/utils/planWindowUsageTypes'
import { Button } from '../../primitives/Button'
import PlanWindowChip from '../chips/PlanWindowChip'
import LinkedText from '../LinkedText'
import { CliPlanChip } from './CliPlanPanel'

export type CliLoginLineProps = {
  line: CliLoginLineView
  /** The login's plan windows, or why there are none to show. */
  planWindows: PlanWindowChipView | string
  plan: CliPlanViewInput
  /** The image is being rebuilt, so the login cannot be signed in again now. */
  locked: boolean
  onReauthenticate: () => void
}

function SignIn({ line }: { line: CliLoginLineView }) {
  if (!line.signIn) return null
  const good = line.signIn === 'authenticated'
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap text-xs ${good ? 'text-(--text-secondary)' : 'font-medium text-(--status-stuck-soft-fg)'}`}
      title={line.signInHint}
    >
      <span
        className={`size-1.5 shrink-0 rounded-full ${good ? 'bg-(--status-done-bg)' : 'bg-(--status-stuck-bg)'}`}
        aria-hidden
      />
      {good ? CLI_AGENT_CARD_TEXT.authenticated : CLI_AGENT_CARD_TEXT.needsReauth}
    </span>
  )
}

/**
 * One stored login on a collapsed CLI agent card: whether it is signed in, with
 * Re-authenticate beside it when it is not, its plan windows and its plan.
 */
export function CliLoginLine({
  line,
  planWindows,
  plan,
  locked,
  onReauthenticate,
}: CliLoginLineProps) {
  return (
    <div className="flex flex-col gap-1">
      <div className="flex flex-wrap items-center gap-2 @max-md:[&_[tabindex]]:min-h-11 @max-md:[&_[tabindex]]:items-center">
        <span className="min-w-0 break-words text-sm text-(--text-primary)">{line.name}</span>
        {line.isDefault && (
          <span className="rounded bg-(--surface-muted) px-1.5 py-0.5 text-[11px] text-(--text-secondary)">
            {CLI_AGENT_CARD_TEXT.default}
          </span>
        )}
        <SignIn line={line} />
        {line.canReauthenticate && (
          <Button
            type="button"
            size="sm"
            variant="success"
            loading={line.starting}
            disabled={locked}
            onClick={onReauthenticate}
            title={CLI_AGENT_CARD_TEXT.reauthenticateHint}
          >
            {CLI_AGENT_CARD_TEXT.reauthenticate}
          </Button>
        )}
        {line.signingIn && (
          <span className="text-xs text-(--text-secondary)">{CLI_SIGN_IN_TEXT.signingIn}</span>
        )}
        {typeof planWindows === 'string' ? (
          <span className="text-xs text-(--text-secondary)">{planWindows}</span>
        ) : (
          <PlanWindowChip view={planWindows} />
        )}
        <CliPlanChip {...plan} />
      </div>
      {line.error && (
        <p className="text-xs text-(--status-stuck-soft-fg)">
          <LinkedText text={line.error} />
        </p>
      )}
    </div>
  )
}
