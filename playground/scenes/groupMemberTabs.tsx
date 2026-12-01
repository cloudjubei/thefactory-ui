import { useState } from 'react'
import { MemoryRouter } from 'react-router-dom'
import {
  groupFilesRows,
  groupGitRows,
  groupKnowledgeRows,
  type GroupMemberTabRow,
} from 'thefactory-ui/headless'
import { GroupMemberSwitch, GroupMemberTabList, ProjectSearchView } from 'thefactory-ui/web'
import {
  fakeGroupFiles,
  fakeGroupGitStatus,
  fakeGroupKnowledge,
  fakeGroupSearch,
} from '../../src/fakeBackend/fixtures/groupMemberReads'
import { FAKE_GROUP_ID, MEMBERS } from '../../src/fakeBackend/fixtures/projects'
import { OnFixtures, type FixtureRoutes } from './onFixtures'
import type { Scene } from '../showcase/types'

const noop = () => {}
const titleOf = (id: string) => MEMBERS.find((m) => m.id === id)?.title ?? id

/** The members as each tab lists them, from the fake backend's group reads. */
export const GROUP_TAB_ROWS: Record<'files' | 'git' | 'knowledge', GroupMemberTabRow[]> = {
  files: groupFilesRows(fakeGroupFiles(FAKE_GROUP_ID)?.members ?? [], titleOf),
  git: groupGitRows(fakeGroupGitStatus(FAKE_GROUP_ID)?.members ?? [], titleOf),
  knowledge: groupKnowledgeRows(fakeGroupKnowledge(FAKE_GROUP_ID)?.members ?? [], titleOf),
}

/** The group search the fake backend answers, for a scene on the real search hook. */
export const GROUP_SEARCH_ROUTES: FixtureRoutes = {
  'POST /api/v1/groups/{groupId}/files/search': ({ groupId }, _, body) =>
    fakeGroupSearch(groupId ?? '', String((body as { query?: unknown })?.query ?? '')),
}

function List({ rows }: { rows: GroupMemberTabRow[] }) {
  return (
    <div className="w-full max-w-[760px]">
      <GroupMemberTabList rows={rows} loaded onOpen={noop} />
    </div>
  )
}

function Switching() {
  const [shown, setShown] = useState<string | undefined>(MEMBERS[1]?.id)
  return (
    <div className="flex w-full max-w-[900px] flex-col rounded-lg border border-(--border-subtle)">
      {shown ? (
        <>
          <GroupMemberSwitch members={MEMBERS} projectId={shown} onChange={setShown} />
          <p className="p-6 text-sm text-(--text-secondary)">
            {titleOf(shown)}’s own Git tab, inside the group.
          </p>
        </>
      ) : (
        <GroupMemberTabList rows={GROUP_TAB_ROWS.git} loaded onOpen={setShown} />
      )}
    </div>
  )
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

export const GROUP_MEMBER_TAB_SCENES: Scene[] = [
  {
    id: 'group-member-tabs',
    title: 'Group Files, Git and Knowledge',
    component: 'GroupMemberTabList, GroupMemberSwitch',
    group: 'Project',
    description:
      'A group has the Files, Git and Knowledge tabs a project has. Each lists the members with one line about it in that tab; a row opens the member’s own tab inside the group, and the switch above it hops between members or back to all of them.',
    states: [
      {
        id: 'git',
        title: 'Git: branch and changes per member',
        description:
          'Changes ask to be looked at; a member mid-merge says so; one with no checkout here is greyed.',
        render: () => <List rows={GROUP_TAB_ROWS.git} />,
      },
      {
        id: 'files',
        title: 'Files: what is at the top of each member',
        render: () => <List rows={GROUP_TAB_ROWS.files} />,
      },
      {
        id: 'knowledge',
        title: 'Knowledge: what each member is for',
        render: () => <List rows={GROUP_TAB_ROWS.knowledge} />,
      },
      {
        id: 'switch',
        title: 'A member’s tab inside the group, with the member switch',
        description: 'Pick another member, or All to go back to the list.',
        render: () => <Switching />,
      },
      {
        id: 'loading',
        title: 'Reading the members',
        render: () => <GroupMemberTabList rows={[]} loaded={false} onOpen={noop} />,
      },
      {
        id: 'failed',
        title: 'Could not read the members',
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
        id: 'empty',
        title: 'A group with no projects',
        render: () => <GroupMemberTabList rows={[]} loaded onOpen={noop} />,
      },
    ],
  },
  {
    id: 'group-search',
    title: 'Group search',
    component: 'ProjectSearchView',
    group: 'Project',
    description:
      'A group’s Search tab searches all its projects at once. Each result names its project; the switch shows one project’s results alone, with how many each has, and a project that could not be searched is named under the box.',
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
