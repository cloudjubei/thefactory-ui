import { providerBillingLine } from '../utils/providerBilling'
import type { ProviderBillingLineView } from '../utils/providerBillingTypes'
import { USAGE_DEFAULT_RANGE } from '../utils/usagePageConstants'
import { useUsageView } from './useUsageView'

/**
 * The "Usage from <provider>" line of one CLI sign-in or LLM API key: the
 * provider account that covers it, read from Usage's view as Settings › CLIs
 * reads it, with its admin key's state. Absent until the view is read, and
 * when no account covers the credential.
 */
export function useProviderBillingLine(
  credentialId: string,
  today: string = new Date().toISOString().slice(0, 10),
): ProviderBillingLineView | undefined {
  const { view } = useUsageView('all', USAGE_DEFAULT_RANGE)
  return providerBillingLine(view?.providerBilling, credentialId, {}, today)
}
