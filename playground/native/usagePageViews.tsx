import { useState, type ReactNode } from 'react'
import { ScrollView, Text, View } from 'react-native'
import type { CliPlan, UsageRange } from 'thefactory-tools/types'

import {
  usageBreakdownOptions,
  usageEffectiveScope,
  usagePageView,
  usageScopeOptions,
} from '../../src/headless/utils/usagePage'
import type { UsageBreakdownBy, UsageScopeChoice } from '../../src/headless/utils/usagePageTypes'
import { CliPlanPanel, CliPlanSummary } from '../../src/native/compound/settings/CliPlanPanel'
import UsageSettingsView from '../../src/native/compound/settings/UsageSettingsView'
import { useNativeTheme } from '../../src/native/hooks/useNativeTheme'
import { nativeRadii, nativeSpace } from '../../src/tokens/native'
import { CliConfigsProvider } from '../../src/headless/contexts/CliConfigsContext'
import CliConfigForm from '../../src/native/compound/settings/CliConfigForm'
import { CLI_PLAN_STATES, cliPlanRoutes, type CliPlanSignIn } from '../scenes/cliPlanFixtures'
import { OnFixtures } from '../scenes/onFixtures'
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

function SignIn({ signIn }: { signIn: CliPlanSignIn }) {
  const { theme } = useNativeTheme()
  const [plan, setPlan] = useState<CliPlan | undefined>(signIn.plan)
  const input = {
    cli: signIn.cli,
    plan,
    usedThisMonthMicroUSD: signIn.usedThisMonthMicroUSD,
    pulled: signIn.pulled,
  }
  return (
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
        <Text style={{ fontSize: 14, fontWeight: '600', color: theme.text.primary }}>
          {signIn.cliName}
        </Text>
        <Text style={{ fontSize: 14, color: theme.text.primary }}>{signIn.name}</Text>
        <CliPlanSummary {...input} />
      </View>
      <CliPlanPanel {...input} onChange={setPlan} onPull={noop} />
    </View>
  )
}

/** Settings › Usage and the CLI plan rows on mobile, one view per state of the web scenes, on their fixtures. */
export const USAGE_PAGE_VIEWS: readonly NativeView[] = [
  ...USAGE_PAGE_STATES.map((state) => ({
    id: `usage-settings-${state.id}`,
    title: `Usage: ${state.title}`,
    render: () => <UsagePage state={state} />,
  })),
  ...CLI_PLAN_STATES.map((state) => {
    const listed = state.signIns.filter((signIn) => !signIn.pulled)
    const pulled = state.signIns.filter((signIn) => signIn.pulled)
    return {
      id: `cli-plans-${state.id}`,
      title: `CLI plans: ${state.title}`,
      render: () => (
        <Phone>
          {listed.length > 0 ? (
            <OnFixtures routes={cliPlanRoutes({ ...state, signIns: listed })}>
              <CliConfigsProvider>
                <CliConfigForm />
              </CliConfigsProvider>
            </OnFixtures>
          ) : null}
          {pulled.map((signIn) => (
            <SignIn key={signIn.id} signIn={signIn} />
          ))}
        </Phone>
      ),
    }
  }),
]
