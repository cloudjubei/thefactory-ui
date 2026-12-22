import { useState, type ReactNode } from 'react'
import { ScrollView, Text, View } from 'react-native'
import { ApiProvider, AuthProvider } from 'thefactory-ui/headless'
import ToneBadge from '../../src/native/compound/chips/ToneBadge'
import ParkAnswers from '../../src/native/compound/process/ParkAnswers'
import RunNeedsYouCard, { ManagerLine } from '../../src/native/compound/process/RunNeedsYouCard'
import { useNativeTheme } from '../../src/native/hooks/useNativeTheme'
import {
  ALREADY_BUILT_CALLOUT_CHIP,
  ALREADY_BUILT_FEATURE,
  ALREADY_BUILT_STATES,
  FEATURE_START_MANAGER,
  FEATURE_START_RUN,
  featureStartAnswers,
  featureStartFinding,
} from '../scenes/alreadyBuiltFixtures'
import { Click } from '../scenes/clickOnce'
import { StoryScreen } from './storyPlanReviewViews'
import type { NativeView } from './views'

const noop = () => {}
const NO_TOKEN = { read: () => null, write: noop }

function Phone({ children }: { children: ReactNode }) {
  const { theme } = useNativeTheme()
  return (
    <AuthProvider storage={NO_TOKEN}>
      <ApiProvider apiBaseUrl={null} wsBaseUrl={null} client="mobile">
        <ScrollView style={{ backgroundColor: theme.surface.base }}>
          <View style={{ width: 390, maxWidth: '100%', paddingVertical: 12, gap: 12 }}>
            {children}
          </View>
        </ScrollView>
      </ApiProvider>
    </AuthProvider>
  )
}

/** Native peer of the web scene's feature-start card: the finding with its chips, the manager's line, its pick and the other answer. */
function FeatureStart() {
  const { theme } = useNativeTheme()
  const [selected, setSelected] = useState<string>()
  return (
    <Phone>
      <RunNeedsYouCard
        tone="on_hold"
        finding={featureStartFinding()}
        where={
          <>
            <ToneBadge tone="on_hold" label={ALREADY_BUILT_FEATURE} />
            <ToneBadge tone="on_hold" label="Before it starts" />
          </>
        }
        onAskManager={noop}
      >
        <Text style={{ fontSize: 15, fontWeight: '600', color: theme.text.primary }}>
          {FEATURE_START_RUN.park?.message}
        </Text>
        <ManagerLine view={FEATURE_START_MANAGER} />
        <ParkAnswers view={featureStartAnswers(selected)} onSelect={setSelected} onSend={noop} />
      </RunNeedsYouCard>
    </Phone>
  )
}

export const ALREADY_BUILT_VIEWS: readonly NativeView[] = [
  {
    id: 'already-built-check',
    title: `Already built: plan gate and feature start (?state=${ALREADY_BUILT_STATES.join('|')}, ?theme=dark)`,
    render: (address) => {
      const state = address.get('state') ?? 'plan-gate'
      if (state === 'feature-start') return <FeatureStart />
      if (state === 'feature-start-callout') {
        return (
          <Click label={ALREADY_BUILT_CALLOUT_CHIP.start}>
            <FeatureStart />
          </Click>
        )
      }
      return (
        <Click label={state === 'callout-open' ? ALREADY_BUILT_CALLOUT_CHIP.plan : undefined}>
          <StoryScreen start={{ built: state === 'keep-picked' ? 'check-kept' : 'check' }} />
        </Click>
      )
    },
  },
]
