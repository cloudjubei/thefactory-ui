import { useState } from 'react'
import { toolsRemoteNext, type ToolsRemoteView } from 'thefactory-ui/headless'
import { ToolsRemoteSection } from 'thefactory-ui/web'
import type { Scene } from '../showcase/types'
import {
  GROUP_TOOLS,
  PROJECT_TOOLS,
  TOOLS_BAD_URL,
  TOOLS_REFUSED,
  TOOLS_REMOTE_URL,
  COLD_GROUP_SECTIONS,
  LATE_SECTIONS,
  LOADING_HEIGHT,
  useLateSectionHeight,
  type LateSectionProps,
} from './ownerToolsFixtures'

function LateSection(section: LateSectionProps) {
  const height = useLateSectionHeight(section)
  return (
    <div
      className="rounded-lg border border-dashed border-(--border-subtle) p-4 text-[12.5px] text-(--text-muted)"
      style={{ height: height ?? LOADING_HEIGHT }}
    >
      {height !== undefined ? section.name : `${section.name} · loading…`}
    </div>
  )
}

/** The section as Settings shows it, driven by the same steps the app takes; nothing is sent. */
function RemoteSettings({
  label,
  start,
  focus = false,
  sections = LATE_SECTIONS,
}: {
  label: string
  start: ToolsRemoteView
  focus?: boolean
  sections?: LateSectionProps[]
}) {
  const [view, setView] = useState<ToolsRemoteView>(start)
  return (
    <div className="w-full max-w-[640px] p-2">
      {focus ? (
        <div className="mb-6 flex flex-col gap-4">
          {sections.map((section) => (
            <LateSection key={section.name} {...section} />
          ))}
        </div>
      ) : null}
      <ToolsRemoteSection
        label={label}
        view={view}
        onOpen={() => setView((now) => toolsRemoteNext(now, { type: 'open' }))}
        onCancel={() => setView((now) => toolsRemoteNext(now, { type: 'cancel' }))}
        onUrlChange={(url) => setView((now) => toolsRemoteNext(now, { type: 'edit', url }))}
        onSubmit={() => setView((now) => toolsRemoteNext(now, { type: 'submit' }))}
        focus={focus}
      />
    </div>
  )
}

export const OWNER_TOOLS_REMOTE_SCENES: Scene[] = [
  {
    id: 'owner-tools-remote',
    title: 'Tools remote in Settings',
    component: 'ToolsRemoteSection',
    group: 'Settings',
    kind: 'component',
    description:
      'A section of a project’s or a group’s Settings, named for its tools and shown once they exist, drawn as the Overseer data remote is: local until a remote is connected, then main is pushed there after each merge. Connect shows it connected at once; a refusal takes it back to the form with the URL and the backend’s words for why.',
    states: [
      {
        id: 'entry',
        title: 'Entry',
        description: 'Local only, with Connect remote.',
        render: () => <RemoteSettings label={PROJECT_TOOLS} start={{ kind: 'entry' }} />,
      },
      {
        id: 'form',
        title: 'Form',
        description: 'The one field, as the Overseer data remote’s form draws it.',
        render: () => (
          <RemoteSettings label={PROJECT_TOOLS} start={{ kind: 'form', url: TOOLS_REMOTE_URL }} />
        ),
      },
      {
        id: 'connecting',
        title: 'Connecting',
        description: 'Shown connected the moment Connect is pressed, while the push goes.',
        render: () => (
          <RemoteSettings
            label={PROJECT_TOOLS}
            start={{ kind: 'connected', url: TOOLS_REMOTE_URL, pending: true }}
          />
        ),
      },
      {
        id: 'connected',
        title: 'Connected',
        description: 'The remote, read-only: pushed after each merge.',
        render: () => (
          <RemoteSettings
            label={PROJECT_TOOLS}
            start={{ kind: 'connected', url: TOOLS_REMOTE_URL, pending: false }}
          />
        ),
      },
      {
        id: 'refused',
        title: 'Refused: not a git remote',
        description: 'Back to the form with the URL kept and the backend’s 400 message.',
        render: () => (
          <RemoteSettings
            label={PROJECT_TOOLS}
            start={{ kind: 'form', url: TOOLS_BAD_URL, error: TOOLS_REFUSED }}
          />
        ),
      },
      {
        id: 'opened-from-tools',
        title: 'Opened from “Remote in Settings”',
        description:
          'The Tools tab’s link opens Settings at #tools-remote: the section scrolls into view and takes focus, and stays in view while the sections above it (Delivery, Agent types, Notes) finish loading and grow, until the person scrolls.',
        render: () => <RemoteSettings label={PROJECT_TOOLS} start={{ kind: 'entry' }} focus />,
      },
      {
        id: 'cold-group-open',
        title: 'Cold first group open',
        description:
          'A group’s Settings opened cold at #tools-remote on a busy machine: nothing above loads for 3 s, then Jira, Slack, MCP servers and Delivery arrive one after another, Delivery growing slowly until 6 s. The section waits for the first move, re-scrolls each time it moves, and lets go once it has been still for 2.5 s (at most 15 s), or at once when the person scrolls.',
        render: () => (
          <RemoteSettings
            label={GROUP_TOOLS}
            start={{ kind: 'entry' }}
            focus
            sections={COLD_GROUP_SECTIONS}
          />
        ),
      },
      {
        id: 'group-connected',
        title: 'Group tools · connected',
        description: 'The same section in a group’s Settings.',
        render: () => (
          <RemoteSettings
            label={GROUP_TOOLS}
            start={{
              kind: 'connected',
              url: 'git@github.com:acme/acme-group-tools.git',
              pending: false,
            }}
          />
        ),
      },
    ],
  },
]
