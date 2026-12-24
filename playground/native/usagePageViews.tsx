import { useEffect, useState, type ReactNode } from 'react'
import { ScrollView, Text, View } from 'react-native'
import type { CliPlan, UsageRange } from 'thefactory-tools/types'

import {
  usageBreakdownOptions,
  usageEffectiveScope,
  usagePageView,
  usageScopeOptions,
} from '../../src/headless/utils/usagePage'
import type { UsageBreakdownBy, UsageScopeChoice } from '../../src/headless/utils/usagePageTypes'
import UsageSettingsView from '../../src/native/compound/settings/UsageSettingsView'
import { useNativeTheme } from '../../src/native/hooks/useNativeTheme'
import { nativeRadii, nativeSpace } from '../../src/tokens/native'
import { providerBillingLine } from '../../src/headless/utils/providerBilling'
import { CliPlanPanel, CliPlanSummary } from '../../src/native/compound/settings/CliPlanPanel'
import { ApiKeyProviderBillingLine } from '../../src/native/compound/settings/ProviderBillingLine'
import {
  CURSOR_PLAN,
  PROVIDER_BILLING_NOW,
  PROVIDER_BILLING_SAVED_KEY,
  PROVIDER_BILLING_STATES,
  PROVIDER_BILLING_TODAY,
  providerBillingRoutes,
  type ProviderBillingState,
} from '../scenes/providerBillingFixtures'
import { useUsageSettings } from '../../src/headless/hooks/useUsageSettings'
import { CliConfigsProvider } from '../../src/headless/contexts/CliConfigsContext'
import CliConfigForm from '../../src/native/compound/settings/CliConfigForm'
import {
  CLI_PLAN_STATES,
  CLI_PLAN_TODAY,
  cliPlanRoutes,
  cliPlanSteps,
} from '../scenes/cliPlanFixtures'
import { Acted, ActiveGroup, OnFixtures } from '../scenes/onFixtures'
import {
  USAGE_EMPTY_VIEW,
  USAGE_PAGE_STATES,
  USAGE_PROJECT_TITLES,
  USAGE_TARGETS,
  usageFixtureView,
  type UsagePageState,
} from '../scenes/usagePageFixtures'
import type { NativeView } from './views'

const noop = () => {}

function Phone({ children }: { children: ReactNode }) {
  const { theme } = useNativeTheme()
  return (
    <ScrollView style={{ flex: 1, backgroundColor: theme.surface.base }}>
      <View style={{ width: 390, maxWidth: '100%', padding: 16, gap: nativeSpace[5] }}>
        {children}
      </View>
    </ScrollView>
  )
}

function UsagePage({ state }: { state: UsagePageState }) {
  const targets = state.empty ? {} : USAGE_TARGETS
  const [choice, setChoice] = useState<UsageScopeChoice>(state.scope)
  const [range, setRange] = useState<UsageRange>(state.range)
  const [by, setBy] = useState<UsageBreakdownBy>(state.by)
  const scope = usageEffectiveScope(choice, targets)
  const view = state.empty ? USAGE_EMPTY_VIEW : usageFixtureView(scope, range)
  return (
    <Phone>
      <UsageSettingsView
        page={usagePageView(view, by, USAGE_PROJECT_TITLES)}
        scopeOptions={usageScopeOptions(targets)}
        scope={scope}
        onScopeChange={setChoice}
        range={range}
        onRangeChange={setRange}
        byOptions={usageBreakdownOptions(scope)}
        onByChange={setBy}
        computing={state.computing ?? false}
        onOpenClis={noop}
        defaultUnpricedOpen={state.unpricedOpen}
      />
    </Phone>
  )
}

function ConnectedUsage({ state }: { state: ProviderBillingState }) {
  const settings = useUsageSettings({ now: PROVIDER_BILLING_NOW })
  const { save } = settings.providerBilling
  const shown = settings.providerBilling.rows.length > 0
  useEffect(() => {
    if (state.save && shown) void save('cursor', PROVIDER_BILLING_SAVED_KEY)
  }, [state.save, shown, save])
  return <UsageSettingsView {...settings} onOpenClis={noop} />
}

function ProviderBillingPage({ state }: { state: ProviderBillingState }) {
  const { theme } = useNativeTheme()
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
    <Phone>
      <OnFixtures routes={providerBillingRoutes(state)}>
        <ActiveGroup id={USAGE_TARGETS.group!.id}>
          <ConnectedUsage state={state} />
        </ActiveGroup>
        <View
          style={{
            borderWidth: 1,
            borderColor: theme.border.subtle,
            borderRadius: nativeRadii[3],
            padding: nativeSpace[5],
            gap: nativeSpace[3],
          }}
        >
          <Text style={{ fontSize: 14, color: theme.text.primary }}>
            Claude Opus · anthropic · API key
          </Text>
          <ApiKeyProviderBillingLine
            credentialId="llm-anthropic-1"
            onOpen={noop}
            today={PROVIDER_BILLING_TODAY}
          />
        </View>
      </OnFixtures>
      <View
        style={{
          borderWidth: 1,
          borderColor: theme.border.subtle,
          borderRadius: nativeRadii[3],
          backgroundColor: theme.surface.raised,
          padding: nativeSpace[5],
          gap: nativeSpace[4],
        }}
      >
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: nativeSpace[3],
          }}
        >
          <Text style={{ fontSize: 14, color: theme.text.primary }}>Cursor · Work account</Text>
          <CliPlanSummary {...input} />
        </View>
        <CliPlanPanel
          {...input}
          onChange={setPlan}
          billingLine={line}
          onOpenProviderBilling={noop}
        />
      </View>
    </Phone>
  )
}

/** Settings › Usage and the CLI plan rows on mobile, one view per state of the web scenes, on their fixtures. */
export const USAGE_PAGE_VIEWS: readonly NativeView[] = [
  ...USAGE_PAGE_STATES.map((state) => ({
    id: `usage-settings-${state.id}`,
    title: `Usage: ${state.title}`,
    render: () => <UsagePage state={state} />,
  })),
  ...CLI_PLAN_STATES.map((state) => ({
    id: `cli-plans-${state.id}`,
    title: `CLI plans: ${state.title}`,
    render: () => (
      <Phone>
        <OnFixtures routes={cliPlanRoutes(state)}>
          <CliConfigsProvider>
            <Acted steps={cliPlanSteps(state)}>
              <CliConfigForm today={CLI_PLAN_TODAY} onOpenProviderBilling={noop} />
            </Acted>
          </CliConfigsProvider>
        </OnFixtures>
      </Phone>
    ),
  })),
  ...PROVIDER_BILLING_STATES.map((state) => ({
    id: `provider-billing-${state.id}`,
    title: `Provider billing: ${state.title}`,
    render: () => <ProviderBillingPage state={state} />,
  })),
]
