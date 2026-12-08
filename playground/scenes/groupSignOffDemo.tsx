import type { ReactNode } from 'react'
import { GroupSignOffDemoCard } from 'thefactory-ui/web'

import type { Scene } from '../showcase/types'
import {
  GROUP_SIGN_OFF_DEMO_NOW,
  GROUP_SIGN_OFF_DEMO_STATES,
  useGroupSignOffDemoShowcase,
  type GroupSignOffDemoStateId,
} from './groupSignOffDemoFixtures'

const page = (node: ReactNode) => <div className="w-[720px] max-w-full p-4">{node}</div>

/** The demo card in one state; every action moves it on at once, as the store shows it. */
export function GroupSignOffDemoShowcase({ id }: { id: GroupSignOffDemoStateId }) {
  const { screen, ...actions } = useGroupSignOffDemoShowcase(id)
  if (!screen) return null
  return <GroupSignOffDemoCard screen={screen} now={GROUP_SIGN_OFF_DEMO_NOW} {...actions} />
}

export const GROUP_SIGN_OFF_DEMO_SCENES: Scene[] = [
  {
    id: 'group-sign-off-demo',
    title: 'Demo for the recording',
    component: 'GroupSignOffDemoCard',
    group: 'Process',
    description:
      'At the group sign-off, right above Still to record: a demo branch per repo on top of the pull requests, for recording the walkthrough. Never merged; deleted when the ticket completes.',
    states: (Object.keys(GROUP_SIGN_OFF_DEMO_STATES) as GroupSignOffDemoStateId[]).map((id) => ({
      id,
      ...GROUP_SIGN_OFF_DEMO_STATES[id],
      render: () => page(<GroupSignOffDemoShowcase id={id} />),
    })),
  },
]
