import { useState } from 'react'
import {
  GroupHomeConnected,
  GroupReferenceOnlyPanel,
  GroupReferenceOnlySettings,
  type GroupHomeProjectCard,
} from 'thefactory-ui/web'
import { FAKE_GROUP_ID, MEMBERS } from '../../src/fakeBackend/fixtures/projects'
import {
  REFERENCE_ONLY_NOT_SAVED,
  REFERENCE_ONLY_ROWS,
  REFERENCE_ONLY_SAVING_LABELS,
  REFERENCE_ONLY_SAVINGS,
  referenceOnlyRoutes,
  type ReferenceOnlySaving,
} from './groupReferenceOnlyFixtures'
import { OnFixtures } from './onFixtures'
import type { Scene } from '../showcase/types'

const noop = () => {}
const CARDS: GroupHomeProjectCard[] = MEMBERS.map(({ id, title }) => ({ id, title }))

function Switches({ saving }: { saving: ReferenceOnlySaving }) {
  const [routes] = useState(() => referenceOnlyRoutes(saving))
  return (
    <OnFixtures routes={routes}>
      <div className="p-4">
        <GroupReferenceOnlySettings groupId={FAKE_GROUP_ID} />
      </div>
    </OnFixtures>
  )
}

function Home() {
  const [routes] = useState(() => referenceOnlyRoutes('works'))
  return (
    <OnFixtures routes={routes}>
      <GroupHomeConnected
        groupId={FAKE_GROUP_ID}
        title="Overseer"
        typeTag="MAIN"
        projects={CARDS}
        onSelectProject={noop}
      />
    </OnFixtures>
  )
}

export const GROUP_REFERENCE_ONLY_SCENES: Scene[] = [
  {
    id: 'group-reference-only',
    title: 'Settings › Group › Projects',
    component: 'GroupReferenceOnlySettings',
    group: 'Settings',
    description:
      'Which of a group’s projects are reference only: agents read such a project but never change it in this group. Each project’s row in the group’s settings has its own switch, which changes at once and saves the group; a save that fails puts the switch back and names the project, with Try again. A small neutral chip marks a reference-only project on the group home and in the sidebar. The switches run the real hook over the fake backend’s group, Overseer Mobile seeded reference only.',
    states: [
      {
        id: 'works',
        title: 'Saving works',
        description: 'Flip a switch: it moves at once and stays, and the group holds it.',
        render: () => <Switches saving="works" />,
      },
      {
        id: 'fails',
        title: 'Saving fails',
        description:
          'Flip a switch: it moves at once, then goes back and the line says it was not saved for that project, with Try again.',
        render: () => <Switches saving="fails" />,
      },
      {
        id: 'not-saved',
        title: 'Not saved',
        description:
          'A save that failed, held still: the switch is back as it was, and the line names the project.',
        render: () => (
          <div className="p-4">
            <GroupReferenceOnlyPanel
              rows={REFERENCE_ONLY_ROWS}
              error={REFERENCE_ONLY_NOT_SAVED}
              onToggle={noop}
              onRetry={noop}
            />
          </div>
        ),
      },
      {
        id: 'group-home',
        title: 'On the group home',
        description: 'Overseer Mobile’s card carries the Reference only chip by its name.',
        render: () => <Home />,
      },
    ],
    controls: [
      {
        id: 'saving',
        label: 'Saving',
        kind: 'choice',
        options: REFERENCE_ONLY_SAVINGS.map((id) => ({
          id,
          label: REFERENCE_ONLY_SAVING_LABELS[id],
        })),
        default: 'works',
      },
    ],
    play: (values) => {
      const saving = (values.saving ?? 'works') as ReferenceOnlySaving
      return <Switches key={saving} saving={saving} />
    },
  },
]
