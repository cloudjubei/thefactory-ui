import { useEffect } from 'react'

import { useUsageSettings } from '../../../headless/hooks/useUsageSettings'
import { PROVIDER_BILLING_ANCHOR } from './ProviderBillingBlock'
import UsageSettingsView from './UsageSettingsView'

export interface UsageSettingsProps {
  /** Opens Settings › CLIs, where plans are set; the link is left out without it. */
  onOpenClis?: () => void
  /** Scroll to the Provider billing block once it shows: opened from a sign-in's or API key's "Usage from" line. */
  openAtProviderBilling?: boolean
}

/** Settings › Usage: every LLM call over a scope and range, read live from the backend. */
export default function UsageSettings({ onOpenClis, openAtProviderBilling }: UsageSettingsProps) {
  const settings = useUsageSettings()
  const shown = settings.providerBilling.rows.length > 0
  useEffect(() => {
    if (openAtProviderBilling && shown) {
      document.getElementById(PROVIDER_BILLING_ANCHOR)?.scrollIntoView({ block: 'start' })
    }
  }, [openAtProviderBilling, shown])
  return <UsageSettingsView {...settings} onOpenClis={onOpenClis} />
}
