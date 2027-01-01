import { useState, type ReactNode } from 'react'
import {
  GROUP_CONSTELLATION_DEFAULT_LAYOUT,
  GROUP_CONSTELLATION_LAYOUT_LABELS,
  GROUP_CONSTELLATION_LAYOUTS,
  type GroupConstellationLayout,
} from 'thefactory-ui/headless'
import { GroupHomeConnected, SegmentedControl, type GroupHomeProjectCard } from 'thefactory-ui/web'
import { FAKE_GROUP_ID, MEMBERS } from '../../src/fakeBackend/fixtures/projects'
import { FAKE_GROUP_CONSTELLATION } from '../../src/fakeBackend/fixtures/projectsGroups'
import { OnFixtures, type FixtureRoutes } from './onFixtures'
import type { Scene } from '../showcase/types'

const noop = () => {}
const PROJECTS: GroupHomeProjectCard[] = MEMBERS.map(({ id, title }) => ({ id, title }))

const MAP_PATH = '/api/v1/projects-groups/{id}/constellation'

const MAP_READING: FixtureRoutes = { [MAP_PATH]: () => new Promise(noop) }

const MAP_NOT_READ: FixtureRoutes = {
  [MAP_PATH]: () => {
    throw new Error('Not read.')
  },
}

const NO_EDGES: FixtureRoutes = {
  [MAP_PATH]: () => ({ ...FAKE_GROUP_CONSTELLATION, dependencies: [] }),
}

function Home({
  dependencies = GROUP_CONSTELLATION_DEFAULT_LAYOUT,
  projects = PROJECTS,
  routes,
}: {
  dependencies?: GroupConstellationLayout
  projects?: GroupHomeProjectCard[]
  routes?: FixtureRoutes
}) {
  return (
    <OnFixtures {...(routes ? { routes } : {})}>
      <GroupHomeConnected
        groupId={FAKE_GROUP_ID}
        title="Overseer"
        typeTag="MAIN"
        projects={projects}
        constellationLayout={dependencies}
        onSelectProject={noop}
      />
    </OnFixtures>
  )
}

function Board<T extends string>({
  options,
  labels,
  initial,
  label,
  board,
}: {
  options: readonly T[]
  labels: Record<T, string>
  initial: T
  label: string
  board: (choice: T) => ReactNode
}) {
  const [choice, setChoice] = useState(initial)
  return (
    <div className="flex flex-col gap-3">
      <SegmentedControl
        size="sm"
        ariaLabel={label}
        value={choice}
        onChange={(value) => setChoice(value as T)}
        options={options.map((id) => ({ value: id, label: labels[id] }))}
        className="w-fit"
      />
      {board(choice)}
    </div>
  )
}

export const GROUP_HOME_SCENES: Scene[] = [
  {
    id: 'group-home',
    title: 'Group home',
    component: 'GroupHomeConnected',
    group: 'Project',
    wide: true,
    kind: 'screen',
    description:
      'What a group opens on: its type, its name and how many projects it holds, its projects as plain cards that open the project, and how the projects depend on each other. Nothing else: what is running and what needs the person live on the group’s other tabs. It reads the real dependency hook over the fake backend’s fixtures. The page scrolls as a whole.',
    states: [
      {
        id: 'group',
        title: 'A group',
        description:
          'Six projects as cards, Overseer Mobile marked Reference only, then their dependency map.',
        render: () => <Home />,
      },
      {
        id: 'empty',
        title: 'No projects',
        description: 'A group with no projects says so, with no map.',
        render: () => <Home projects={[]} />,
      },
      {
        id: 'map-reading',
        title: 'Map still reading',
        description:
          'The projects show at once; the map’s place says it is reading until it comes back.',
        render: () => <Home routes={MAP_READING} />,
      },
      {
        id: 'map-not-read',
        title: 'Map not read',
        description: 'The dependencies could not be read: it says so, and the projects stay.',
        render: () => <Home routes={MAP_NOT_READ} />,
      },
    ],
    controls: [
      {
        id: 'dependencies',
        label: 'Dependencies',
        kind: 'choice',
        options: GROUP_CONSTELLATION_LAYOUTS.map((id) => ({
          id,
          label: GROUP_CONSTELLATION_LAYOUT_LABELS[id],
        })),
        default: GROUP_CONSTELLATION_DEFAULT_LAYOUT,
      },
    ],
    play: (values) => (
      <Home
        dependencies={
          (values.dependencies ?? GROUP_CONSTELLATION_DEFAULT_LAYOUT) as GroupConstellationLayout
        }
      />
    ),
  },
  {
    id: 'group-dependencies',
    title: 'Group dependencies',
    component: 'GroupConstellation',
    group: 'Project',
    wide: true,
    description:
      'The cross-repo graph of a group, from the backend’s constellation of its members. A box or chip opens the project. A dashed line is a dependency only while developing. Layers ships; Ring and List are on the board.',
    states: [
      {
        id: 'choose-layout',
        title: 'Pick a layout',
        description: 'The three drawings on one board, with the switch above them.',
        render: () => (
          <Board
            options={GROUP_CONSTELLATION_LAYOUTS}
            labels={GROUP_CONSTELLATION_LAYOUT_LABELS}
            initial={GROUP_CONSTELLATION_DEFAULT_LAYOUT}
            label="Dependencies"
            board={(dependencies) => <Home key={dependencies} dependencies={dependencies} />}
          />
        ),
      },
      {
        id: 'none',
        title: 'No dependencies',
        description: 'Members that do not depend on each other: it says so, with no empty map.',
        render: () => <Home routes={NO_EDGES} />,
      },
    ],
  },
]
