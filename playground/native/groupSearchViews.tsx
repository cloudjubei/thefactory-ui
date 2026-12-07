import { View } from 'react-native'
import { FAKE_GROUP_ID } from '../../src/fakeBackend/fixtures/projects'
import ProjectSearchView from '../../src/native/compound/search/ProjectSearchView'
import { GROUP_SEARCH_ROUTES } from '../scenes/groupSearchFixtures'
import { OnFixtures } from '../scenes/onFixtures'
import type { NativeView } from './views'

const noop = () => {}

export const GROUP_SEARCH_VIEWS: NativeView[] = [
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
