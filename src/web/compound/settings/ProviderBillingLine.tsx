import { CLI_PLAN_TEXT } from '../../../headless/utils/cliPlanConstants'
import { PROVIDER_BILLING_OPEN } from '../../../headless/utils/providerBillingConstants'
import { useProviderBillingLine } from '../../../headless/hooks/useProviderBillingLine'
import type { ProviderBillingLineView } from '../../../headless/utils/providerBillingTypes'
import { CHIP_PILL_NEUTRAL } from '../chips/pillStyles'
import { PROVIDER_BILLING_DOT } from './ProviderBillingBlock'

/**
 * The "Usage from <provider>" line of a CLI sign-in or LLM API key a provider
 * account covers: its admin key's state, and a link to Usage's Provider
 * billing block, where the key is kept.
 */
export function ProviderBillingLine({
  line,
  onOpen,
}: {
  line: ProviderBillingLineView
  /** Opens Usage at its Provider billing block; the link is left out without it. */
  onOpen?: () => void
}) {
  return (
    <div className="flex flex-wrap items-center gap-2 text-xs text-(--text-secondary)">
      <span className="font-semibold">{CLI_PLAN_TEXT.usageFrom(line.provider)}</span>
      <span className={CHIP_PILL_NEUTRAL}>
        <span className={`size-1.5 rounded-full ${PROVIDER_BILLING_DOT[line.tone]}`} aria-hidden />
        {line.stateChip}
      </span>
      <span>{line.text}</span>
      {onOpen ? (
        <button
          type="button"
          className="ml-auto border-0 bg-transparent p-0 text-xs text-(--accent-primary) hover:underline"
          onClick={onOpen}
        >
          {PROVIDER_BILLING_OPEN}
        </button>
      ) : null}
    </div>
  )
}

export interface ApiKeyProviderBillingLineProps {
  /** The LLM config (API key) or CLI sign-in whose line it is. */
  credentialId: string
  /** Opens Usage at its Provider billing block; the link is left out without it. */
  onOpen?: () => void
  /** `YYYY-MM-DD`, UTC: the day a stopped key's day is worded against; the clock's when left out. */
  today?: string
}

/**
 * The "Usage from <provider>" line of one credential, reading Usage's provider
 * accounts itself: drop it into an LLM API-key row with the credential's id.
 * Renders nothing until read, and when no account covers the credential.
 */
export function ApiKeyProviderBillingLine({
  credentialId,
  onOpen,
  today,
}: ApiKeyProviderBillingLineProps) {
  const line = useProviderBillingLine(credentialId, today)
  return line ? <ProviderBillingLine line={line} onOpen={onOpen} /> : null
}
