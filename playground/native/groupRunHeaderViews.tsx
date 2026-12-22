import { useState } from 'react'
import { ScrollView, View } from 'react-native'
import { processGroupCanRevive, processGroupRevivedShown } from 'thefactory-ui/headless'
import { ProcessGroupRunHeader } from '../../src/native/compound/process/ProcessGroupPipeline'
import ProcessGroupRunChatButton from '../../src/native/compound/process/ProcessGroupRunChatButton'
import {
  GROUP_RUN_HEADER_NOW,
  GROUP_RUN_HEADER_STATES,
  type GroupRunHeaderStateId,
} from '../scenes/groupRunHeaderFixtures'
import { OnFixtures } from '../scenes/onFixtures'
import type { NativeView } from './views'

const noop = () => undefined

function Header({ id }: { id: GroupRunHeaderStateId }) {
  const [group, setGroup] = useState(GROUP_RUN_HEADER_STATES[id].group)
  const ended = ['succeeded', 'failed', 'cancelled'].includes(group.status)
  return (
    <OnFixtures>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 24 }}>
        <View style={{ width: 390, maxWidth: '100%' }}>
          <ProcessGroupRunHeader
            group={group}
            now={GROUP_RUN_HEADER_NOW}
            {...(processGroupCanRevive(group)
              ? { onRevive: () => setGroup(processGroupRevivedShown(group)) }
              : {})}
            chat={<ProcessGroupRunChatButton onOpen={noop} />}
            {...(ended ? { onDelete: noop } : { onStop: noop })}
          />
        </View>
      </ScrollView>
    </OnFixtures>
  )
}

/**
 * A group run's header on a phone, at `?view=group-run-header&state=` one of
 * the web scene's: running, stopped, revived or stopped-by-a-run.
 */
export const GROUP_RUN_HEADER_VIEWS: NativeView[] = [
  {
    id: 'group-run-header',
    title: 'Group run header: Revive',
    render: (address) => {
      const asked = address.get('state') ?? 'stopped'
      const id = (asked in GROUP_RUN_HEADER_STATES ? asked : 'stopped') as GroupRunHeaderStateId
      return <Header key={id} id={id} />
    },
  },
]
