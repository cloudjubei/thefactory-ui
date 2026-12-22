import { useState } from 'react'
import { processGroupCanRevive, processGroupRevivedShown } from 'thefactory-ui/headless'
import { ProcessGroupRunHeader } from '../../src/web/compound/process/ProcessGroupPipeline'
import RunChatButton from '../../src/web/compound/process/RunChatButton'
import type { Scene, SceneState } from '../showcase/types'
import {
  GROUP_RUN_HEADER_NOW,
  GROUP_RUN_HEADER_STATES,
  type GroupRunHeaderStateId,
} from './groupRunHeaderFixtures'
import { OnFixtures } from './onFixtures'

const noop = () => undefined

/** A group run's header in one state; Revive shows the run going again at once. */
function Header({ id, width = 720 }: { id: GroupRunHeaderStateId; width?: number }) {
  const [group, setGroup] = useState(GROUP_RUN_HEADER_STATES[id].group)
  const ended = ['succeeded', 'failed', 'cancelled'].includes(group.status)
  return (
    <OnFixtures>
      <div
        className="overflow-hidden rounded-lg border border-(--border-subtle)"
        style={{ width, maxWidth: '100%' }}
      >
        <ProcessGroupRunHeader
          group={group}
          now={GROUP_RUN_HEADER_NOW}
          {...(processGroupCanRevive(group)
            ? { onRevive: () => setGroup(processGroupRevivedShown(group)) }
            : {})}
          chat={<RunChatButton onOpen={noop} unread={false} />}
          {...(ended ? {} : { onStop: noop })}
          menu={[]}
        />
      </div>
    </OnFixtures>
  )
}

const states: SceneState[] = [
  ...(Object.keys(GROUP_RUN_HEADER_STATES) as GroupRunHeaderStateId[]).map((id) => ({
    id,
    title: GROUP_RUN_HEADER_STATES[id].title,
    description: GROUP_RUN_HEADER_STATES[id].description,
    render: () => (
      <div className="p-4">
        <Header id={id} />
      </div>
    ),
  })),
  {
    id: 'stopped-phone',
    title: 'Stopped, on a phone',
    description: 'The small-screen width: the mobile app’s native header follows this.',
    render: () => (
      <div className="p-4">
        <Header id="stopped" width={390} />
      </div>
    ),
  },
]

export const GROUP_RUN_HEADER_SCENES: Scene[] = [
  {
    id: 'group-run-header',
    title: 'Group run header: Revive',
    component: 'ProcessGroupRunHeader',
    group: 'Process',
    description:
      'Every stopped group run offers Revive in its header, on the web and the phone, the one place it is offered; shown going again at once. Not on a group run another run’s step started.',
    states,
  },
]
