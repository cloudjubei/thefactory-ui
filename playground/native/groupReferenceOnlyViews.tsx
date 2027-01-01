import { useState } from 'react'
import { ScrollView, View } from 'react-native'
import GroupHomeConnected from '../../src/native/compound/GroupHomeConnected'
import GroupReferenceOnlySettings, {
  GroupReferenceOnlyPanel,
} from '../../src/native/compound/settings/GroupReferenceOnlySettings'
import { FAKE_GROUP_ID, MEMBERS } from '../../src/fakeBackend/fixtures/projects'
import {
  REFERENCE_ONLY_NOT_SAVED,
  REFERENCE_ONLY_ROWS,
  referenceOnlyRoutes,
  type ReferenceOnlySaving,
} from '../scenes/groupReferenceOnlyFixtures'
import { OnFixtures } from '../scenes/onFixtures'
import type { NativeView } from './views'

const noop = () => {}

function Switches({ saving }: { saving: ReferenceOnlySaving }) {
  const [routes] = useState(() => referenceOnlyRoutes(saving))
  return (
    <OnFixtures routes={routes}>
      <View style={{ width: 390, maxWidth: '100%', padding: 16 }}>
        <GroupReferenceOnlySettings groupId={FAKE_GROUP_ID} />
      </View>
    </OnFixtures>
  )
}

function Home() {
  const [routes] = useState(() => referenceOnlyRoutes('works'))
  return (
    <OnFixtures routes={routes}>
      <ScrollView style={{ width: 390, maxWidth: '100%' }}>
        <GroupHomeConnected
          groupId={FAKE_GROUP_ID}
          title="Overseer"
          typeTag="MAIN"
          projects={MEMBERS.map(({ id, title }) => ({ id, title }))}
          onSelectProject={noop}
        />
      </ScrollView>
    </OnFixtures>
  )
}

/**
 * Which of a group's projects are reference only, on a phone. `?state=works`
 * flips a switch and keeps it; `fails` flips it, then puts it back and names
 * the project with Try again; `not-saved` holds that line still; `group-home`
 * shows the Reference only chip on Overseer Mobile's card.
 */
export const GROUP_REFERENCE_ONLY_VIEWS: NativeView[] = [
  {
    id: 'group-reference-only',
    title: 'Settings › Group › Projects',
    render: (address) => {
      const state = address.get('state') ?? 'works'
      if (state === 'group-home') return <Home />
      if (state === 'not-saved') {
        return (
          <View style={{ width: 390, maxWidth: '100%', padding: 16 }}>
            <GroupReferenceOnlyPanel
              rows={REFERENCE_ONLY_ROWS}
              error={REFERENCE_ONLY_NOT_SAVED}
              onToggle={noop}
              onRetry={noop}
            />
          </View>
        )
      }
      const saving: ReferenceOnlySaving = state === 'fails' ? 'fails' : 'works'
      return <Switches key={saving} saving={saving} />
    },
  },
]
