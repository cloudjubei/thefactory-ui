import { useMemo, useState, type ReactNode } from 'react'
import type { ProcessRun } from 'thefactory-tools/types'
import {
  GROUP_STORY_LIST_FILTER_DEFAULT,
  ProjectsContext,
  processRunAttentionSections,
  processRunHome,
  type GroupStoryListFilter,
} from 'thefactory-ui/headless'
import {
  DependencyBulletBase,
  GroupStoriesList,
  ProjectName,
  GroupStoryPage,
  GroupToolsStoriesSection,
  RunSection,
  ToolsStoryList,
} from 'thefactory-ui/web'
import type { Scene } from '../showcase/types'
import {
  ACME_WEB,
  ALL_PROJECTS,
  GROUP_STORY_WITH_TOOLS,
  GROUP_TOOLS,
  GROUP_TOOLS_RUNS,
  GROUP_TOOLS_STORIES,
  PROJECT_RUNS,
  PROJECT_TOOLS,
  PROJECT_TOOLS_STORIES,
  TOOLS_REF_FEATURE,
  TOOLS_REF_STORY,
  projectsValue,
} from './ownerToolsFixtures'

const noop = () => {}
const asyncNoop = async () => {}

function Projects({ children }: { children: ReactNode }) {
  const value = useMemo(() => projectsValue(), [])
  return <ProjectsContext.Provider value={value}>{children}</ProjectsContext.Provider>
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex min-w-0 max-w-[420px] flex-col gap-2 rounded-lg border border-(--border-subtle) bg-(--surface-base) p-3">
      <span className="text-[10px] font-semibold uppercase tracking-wider text-(--text-muted)">
        {title}
      </span>
      {children}
    </section>
  )
}

/** A run list as the Processes tab draws it, each run naming its home when it is not the list's own. */
function Runs({
  runs,
  home,
}: {
  runs: readonly ProcessRun[]
  home: (run: ProcessRun) => ReturnType<typeof processRunHome>
}) {
  const sections = useMemo(() => processRunAttentionSections(runs, 0), [runs])
  return (
    <div className="flex flex-col gap-2">
      {sections.map((section) => (
        <RunSection
          key={section.id}
          section={section}
          badgeColor="red"
          now={0}
          stopNow={0}
          chatNews={new Map()}
          selectedRunId={undefined}
          onSelectRun={noop}
          homeOf={home}
        />
      ))}
    </div>
  )
}

const projectHome = (run: ProcessRun) => processRunHome(run, ACME_WEB.id, ALL_PROJECTS)
const groupHome = () => ({ label: GROUP_TOOLS, tools: true })

function GroupList() {
  const [filter, setFilter] = useState<GroupStoryListFilter>(GROUP_STORY_LIST_FILTER_DEFAULT)
  return (
    <div className="flex flex-col rounded-lg border border-(--border-subtle) bg-(--surface-base)">
      <GroupStoriesList
        stories={[GROUP_STORY_WITH_TOOLS]}
        filter={filter}
        onFilterChange={(change) => setFilter((f) => ({ ...f, ...change }))}
        loading={false}
        onOpenStory={noop}
        onRun={noop}
        onOpenRun={noop}
        onNew={noop}
      />
      <GroupToolsStoriesSection
        label={GROUP_TOOLS}
        stories={GROUP_TOOLS_STORIES}
        onOpenStory={noop}
      />
    </div>
  )
}

/** A tools run's story refs and names, as its header, its Story section and its leg rows show them. */
function Refs() {
  return (
    <Projects>
      <Panel title="A tools run · story refs and names">
        <div className="flex flex-wrap items-center gap-2">
          <DependencyBulletBase
            resolved={{
              kind: 'story',
              display: '1',
              storyId: 't1',
              story: TOOLS_REF_STORY,
              projectId: 'acme-web-tools',
              project: PROJECT_TOOLS,
              tools: true,
            }}
          />
          <DependencyBulletBase
            resolved={{
              kind: 'feature',
              display: '1.1',
              storyId: 't1',
              featureId: 'f1',
              feature: TOOLS_REF_FEATURE,
              projectId: 'acme-web-tools',
              project: PROJECT_TOOLS,
              tools: true,
            }}
          />
          <DependencyBulletBase
            resolved={{ kind: 'missing', display: '?', project: PROJECT_TOOLS, tools: true }}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2 text-[12px] text-(--text-secondary)">
          Feature request <ProjectName projectId="acme-api" /> →{' '}
          <ProjectName projectId="group-acme-tools" />
        </div>
      </Panel>
    </Projects>
  )
}

export const OWNER_TOOLS_LABEL_SCENES: Scene[] = [
  {
    id: 'owner-tools-label',
    title: 'Tools stories and runs inside their owner',
    component: 'ProjectChip (tools), RunSection, ToolsStoryList, GroupStoryPage, GroupStoriesList',
    group: 'Project',
    kind: 'component',
    description:
      'The tools’ stories and runs sit in their owner’s lists, each wearing the project chip a run from another project wears, with the wrench: “Acme web Tools” in Acme web’s lists, “Acme group tools” in Acme’s. A group story’s part for the group tools is titled by that chip.',
    states: [
      {
        id: 'refs',
        title: 'Tools story refs',
        description:
          'A story, a feature and a story not found of a tools project: the tools chip with the wrench and the number, never the tools project’s id. Names of projects shown raw elsewhere go through the same helper.',
        render: () => <Refs />,
      },
      {
        id: 'project-runs',
        title: 'Project Processes',
        description: 'Acme web’s runs with its tools’ runs among them, each tools run chipped.',
        render: () => (
          <Panel title="Acme web · Processes">
            <Runs runs={PROJECT_RUNS} home={projectHome} />
          </Panel>
        ),
      },
      {
        id: 'project-stories',
        title: 'Project stories',
        description:
          'Acme web’s tools stories as its Home lists them: status, title, the chip, features done.',
        render: () => (
          <Panel title="Acme web · Home · tools stories">
            <ToolsStoryList
              stories={PROJECT_TOOLS_STORIES}
              label={PROJECT_TOOLS}
              onOpenStory={noop}
            />
          </Panel>
        ),
      },
      {
        id: 'group-runs',
        title: 'Group Processes',
        description: 'The group tools’ runs under the group runs, each chipped.',
        render: () => (
          <Panel title="Acme · Processes · group tools runs">
            <Runs runs={GROUP_TOOLS_RUNS} home={groupHome} />
          </Panel>
        ),
      },
      {
        id: 'group-stories',
        title: 'Group Stories',
        description:
          'The group stories, with the parts row naming the group tools with the wrench, then the group tools’ own stories under them, chipped.',
        render: () => (
          <Projects>
            <GroupList />
          </Projects>
        ),
      },
      {
        id: 'group-parts',
        title: 'Group story parts',
        description: 'A group story’s part for the group tools is titled by the tools chip.',
        render: () => (
          <Projects>
            <GroupStoryPage
              story={GROUP_STORY_WITH_TOOLS}
              onRun={noop}
              onOpenRun={noop}
              onOpenLegRun={noop}
              onEdit={noop}
              onDelete={asyncNoop}
              onOpenPartStory={noop}
              onOpenChat={noop}
            />
          </Projects>
        ),
      },
    ],
  },
]
