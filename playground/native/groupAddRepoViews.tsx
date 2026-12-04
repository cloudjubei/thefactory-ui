import { ScrollView, View } from 'react-native'
import { runProposalAskView } from '../../src/headless/utils/toolAskCard'
import ToolAskCard from '../../src/native/compound/chat/ToolAskCard'
import {
  GROUP_ADD_REPO_ARGS,
  GROUP_ADD_REPO_STATES,
  groupAddRepoView,
  type GroupAddRepoStateId,
} from '../scenes/groupAddRepoFixtures'
import type { NativeView } from './views'

const noop = () => {}

function Card({ id }: { id: GroupAddRepoStateId }) {
  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 24 }}>
      <View style={{ width: 390, maxWidth: '100%', padding: 12 }}>
        <ToolAskCard
          view={runProposalAskView(groupAddRepoView(id), GROUP_ADD_REPO_ARGS)}
          busy={false}
          onApprove={noop}
          onDeny={noop}
          onLater={noop}
        />
      </View>
    </ScrollView>
  )
}

/** Adding a repo to a group run on a phone, at `?view=group-add-repo&state=member|joining`. */
export const GROUP_ADD_REPO_VIEWS: NativeView[] = [
  {
    id: 'group-add-repo',
    title: 'Group run — add a repo (?state=member|joining)',
    render: (address) => {
      const asked = address.get('state') ?? 'member'
      const id = (asked in GROUP_ADD_REPO_STATES ? asked : 'member') as GroupAddRepoStateId
      return <Card key={id} id={id} />
    },
  },
]
