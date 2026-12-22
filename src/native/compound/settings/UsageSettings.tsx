import { useUsageSettings } from '../../../headless/hooks/useUsageSettings'
import UsageSettingsView from './UsageSettingsView'

export interface UsageSettingsProps {
  /** Opens Settings › CLIs, where plans are set; the link is left out without it. */
  onOpenClis?: () => void
  /** Told once where the Provider billing block starts, from the top of this section, so a screen can scroll to it. */
  onProviderBillingLayout?: (y: number) => void
}

/** Settings › Usage: every LLM call over a scope and range, read live from the backend. */
export default function UsageSettings({ onOpenClis, onProviderBillingLayout }: UsageSettingsProps) {
  return (
    <UsageSettingsView
      {...useUsageSettings()}
      onOpenClis={onOpenClis}
      onProviderBillingLayout={onProviderBillingLayout}
    />
  )
}
