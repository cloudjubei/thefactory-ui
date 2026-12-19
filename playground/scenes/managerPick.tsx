import { useState, type ReactNode } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { ApiProvider, AuthProvider } from 'thefactory-ui/headless'
import ToneBadge from '../../src/web/compound/chips/ToneBadge'
import ParkAnswers from '../../src/web/compound/process/ParkAnswers'
import RunNeedsYouCard, { ManagerLine } from '../../src/web/compound/process/RunNeedsYouCard'
import SupervisorAskCard from '../../src/web/compound/supervisor/SupervisorAskCard'
import type { Scene } from '../showcase/types'
import {
  MANAGER_PICK_CASES,
  MANAGER_PICK_RUN,
  MANAGER_PICK_SUPERVISOR_ASKS,
  managerPickAnswers,
  type ManagerPickCase,
} from './managerPickFixtures'

const noop = () => {}

const NO_TOKEN = { read: () => null, write: noop }

function frame(children: ReactNode): ReactNode {
  return (
    <AuthProvider storage={NO_TOKEN}>
      <ApiProvider apiBaseUrl={null} wsBaseUrl={null} client="web">
        <MemoryRouter>
          <div className="flex max-w-[860px] flex-col gap-3 pb-4">{children}</div>
        </MemoryRouter>
      </ApiProvider>
    </AuthProvider>
  )
}

/** The stop card of a turn-limit stop: the manager's line, then the answers with their tags. */
function StopCard({ which }: { which: ManagerPickCase }) {
  const [selected, setSelected] = useState<string>()
  return (
    <RunNeedsYouCard
      tone="on_hold"
      where={<ToneBadge tone="on_hold">Implement</ToneBadge>}
      onAskManager={noop}
    >
      <div className="text-[15px] font-semibold leading-snug text-(--text-primary)">
        {MANAGER_PICK_RUN.park?.message}
      </div>
      <ManagerLine view={which.manager} />
      <ParkAnswers
        view={managerPickAnswers(which, selected)}
        onSelect={setSelected}
        onSend={noop}
      />
    </RunNeedsYouCard>
  )
}

export const MANAGER_PICK_SCENES: Scene[] = [
  {
    id: 'manager-pick',
    title: 'The manager’s pick on a stop, and asking it once',
    component: 'RunNeedsYouCard · ManagerLine · ParkAnswers · PickTag · SupervisorAskCard',
    group: 'Process',
    description:
      'Which answer the manager picked shows as a tag on the answers: “Manager’s pick” (blue) wherever it sits, held included; a pick no answer carries is one line above them. When the manager picked none, Overseer’s own top answer is “Suggested” (dashed, grey). On a stop handed over because the manager used its limits, its line offers “Ask it once”: one manager turn on this stop, its limits unchanged.',
    states: [
      ...MANAGER_PICK_CASES.map((which) => ({
        id: which.id,
        title: which.title,
        description: which.description,
        render: () => frame(<StopCard which={which} />),
      })),
      {
        id: 'supervisor-ask',
        title: 'The supervisor’s ask: whose pick it is',
        description:
          'The supervisor’s ask tags its recommended answer the same way: “Manager’s pick” when the run’s manager picked it, “Suggested” when Overseer did — with a pick in the manager’s own words above the answers.',
        render: () =>
          frame(
            MANAGER_PICK_SUPERVISOR_ASKS.map((ask) => (
              <SupervisorAskCard key={ask.key} ask={ask} onAnswer={noop} />
            )),
          ),
      },
    ],
  },
]
