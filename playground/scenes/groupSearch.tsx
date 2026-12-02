import { MemoryRouter } from 'react-router-dom'
import { ProjectSearchView } from 'thefactory-ui/web'
import { fakeGroupSearch } from '../../src/fakeBackend/fixtures/groupMemberReads'
import { FAKE_GROUP_ID } from '../../src/fakeBackend/fixtures/projects'
import { OnFixtures, type FixtureRoutes } from './onFixtures'
import type { Scene } from '../showcase/types'

const noop = () => {}

/** The group search the fake backend answers, for a scene on the real search hook. */
export const GROUP_SEARCH_ROUTES: FixtureRoutes = {
  'POST /api/v1/groups/{groupId}/files/search': ({ groupId }, _, body) =>
    fakeGroupSearch(groupId ?? '', String((body as { query?: unknown })?.query ?? '')),
}

function GroupSearch({ query }: { query: string }) {
  return (
    <OnFixtures routes={GROUP_SEARCH_ROUTES}>
      <MemoryRouter initialEntries={[query ? `/?q=${encodeURIComponent(query)}` : '/']}>
        <div className="h-[560px] w-full max-w-[900px] rounded-lg border border-(--border-subtle)">
          <ProjectSearchView
            scope={{ kind: 'group', groupId: FAKE_GROUP_ID }}
            onOpenResource={noop}
          />
        </div>
      </MemoryRouter>
    </OnFixtures>
  )
}

export const GROUP_SEARCH_SCENES: Scene[] = [
  {
    id: 'group-search',
    title: 'Group search',
    component: 'ProjectSearchView',
    group: 'Project',
    description:
      'A group’s Search tab searches all its projects at once. Each result names its project; the switch shows one project’s results alone, with how many each has, and a project that could not be searched is named under the box. A result opens the file in its project’s own Files tab.',
    states: [
      {
        id: 'results',
        title: 'Results across the members',
        render: () => <GroupSearch query="group" />,
      },
      {
        id: 'idle',
        title: 'Nothing typed yet',
        render: () => <GroupSearch query="" />,
      },
      {
        id: 'nothing',
        title: 'Nothing matches',
        render: () => <GroupSearch query="zzzz" />,
      },
    ],
  },
]
