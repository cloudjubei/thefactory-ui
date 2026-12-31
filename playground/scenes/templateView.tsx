import { useState } from 'react'
import {
  DEFAULT_APP_SETTINGS,
  inkBadgeLook,
  projectShowsShellTab,
  SHELL_TAB_DEFS,
  shellTabForProject,
  shellTabIndicator,
  templateRunNotification,
  type ProjectView,
  type ShellTabKey,
} from 'thefactory-ui/headless'
import {
  NavIndicator,
  ProjectFullViewSettingPanel,
  ProjectTemplateField,
  ProjectViewSwitch,
} from 'thefactory-ui/web'
import {
  FAKE_TEMPLATE_PROJECT,
  fakeTemplateCounts,
  type FakeTemplateMoment,
} from '../../src/testing/templateView'
import type { Scene } from '../showcase/types'

const LOOK = inkBadgeLook(DEFAULT_APP_SETTINGS.userPreferences)
const BADGE_COLORS = DEFAULT_APP_SETTINGS.notifications.badgeColors
const { metadata } = FAKE_TEMPLATE_PROJECT

/** The sidebar of an open template: the switch at the very top, then the tabs its view shows. */
function TemplateSidebar({
  start,
  moment,
  collapsed = false,
}: {
  start: ProjectView
  moment: FakeTemplateMoment
  collapsed?: boolean
}) {
  const [view, setView] = useState(start)
  const [tab, setTab] = useState<ShellTabKey>('app')
  const counts = fakeTemplateCounts(moment, view)
  const pick = (next: ProjectView) => {
    setView(next)
    setTab(shellTabForProject(tab, metadata, next))
  }
  return (
    <div
      className="flex flex-col border border-(--border-subtle) bg-(--surface-base) pb-3"
      style={{ width: collapsed ? 64 : 248 }}
    >
      <ProjectViewSwitch view={view} onChange={pick} collapsed={collapsed} />
      {collapsed ? null : (
        <div className="px-3 pt-3 pb-2 text-sm font-semibold">{FAKE_TEMPLATE_PROJECT.title}</div>
      )}
      {SHELL_TAB_DEFS.filter(({ key }) => projectShowsShellTab(key, metadata, view)).map(
        ({ key, label }) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            aria-current={key === tab ? 'true' : undefined}
            className="relative flex w-full items-center gap-2 px-3 py-2 text-left text-sm"
            style={{
              background: key === tab ? 'var(--color-brand-50)' : 'transparent',
              color: key === tab ? 'var(--color-brand-700)' : 'inherit',
            }}
          >
            <span className="flex-1 truncate">{collapsed ? label.slice(0, 3) : label}</span>
            <NavIndicator
              indicator={shellTabIndicator(key, counts, { viewing: key === tab })}
              badgeColors={BADGE_COLORS}
              look={LOOK}
              collapsed={collapsed}
            />
          </button>
        ),
      )}
    </div>
  )
}

function TemplateField({ start }: { start: Record<string, unknown> }) {
  const [value, setValue] = useState(start)
  return (
    <div className="w-full max-w-[560px] rounded-lg border border-(--border-subtle) bg-(--surface-raised) p-4">
      <ProjectTemplateField metadata={value} onChange={setValue} />
    </div>
  )
}

function FullView({ start }: { start: boolean }) {
  const [full, setFull] = useState(start)
  return <ProjectFullViewSettingPanel full={full} onChange={setFull} />
}

function Notices() {
  const moments = ['needs-you', 'stopped', 'finished'] as const
  return (
    <div className="flex w-80 flex-col gap-3">
      {moments.map((moment) => {
        const { title, body } = templateRunNotification('run', moment, FAKE_TEMPLATE_PROJECT)
        return (
          <div
            key={moment}
            className="rounded-lg border border-(--border-default) bg-(--surface-raised) p-3"
          >
            <div className="text-sm font-semibold">{title}</div>
            <div className="text-sm text-(--text-secondary)">{body}</div>
          </div>
        )
      })}
    </div>
  )
}

export const TEMPLATE_VIEW_SCENES: Scene[] = [
  {
    id: 'template-view',
    title: 'Dev and Template view',
    component: 'ProjectViewSwitch · projectShowsShellTab · shellTabIndicator',
    group: 'Project',
    description:
      'The developer of a template switches at the very top of the sidebar between everything (Dev) and what its user sees (Template). Template shows only the tabs the developer picked, and what its runs would show on Processes shows on App. A project made from a template starts in Template, without the switch.',
    states: [
      {
        id: 'dev',
        title: 'Dev — needs you',
        description: 'Every tab, the run waiting on Processes.',
        render: () => <TemplateSidebar start="dev" moment="needs-you" />,
      },
      {
        id: 'needs-you',
        title: 'Template — needs you',
        description: 'The same moment: the count is on App, also while App is open.',
        render: () => <TemplateSidebar start="template" moment="needs-you" />,
      },
      {
        id: 'working',
        title: 'Template — working',
        render: () => <TemplateSidebar start="template" moment="working" />,
      },
      {
        id: 'failed',
        title: 'Template — something went wrong',
        render: () => <TemplateSidebar start="template" moment="failed" />,
      },
      {
        id: 'collapsed',
        title: 'Collapsed sidebar',
        description: 'The two options stacked as icons, named in their tooltips.',
        render: () => <TemplateSidebar start="template" moment="needs-you" collapsed />,
      },
      {
        id: 'notices',
        title: 'Notifications in the Template view',
        description: 'About the project, never a run; a press opens its App.',
        render: () => <Notices />,
      },
    ],
  },
  {
    id: 'project-template-field',
    title: 'This project is a template',
    component: 'ProjectTemplateField',
    group: 'Project',
    description:
      'In the project editor: whether the project is a template and, when it is, the tabs people get in a project made from it. App and Settings are ticked and cannot be taken off.',
    states: [
      { id: 'off', title: 'Not a template', render: () => <TemplateField start={{}} /> },
      {
        id: 'on',
        title: 'A template, no tabs picked yet',
        description: 'App, Chat and Settings to start with.',
        render: () => <TemplateField start={{ isTemplate: true }} />,
      },
      {
        id: 'picked',
        title: 'Tabs picked',
        render: () => (
          <TemplateField start={{ isTemplate: true, templateTabs: ['files', 'notes', 'chat'] }} />
        ),
      },
    ],
  },
  {
    id: 'project-full-view',
    title: 'Full view',
    component: 'ProjectFullViewSetting',
    group: 'Settings',
    description:
      'In the Settings of a project made from a template: on shows everything, as Dev does for the template’s developer. Kept on this device.',
    states: [
      { id: 'off', title: 'Off', render: () => <FullView start={false} /> },
      { id: 'on', title: 'On', render: () => <FullView start /> },
    ],
  },
]
