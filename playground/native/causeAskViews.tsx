import { useState, type ReactNode } from 'react'
import { ScrollView, Text, View } from 'react-native'
import { ApiProvider, AuthProvider, type RunCauseAnswerScope } from 'thefactory-ui/headless'
import ToneBadge from '../../src/native/compound/chips/ToneBadge'
import ParkAnswers from '../../src/native/compound/process/ParkAnswers'
import RunCauseGroupLine from '../../src/native/compound/process/RunCauseGroupLine'
import RunNeedsYouCard, { ManagerLine } from '../../src/native/compound/process/RunNeedsYouCard'
import SupervisorCauseCard from '../../src/native/compound/supervisor/SupervisorCauseCard'
import { useNativeTheme } from '../../src/native/hooks/useNativeTheme'
import {
  CAUSE_ASK_PRESSED,
  CAUSE_ASK_STATES,
  CAUSE_LEAD_MANAGER,
  CAUSE_LEAD_RUN,
  CAUSE_NOW,
  CAUSE_RUN_GROUP,
  causeAskOf,
  causeLeadAnswers,
  causeLeadFinding,
} from '../scenes/causeAskFixtures'
import { Click } from '../scenes/clickOnce'
import type { NativeView } from './views'

const noop = () => {}
const NO_TOKEN = { read: () => null, write: noop }

function Phone({ children }: { children: ReactNode }) {
  const { theme } = useNativeTheme()
  return (
    <AuthProvider storage={NO_TOKEN}>
      <ApiProvider apiBaseUrl={null} wsBaseUrl={null} client="mobile">
        <ScrollView style={{ backgroundColor: theme.surface.base }}>
          <View style={{ width: 390, maxWidth: '100%', padding: 12, gap: 12 }}>{children}</View>
        </ScrollView>
      </ApiProvider>
    </AuthProvider>
  )
}

function OneRun() {
  const { theme } = useNativeTheme()
  const [selected, setSelected] = useState<string>()
  const [answerScope, setAnswerScope] = useState<RunCauseAnswerScope>('all')
  return (
    <Phone>
      <RunNeedsYouCard
        tone="on_hold"
        finding={causeLeadFinding()}
        where={<ToneBadge tone="on_hold" label="Checks" />}
        onAskManager={noop}
        style={{ marginHorizontal: 0 }}
      >
        <RunCauseGroupLine
          view={CAUSE_RUN_GROUP}
          answerScope={answerScope}
          onAnswerScope={setAnswerScope}
        />
        <Text style={{ fontSize: 15, fontWeight: '600', color: theme.text.primary }}>
          {CAUSE_LEAD_RUN.park?.message}
        </Text>
        <ManagerLine view={CAUSE_LEAD_MANAGER} />
        <ParkAnswers view={causeLeadAnswers(selected)} onSelect={setSelected} onSend={noop} />
      </RunNeedsYouCard>
    </Phone>
  )
}

function Card({ state }: { state: string }) {
  const found = state !== 'looking'
  return (
    <Phone>
      <SupervisorCauseCard
        cause={causeAskOf(found)}
        now={CAUSE_NOW}
        defaultRunsOpen={state === 'runs-open'}
        defaultSplit={state === 'split'}
        onOpenRun={noop}
        onAnswer={noop}
      />
    </Phone>
  )
}

export const CAUSE_ASK_VIEWS: readonly NativeView[] = [
  {
    id: 'grouped-ask',
    title: `Grouped ask of 3 stops on one cause (?state=${CAUSE_ASK_STATES.join('|')})`,
    render: (address) => {
      const state = address.get('state') ?? 'looking'
      if (state === 'one-run') return <OneRun />
      if (state === 'answered') {
        return (
          <Click label={CAUSE_ASK_PRESSED}>
            <Card state="found" />
          </Click>
        )
      }
      return <Card state={state} />
    },
  },
]
