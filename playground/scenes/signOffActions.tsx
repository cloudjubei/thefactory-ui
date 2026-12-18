import { useState } from 'react'
import {
  processParkAnswersView,
  processSignOffBaseBesideAnswers,
  parkOwnAnswerChoice,
} from 'thefactory-ui/headless'
import ToneBadge from '../../src/web/compound/chips/ToneBadge'
import ParkAnswers from '../../src/web/compound/process/ParkAnswers'
import RunNeedsYouCard, { ManagerLine } from '../../src/web/compound/process/RunNeedsYouCard'
import { RunSignoffBaseCard } from '../../src/web/compound/process/RunSignoffBase'
import type { Scene } from '../showcase/types'
import {
  SIGN_OFF_ACTIONS_FINDING,
  SIGN_OFF_ACTIONS_STATES,
  signOffActionsBaseRows,
  signOffActionsHolds,
  type SignOffActionsStateId,
} from './signOffActionsFixtures'

const noop = () => {}

function SignOffActions({ which }: { which: SignOffActionsStateId }) {
  const { source, choices, manager } = SIGN_OFF_ACTIONS_STATES[which]
  const [selected, setSelected] = useState<string | undefined>()
  const holds = signOffActionsHolds(source)
  const answers = processParkAnswersView(choices, manager, selected, holds)
  const rows = processSignOffBaseBesideAnswers(signOffActionsBaseRows(source), choices, holds)
  return (
    <div className="flex max-w-[860px] flex-col pb-4">
      <RunNeedsYouCard
        tone="review"
        finding={SIGN_OFF_ACTIONS_FINDING}
        where={<ToneBadge tone="review">Partly proven · 0/1</ToneBadge>}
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
    </div>
  )
}

/**
 * A story sign-off offers each action once: the Asks line keeps the question
 * and Why, the conflicts box keeps the facts, the answers hold the one way to
 * bring dev in, and Approve is held, with why, while the conflict stands.
 */
export const SIGN_OFF_ACTIONS_SCENES: Scene[] = [
  {
    id: 'sign-off-actions',
    title: 'Sign-off: each action once',
    component: 'RunNeedsYouCard · StopFindingCard · RunSignoffBaseCard · ManagerLine · ParkAnswers',
    group: 'Process',
    description:
      'A story sign-off whose branch conflicts with dev. The Asks line shows the question and Why only. The conflicts box keeps the badge, the text, what the proof ran on, that it is older than dev, and the files, but no button of its own while an answer brings dev in. Approve shows disabled, with why under Or, and the lead falls to the next answer. Also stays Reject · Write my own answer.',
    states: [
      {
        id: 'conflicts-manager',
        title: 'Conflicts with dev, manager handed over',
        description:
          'The manager’s pick, Bring in dev and re-check, leads with the live commit count. Approve is held under Or with its reason; the box has no Bring in dev of its own.',
        render: () => <SignOffActions which="conflicts-manager" />,
      },
      {
        id: 'conflicts-plain',
        title: 'Conflicts with dev, no manager',
        description:
          'Approve is the stop’s primary but held, so Bring in dev and re-check leads; Approve sits disabled under Or with its reason.',
        render: () => <SignOffActions which="conflicts-plain" />,
      },
      {
        id: 'conflicts-no-bring-in',
        title: 'Conflicts with dev, no answer brings it in',
        description:
          'No answer offers bringing dev in, so the box keeps its own Bring in dev. Approve is held with its reason, which replaces the box’s warning; Request changes leads.',
        render: () => <SignOffActions which="conflicts-no-bring-in" />,
      },
      {
        id: 'dev-brought-in',
        title: 'Dev brought in',
        description: 'The box reads Up to date and Approve is back in front.',
        render: () => <SignOffActions which="dev-brought-in" />,
      },
    ],
  },
]
