import { useEffect, useState } from 'react'
import type { CliPlan } from 'thefactory-tools/types'
import { providerBillingLine, useUsageSettings } from 'thefactory-ui/headless'
import { CliPlanPanel, CliPlanSummary } from '../../src/web/compound/settings/CliPlanPanel'
import { ApiKeyProviderBillingLine } from '../../src/web/compound/settings/ProviderBillingLine'
import UsageSettingsView from '../../src/web/compound/settings/UsageSettingsView'
import type { Scene } from '../showcase/types'
import { ActiveGroup, OnFixtures } from './onFixtures'
import { USAGE_TARGETS } from './usagePageFixtures'
import {
  CURSOR_PLAN,
  PROVIDER_BILLING_NOW,
  PROVIDER_BILLING_SAVED_KEY,
  PROVIDER_BILLING_STATES,
  PROVIDER_BILLING_TODAY,
  providerBillingRoutes,
  type ProviderBillingState,
} from './providerBillingFixtures'

const noop = () => {}

/** Usage as the app reads it, on the state's answers; a checking or refused state saves Cursor's key as it opens. */
function ConnectedUsage({ state }: { state: ProviderBillingState }) {
  const settings = useUsageSettings({ now: PROVIDER_BILLING_NOW })
  const { save } = settings.providerBilling
  const shown = settings.providerBilling.rows.length > 0
  useEffect(() => {
    if (state.save && shown) void save('cursor', PROVIDER_BILLING_SAVED_KEY)
  }, [state.save, shown, save])
  return <UsageSettingsView {...settings} onOpenClis={noop} />
}

/** Usage with the Provider billing block under its table, and a Cursor sign-in whose line links to it. */
function ProviderBillingPage({ state }: { state: ProviderBillingState }) {
  const [plan, setPlan] = useState<CliPlan | undefined>(CURSOR_PLAN)
  const line = providerBillingLine(state.rows, 'cred-cursor', {}, PROVIDER_BILLING_TODAY)
  const input = {
    cli: 'cursor-agent',
    plan,
    usedThisMonthMicroUSD: 143_000_000,
    pulled: line?.state === 'pulled',
    today: PROVIDER_BILLING_TODAY,
    since: '2026-09-24',
  }
  return (
    <div className="flex w-full max-w-[1060px] flex-col gap-4">
      <div className="rounded-xl border border-(--border-subtle) bg-(--surface-raised) px-6 py-5">
        <OnFixtures routes={providerBillingRoutes(state)}>
          <ActiveGroup id={USAGE_TARGETS.group!.id}>
            <ConnectedUsage state={state} />
          </ActiveGroup>
          <div className="mt-4 flex flex-col gap-2 rounded-[10px] border border-(--border-subtle) px-3.5 py-3">
            <span className="text-sm text-(--text-primary)">Claude Opus · anthropic · API key</span>
            <ApiKeyProviderBillingLine
              credentialId="llm-anthropic-1"
              onOpen={noop}
              today={PROVIDER_BILLING_TODAY}
            />
          </div>
        </OnFixtures>
      </div>
      <div className="flex flex-col gap-2.5 rounded-[10px] border border-(--border-subtle) bg-(--surface-raised) px-3.5 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-(--text-primary)">Cursor · Work account</span>
          <CliPlanSummary {...input} />
        </div>
        <CliPlanPanel
          {...input}
          onChange={setPlan}
          billingLine={line}
          onOpenProviderBilling={noop}
        />
      </div>
    </div>
  )
}

export const PROVIDER_BILLING_SCENES: Scene[] = [
  {
    id: 'provider-billing',
    title: 'Provider billing',
    component: 'ProviderBillingBlock',
    group: 'Settings',
    kind: 'screen',
    wide: true,
    description:
      'Usage’s Provider billing block under the table, read and saved through the app’s own hooks on fixed answers: one row per provider account, its admin key (a password field, never shown again), and what the provider billed beside Overseer’s own count. Each CLI sign-in’s and API key’s “Usage from” line shows the key’s state and links here; an LLM API-key row drops in ApiKeyProviderBillingLine with only the credential’s id.',
    states: PROVIDER_BILLING_STATES.map((state) => ({
      id: state.id,
      title: state.title,
      description: state.description,
      render: () => <ProviderBillingPage state={state} />,
    })),
  },
]
