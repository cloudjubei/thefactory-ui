import { useState } from 'react'
import { Text, View } from 'react-native'
import { FAKE_GROUP_ID, MEMBERS } from '../../src/fakeBackend/fixtures/projects'
import GroupMemberSwitch from '../../src/native/compound/groupMemberTabs/GroupMemberSwitch'
import GroupMemberTabList from '../../src/native/compound/groupMemberTabs/GroupMemberTabList'
import ProjectSearchView from '../../src/native/compound/search/ProjectSearchView'
import { GROUP_SEARCH_ROUTES, GROUP_TAB_ROWS } from '../scenes/groupMemberTabs'
import { OnFixtures } from '../scenes/onFixtures'
import type { NativeView } from './views'

const noop = () => {}
const titleOf = (id: string) => MEMBERS.find((m) => m.id === id)?.title ?? id

function Switching() {
  const [shown, setShown] = useState<string | undefined>(MEMBERS[1]?.id)
  if (!shown) return <GroupMemberTabList rows={GROUP_TAB_ROWS.git} loaded onOpen={setShown} />
  return (
    <View>
      <GroupMemberSwitch members={MEMBERS} projectId={shown} onChange={setShown} />
      <Text style={{ padding: 16 }}>{titleOf(shown)}’s own Git tab, inside the group.</Text>
    </View>
  )
}

export const GROUP_MEMBER_TAB_VIEWS: NativeView[] = [
  {
    id: 'group-member-tabs-git',
    title: 'Group Git: branch and changes per member',
    render: () => <GroupMemberTabList rows={GROUP_TAB_ROWS.git} loaded onOpen={noop} />,
  },
  {
    id: 'group-member-tabs-files',
    title: 'Group Files: the top of each member',
    render: () => <GroupMemberTabList rows={GROUP_TAB_ROWS.files} loaded onOpen={noop} />,
  },
  {
    id: 'group-member-tabs-knowledge',
    title: 'Group Knowledge: what each member is for',
    render: () => <GroupMemberTabList rows={GROUP_TAB_ROWS.knowledge} loaded onOpen={noop} />,
  },
  {
    id: 'group-member-tabs-switch',
    title: 'A member’s tab inside the group, with the member switch',
    render: () => <Switching />,
  },
  {
    id: 'group-member-tabs-failed',
    title: 'Group tab: could not read the members',
    render: () => (
      <GroupMemberTabList
        rows={[]}
        loaded
        error="Couldn’t read the group’s projects."
        onRetry={noop}
        onOpen={noop}
      />
    ),
  },
  {
    id: 'group-search',
    title: 'Group search across the members',
    render: () => (
      <OnFixtures routes={GROUP_SEARCH_ROUTES}>
        <View style={{ height: 560 }}>
          <ProjectSearchView
            scope={{ kind: 'group', groupId: FAKE_GROUP_ID }}
            onOpenResource={noop}
            onOpenFile={noop}
          />
        </View>
      </OnFixtures>
    ),
  },
]
