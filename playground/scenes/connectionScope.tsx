import { useState, type ReactNode } from 'react'
import {
  USED_BY_LAYOUT_LABELS,
  USED_BY_LAYOUTS,
  type ProviderConnectionScope,
  type UsedByLayout,
} from 'thefactory-ui/headless'
import {
  ConnectionUsedByEditor,
  GroupTicketSettings,
  ProjectTicketSettings,
  ProviderConnectionsSettings,
  SegmentedControl,
} from 'thefactory-ui/web'
import type { Scene } from '../showcase/types'
import {
  OnConnectionScope,
  OSC_BOUND_TO_AZURE,
  PERSONAL_GITHUB,
  SCOPE_NAMES,
  SCOPED_CONNECTIONS,
} from './connectionScopeFixtures'

const noop = () => {}
const page = (node: ReactNode) => <div className="w-[720px] max-w-full p-4">{node}</div>
const column = (node: ReactNode) => <div className="w-[560px] max-w-full p-4">{node}</div>

const CHOSEN: ProviderConnectionScope = { groupIds: ['osc'], projectIds: ['covision-android'] }

/** The Used by editor with its layout switch on the board; Pills ships. */
function UsedByOnBoard({ scope }: { scope: ProviderConnectionScope | undefined }) {
  const [layout, setLayout] = useState<UsedByLayout>('pills')
  return (
    <div className="flex flex-col gap-4">
      <SegmentedControl
        size="sm"
        ariaLabel="Layout"
        value={layout}
        onChange={(next) => setLayout(next as UsedByLayout)}
        options={USED_BY_LAYOUTS.map((value) => ({ value, label: USED_BY_LAYOUT_LABELS[value] }))}
        className="w-fit"
      />
      <div key={layout} className="rounded-lg border border-(--border-subtle) p-4">
        <ConnectionUsedByEditor
          scope={scope}
          names={SCOPE_NAMES}
          layout={layout}
          onSave={noop}
          onCancel={noop}
        />
      </div>
    </div>
  )
}

export const CONNECTION_SCOPE_SCENES: Scene[] = [
  {
    id: 'connection-scope-settings',
    title: 'Connections by who uses them',
    component: 'ProviderConnectionsSettings',
    group: 'Settings',
    description:
      'Settings → Connections is the one place listing every connection, under who uses it: Everywhere, each group, each project, then Not used anywhere. A connection used by a group and a project shows under both. Each row’s Used by pill opens the editor; a change shows at once and goes back with the backend’s words if refused.',
    states: [
      {
        id: 'as-held',
        title: 'Each used by its own group or project',
        description:
          'OSC’s Jira and Slack under OSC, Covision’s Azure boards under Covision, the Android GitHub under Covision Android, and an old Jira used nowhere.',
        render: () =>
          page(
            <OnConnectionScope>
              <ProviderConnectionsSettings />
            </OnConnectionScope>,
          ),
      },
      {
        id: 'with-everywhere',
        title: 'One used everywhere too',
        description: 'A connection with no Used by heads the list under Everywhere.',
        render: () =>
          page(
            <OnConnectionScope connections={[PERSONAL_GITHUB, ...SCOPED_CONNECTIONS]}>
              <ProviderConnectionsSettings />
            </OnConnectionScope>,
          ),
      },
    ],
  },
  {
    id: 'connection-used-by-editor',
    title: 'Used by',
    component: 'ConnectionUsedByEditor',
    group: 'Settings',
    description:
      'Who uses a connection: Everywhere, or the groups and projects chosen. A project also gets its MAIN group’s connections; a scope group’s never reach its projects. Nothing chosen keeps the connection in Settings only. Pills ships; Checklist is the alternative, switched on the board.',
    states: [
      {
        id: 'everywhere',
        title: 'Everywhere',
        render: () => column(<UsedByOnBoard scope={undefined} />),
      },
      {
        id: 'chosen',
        title: 'A group and a project',
        description: 'OSC and Covision Android chosen.',
        render: () => column(<UsedByOnBoard scope={CHOSEN} />),
      },
      {
        id: 'nowhere',
        title: 'Nothing chosen',
        render: () => column(<UsedByOnBoard scope={{}} />),
      },
    ],
  },
  {
    id: 'connection-scope-owner-settings',
    title: 'Connections in a group’s or project’s settings',
    component: 'ScopedConnectionsSettings',
    group: 'Settings',
    description:
      'A group’s or project’s Settings list only the connections it may use, and its ticket picker offers only those. Add makes a connection used by that group or project from the start. A ticket binding to a connection it does not use stays shown, with the backend’s words for why.',
    states: [
      {
        id: 'covision-group',
        title: 'Covision',
        description:
          'Only Covision’s Azure boards: OSC’s connections and the old Jira are not listed.',
        render: () =>
          column(
            <OnConnectionScope>
              <GroupTicketSettings groupId="covision" />
            </OnConnectionScope>,
          ),
      },
      {
        id: 'covision-android-project',
        title: 'Covision Android',
        description: 'Its own GitHub, and Covision’s Azure boards through its MAIN group.',
        render: () =>
          column(
            <OnConnectionScope>
              <ProjectTicketSettings projectId="covision-android" />
            </OnConnectionScope>,
          ),
      },
      {
        id: 'bound-not-used-here',
        title: 'Bound to a connection OSC does not use',
        description:
          'OSC’s tickets were set to Covision’s Azure boards: the picker keeps it, marked not used here, and says how to change it.',
        render: () =>
          column(
            <OnConnectionScope groups={OSC_BOUND_TO_AZURE}>
              <GroupTicketSettings groupId="osc" />
            </OnConnectionScope>,
          ),
      },
    ],
  },
]
