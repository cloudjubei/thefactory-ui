import { ScrollView, View } from 'react-native'
import { GroupSignOffDemoCard } from '../../src/native/compound/process/signoff/GroupSignOffDemo'
import {
  GROUP_SIGN_OFF_DEMO_NOW,
  GROUP_SIGN_OFF_DEMO_STATES,
  useGroupSignOffDemoShowcase,
  type GroupSignOffDemoStateId,
} from '../scenes/groupSignOffDemoFixtures'
import type { NativeView } from './views'

function Demo({ id }: { id: GroupSignOffDemoStateId }) {
  const { screen, ...actions } = useGroupSignOffDemoShowcase(id)
  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 24 }}>
      <View style={{ width: 390, maxWidth: '100%', padding: 12 }}>
        {screen ? (
          <GroupSignOffDemoCard screen={screen} now={GROUP_SIGN_OFF_DEMO_NOW} {...actions} />
        ) : null}
      </View>
    </ScrollView>
  )
}

/**
 * The demo for the recording on a phone, at `?view=group-sign-off-demo&state=`
 * one of the web scene's: ask, ask-one-repo, building, ready, change,
 * out-of-date, failed or stopped.
 */
export const GROUP_SIGN_OFF_DEMO_VIEWS: NativeView[] = [
  {
    id: 'group-sign-off-demo',
    title: 'Demo for the recording',
    render: (address) => {
      const asked = address.get('state') ?? 'ask'
      const id = (asked in GROUP_SIGN_OFF_DEMO_STATES ? asked : 'ask') as GroupSignOffDemoStateId
      return <Demo key={id} id={id} />
    },
  },
]
