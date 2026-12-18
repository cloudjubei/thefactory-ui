import { useState } from 'react'
import { ScrollView, Text } from 'react-native'
import {
  parkOwnAnswerChoice,
  processParkAnswersView,
  processSignOffBaseBesideAnswers,
} from 'thefactory-ui/headless'
import ParkAnswers from '../../src/native/compound/process/ParkAnswers'
import RunNeedsYouCard, { ManagerLine } from '../../src/native/compound/process/RunNeedsYouCard'
import { RunSignoffBaseCard } from '../../src/native/compound/process/RunSignoffBase'
import {
  SIGN_OFF_ACTIONS_FINDING,
  SIGN_OFF_ACTIONS_STATES,
  signOffActionsBaseRows,
  signOffActionsHolds,
  type SignOffActionsStateId,
} from '../scenes/signOffActionsFixtures'
import type { NativeView } from './views'

const noop = () => {}

function SignOffActions({ which }: { which: SignOffActionsStateId }) {
  const { source, choices, manager } = SIGN_OFF_ACTIONS_STATES[which]
  const [selected, setSelected] = useState<string | undefined>()
  const holds = signOffActionsHolds(source)
  const answers = processParkAnswersView(choices, manager, selected, holds)
  const rows = processSignOffBaseBesideAnswers(signOffActionsBaseRows(source), choices, holds)
  return (
    <ScrollView contentContainerStyle={{ padding: 16, width: 390, maxWidth: '100%' }}>
      <RunNeedsYouCard
        tone="review"
        finding={SIGN_OFF_ACTIONS_FINDING}
        where={<Text>Partly proven · 0/1</Text>}
        onAskManager={noop}
      >
        <RunSignoffBaseCard rows={rows} onBringIn={noop} />
        {manager ? <ManagerLine view={manager} /> : null}
        <ParkAnswers
          view={answers}
          onSelect={setSelected}
          onSend={noop}
          {...(parkOwnAnswerChoice(choices) ? { onOwnAnswer: noop } : {})}
        />
      </RunNeedsYouCard>
    </ScrollView>
  )
}

/**
 * A story sign-off that offers each action once, on a phone: conflicts with
 * dev and the manager handed over (`?state=conflicts-manager`), no manager
 * (`conflicts-plain`), no answer that brings dev in (`conflicts-no-bring-in`),
 * and dev brought in (`dev-brought-in`).
 */
export const SIGN_OFF_ACTIONS_VIEWS: NativeView[] = [
  {
    id: 'sign-off-actions',
    title: 'Sign-off: each action once',
    render: (address) => {
      const state = address.get('state')
      const which: SignOffActionsStateId =
        state && state in SIGN_OFF_ACTIONS_STATES
          ? (state as SignOffActionsStateId)
          : 'conflicts-manager'
      return <SignOffActions which={which} />
    },
  },
]
