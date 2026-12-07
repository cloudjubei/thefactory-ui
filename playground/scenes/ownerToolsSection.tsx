import { useState, type ReactNode } from 'react'
import { OWNER_TOOLS_COPY, type OwnerToolsSide } from 'thefactory-ui/headless'
import { OwnerToolsPanel, OwnerToolsTab } from 'thefactory-ui/web'
import type { Scene } from '../showcase/types'
import {
  GROUP_TOOLS,
  GROUP_TOOLS_FILES,
  GROUP_TOOLS_RUNS,
  GROUP_TOOLS_STORIES,
  OPEN_FILE,
  PROJECT_TOOLS,
  PROJECT_TOOLS_FILES,
  PROJECT_TOOLS_RUNS,
  PROJECT_TOOLS_STORIES,
  TOOLS_REMOTE_URL,
} from './ownerToolsFixtures'

const noop = () => {}

/** The agent tool runner the host renders on the other side of the switch, as the tab is today. */
function AgentTools() {
  return (
    <div className="flex flex-1 items-center justify-center p-6 text-[12.5px] text-(--text-muted)">
      {OWNER_TOOLS_COPY.agentTools}: the tool runner the app shows today
    </div>
  )
}

function Frame({ children, width }: { children: ReactNode; width?: number }) {
  return (
    <div
      className="flex h-[640px] flex-col overflow-hidden rounded-lg border border-(--border-subtle) bg-(--surface-base)"
      style={width ? { width } : undefined}
    >
      {children}
    </div>
  )
}

type Owner = 'project' | 'group'

function ToolsTab({
  owner,
  hasTools = true,
  side: start = 'owner',
  remote = false,
  width,
}: {
  owner: Owner
  hasTools?: boolean
  side?: OwnerToolsSide
  remote?: boolean
  width?: number
}) {
  const [side, setSide] = useState<OwnerToolsSide>(start)
  const [path, setPath] = useState<string>(OPEN_FILE[owner].path)
  const file = path === OPEN_FILE[owner].path ? OPEN_FILE[owner] : undefined
  return (
    <Frame {...(width ? { width } : {})}>
      <OwnerToolsTab
        label={owner === 'group' ? GROUP_TOOLS : PROJECT_TOOLS}
        hasTools={hasTools}
        side={side}
        onSideChange={setSide}
        agentTools={<AgentTools />}
        owner={
          <OwnerToolsPanel
            files={owner === 'group' ? GROUP_TOOLS_FILES : PROJECT_TOOLS_FILES}
            filesLoaded
            selectedPath={path}
            onSelectFile={setPath}
            file={file}
            stories={owner === 'group' ? GROUP_TOOLS_STORIES : PROJECT_TOOLS_STORIES}
            runs={owner === 'group' ? GROUP_TOOLS_RUNS : PROJECT_TOOLS_RUNS}
            now={0}
            remoteUrl={remote ? TOOLS_REMOTE_URL : undefined}
            onOpenStory={noop}
            onSelectRun={noop}
            onOpenRemoteSettings={noop}
          />
        }
      />
    </Frame>
  )
}

export const OWNER_TOOLS_SECTION_SCENES: Scene[] = [
  {
    id: 'owner-tools-section',
    title: 'Tools tab: the owner’s tools and Agent tools',
    component: 'OwnerToolsTab, OwnerToolsPanel',
    group: 'Project',
    wide: true,
    kind: 'screen',
    description:
      'A project’s or a group’s Tools tab. Once the owner has tools, a switch on top picks between them (“Acme web Tools” / “Acme group tools”, with the wrench) and the Agent tools the tab shows today. The owner’s side: where the tools are kept (local, with the way to Settings, or the remote pushed to after each merge), their files to filter and browse with one open to read, and their stories and runs beside. With no tools the tab is the agent tools alone, as before.',
    states: [
      {
        id: 'project',
        title: 'Project tools',
        description:
          'Acme web’s tools: a file open, two stories, a run to sign off, one running and one done.',
        render: () => <ToolsTab owner="project" />,
      },
      {
        id: 'group',
        title: 'Group tools',
        description: 'Acme’s group tools: the shared sandbox script open, its story and runs.',
        render: () => <ToolsTab owner="group" />,
      },
      {
        id: 'project-remote',
        title: 'Project tools · remote connected',
        description: 'The title line names the remote main is pushed to after each merge.',
        render: () => <ToolsTab owner="project" remote />,
      },
      {
        id: 'narrow',
        title: 'Project tools · 885 px wide',
        description:
          'At about 885 px the stories and runs fold away behind “Stories and runs”, and the files column narrows, so the open file stays readable.',
        render: () => <ToolsTab owner="project" width={885} />,
      },
      {
        id: 'agent',
        title: 'Switched to Agent tools',
        description: 'The other side of the switch: the tab as it is today.',
        render: () => <ToolsTab owner="project" side="agent" />,
      },
      {
        id: 'none-project',
        title: 'No tools yet · project',
        description: 'Nothing saved in the tools yet: no switch, the agent tools alone.',
        render: () => <ToolsTab owner="project" hasTools={false} />,
      },
      {
        id: 'none-group',
        title: 'No tools yet · group',
        description: 'Nothing saved in the group’s tools yet: no switch, the agent tools alone.',
        render: () => <ToolsTab owner="group" hasTools={false} />,
      },
    ],
  },
]
