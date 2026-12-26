import { useState, type ReactNode } from 'react'
import { ScrollView, Text, View } from 'react-native'
import {
  ApiProvider,
  AuthProvider,
  PARK_ANSWERS_COPY,
  parkPendingAnswerKey,
  type ParkAnswerView,
  type ProcessRetryPick,
} from 'thefactory-ui/headless'
import ParkAnswers from '../../src/native/compound/process/ParkAnswers'
import { RetryChoiceOptions } from '../../src/native/compound/process/RetryChoiceOptions'
import RunNeedsYouCard, { ManagerLine } from '../../src/native/compound/process/RunNeedsYouCard'
import SupervisorAskCard from '../../src/native/compound/supervisor/SupervisorAskCard'
import { useNativeTheme } from '../../src/native/hooks/useNativeTheme'
import {
  MANAGER_PICK_CASES,
  MANAGER_PICK_SUPERVISOR_ASKS,
  MANAGER_PICK_RETRY,
  managerPickAnswers,
  managerPickCase,
  managerPickStopped,
  type ManagerPickCase,
} from '../scenes/managerPickFixtures'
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
          <View style={{ width: 390, maxWidth: '100%', paddingVertical: 12, gap: 12 }}>
            {children}
          </View>
        </ScrollView>
      </ApiProvider>
    </AuthProvider>
  )
}

/** Native peer of the web scene's stop card: the manager's line, then the answers with their tags. */
function StopCard({ which }: { which: ManagerPickCase }) {
  const { theme } = useNativeTheme()
  const { step, message } = managerPickStopped(which)
  const [pick, setPick] = useState<ProcessRetryPick>({ retryMode: MANAGER_PICK_RETRY.defaultMode })
  const view = managerPickAnswers(which)
  const pendingKey = parkPendingAnswerKey(view, which.answering)
  return (
    <Phone>
      <RunNeedsYouCard
        tone="on_hold"
        {...(which.answering ? { label: PARK_ANSWERS_COPY.answerSent } : {})}
        where={<Text style={{ fontSize: 12, color: theme.text.secondary }}>{step}</Text>}
        onAskManager={noop}
      >
        <Text style={{ fontSize: 15, fontWeight: '600', color: theme.text.primary }}>
          {message}
        </Text>
        <ManagerLine view={which.manager} />
        <ParkAnswers
          view={view}
          busy={which.answering !== undefined}
          {...(pendingKey ? { pendingKey } : {})}
          onAddNote={noop}
          {...(which.stop
            ? {
                onOwnAnswer: noop,
                extra: (answer: ParkAnswerView) =>
                  answer.choice === 'retry' ? (
                    <RetryChoiceOptions retry={MANAGER_PICK_RETRY} pick={pick} onPick={setPick} />
                  ) : null,
              }
            : {})}
          onSend={noop}
        />
      </RunNeedsYouCard>
    </Phone>
  )
}

function SupervisorAsks() {
  return (
    <Phone>
      <View style={{ paddingHorizontal: 12, gap: 12 }}>
        {MANAGER_PICK_SUPERVISOR_ASKS.map((ask) => (
          <SupervisorAskCard key={ask.key} ask={ask} onAnswer={noop} />
        ))}
      </View>
    </Phone>
  )
}

export const MANAGER_PICK_VIEWS: readonly NativeView[] = [
  {
    id: 'manager-pick',
    title: `The manager’s pick and asking it once (?state=${[...MANAGER_PICK_CASES.map((c) => c.id), 'supervisor-ask'].join('|')}, ?theme=dark)`,
    render: (address) => {
      const state = address.get('state')
      if (state === 'supervisor-ask') return <SupervisorAsks />
      const which = managerPickCase(state)
      return (
        <Click key={which.id} label={which.press}>
          <StopCard which={which} />
        </Click>
      )
    },
  },
]
