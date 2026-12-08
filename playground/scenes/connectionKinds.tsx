import type { ReactNode } from 'react'
import {
  useNewConnectionSources,
  useProviderConnections,
  type ConnectionUsedIn,
  type McpServerDraft,
  type NewConnectionKind,
} from 'thefactory-ui/headless'
import {
  GroupRecordingsSettings,
  GroupSlackSettings,
  GroupTicketSettings,
  McpServerSettings,
  NewConnectionForm,
  ProviderConnectionsSettings,
} from 'thefactory-ui/web'
import type { Scene } from '../showcase/types'
import { KIND_CONNECTIONS, OnConnectionScope } from './connectionScopeFixtures'

const noop = () => {}
const page = (node: ReactNode) => <div className="w-[720px] max-w-full p-4">{node}</div>
const column = (node: ReactNode) => <div className="w-[560px] max-w-full p-4">{node}</div>

const TYPED_SERVER: McpServerDraft = {
  name: 'Product data',
  url: 'https://mcp.product.example.invalid/mcp',
  authType: 'oauth',
}

/** A group's Settings with every section that depends on a connection: each shows only when a connection of its kind is used there. */
function GroupSettingsPage({ groupId }: { groupId: string }) {
  return (
    <div className="flex flex-col gap-8">
      <GroupTicketSettings groupId={groupId} />
      <GroupSlackSettings groupId={groupId} />
      <GroupRecordingsSettings usedIn={{ groupId }} />
      <McpServerSettings owner={{ kind: 'group', groupId }} />
    </div>
  )
}

/** The New connection form on the fixtures' connections and sign-ins. */
function NewConnectionOnBoard({
  usedIn,
  kind,
  mcpDraft,
}: {
  usedIn?: ConnectionUsedIn
  kind: NewConnectionKind
  mcpDraft?: McpServerDraft
}) {
  const { connections, oauth } = useProviderConnections()
  const sources = useNewConnectionSources()
  return (
    <div className="rounded-lg border border-(--border-subtle) p-4">
      <NewConnectionForm
        {...(usedIn ? { usedIn } : {})}
        connections={connections}
        oauth={oauth}
        sites={sources.sites}
        slackRedirectUrl={sources.slackRedirectUrl}
        onCreate={() => new Promise(noop)}
        onCancel={noop}
        initialKind={kind}
        {...(mcpDraft ? { initialMcpDraft: mcpDraft } : {})}
      />
    </div>
  )
}

const onKinds = (node: ReactNode) => (
  <OnConnectionScope connections={KIND_CONNECTIONS}>{node}</OnConnectionScope>
)

export const CONNECTION_KINDS_SCENES: Scene[] = [
  {
    id: 'connection-kinds-group-settings',
    title: 'Sections only where connected',
    component: 'GroupSlackSettings · GroupRecordingsSettings · McpServerSettings',
    group: 'Settings',
    description:
      'A group’s Slack, Recordings and MCP servers sections show only when a connection of that kind is used there; otherwise nothing, not an empty section. The Connections section’s Add offers every kind, used by the group from the start.',
    states: [
      {
        id: 'covision',
        title: 'Covision: none connected',
        description:
          'Only its tickets and Connections: OSC’s Slack, Loom and Zenor are not used by Covision.',
        render: () => column(onKinds(<GroupSettingsPage groupId="covision" />)),
      },
      {
        id: 'osc',
        title: 'OSC: all three',
        description: 'OSC uses a Slack connection, Loom and the Zenor MCP server.',
        render: () => column(onKinds(<GroupSettingsPage groupId="osc" />)),
      },
    ],
  },
  {
    id: 'connection-kinds-settings',
    title: 'MCP servers and recording sites in Connections',
    component: 'ProviderConnectionsSettings',
    group: 'Settings',
    description:
      'MCP servers and recording sites are connections like any other, listed under who uses them, each with its Used by pill. Their rows offer Delete alone; Slack no longer offers Import tickets.',
    states: [
      {
        id: 'with-kinds',
        title: 'Every kind',
        description:
          'Zenor and Loom under OSC, Docs search under Not used anywhere, beside the ticket connections and Slack.',
        render: () => page(onKinds(<ProviderConnectionsSettings />)),
      },
    ],
  },
  {
    id: 'new-connection-form',
    title: 'New connection',
    component: 'NewConnectionForm',
    group: 'Settings',
    description:
      'One form for every kind, chosen at the top. In a group’s or project’s settings the new connection is used there. In Settings → Connections a ticket connection is used everywhere, and the other kinds start used nowhere: an MCP server or recording site goes straight on to its Used by.',
    states: [
      {
        id: 'tickets',
        title: 'Tickets',
        render: () => column(onKinds(<NewConnectionOnBoard kind="tickets" />)),
      },
      {
        id: 'slack',
        title: 'Slack, in Settings',
        description: 'It starts used nowhere; its Used by pill sets who uses it.',
        render: () => column(onKinds(<NewConnectionOnBoard kind="slack" />)),
      },
      {
        id: 'slack-group',
        title: 'Slack, in Covision’s settings',
        render: () =>
          column(onKinds(<NewConnectionOnBoard kind="slack" usedIn={{ groupId: 'covision' }} />)),
      },
      {
        id: 'mcp-server',
        title: 'MCP server',
        render: () =>
          column(onKinds(<NewConnectionOnBoard kind="mcp-server" mcpDraft={TYPED_SERVER} />)),
      },
      {
        id: 'mcp-server-taken',
        title: 'MCP server already connected',
        description: 'Zenor’s address is held by another MCP server connection.',
        render: () =>
          column(
            onKinds(
              <NewConnectionOnBoard
                kind="mcp-server"
                mcpDraft={{ ...TYPED_SERVER, url: 'https://mcp.zenor.example.invalid/mcp' }}
              />,
            ),
          ),
      },
      {
        id: 'recording-site',
        title: 'Recording site',
        render: () =>
          column(
            <OnConnectionScope>
              <NewConnectionOnBoard kind="recording-site" usedIn={{ groupId: 'covision' }} />
            </OnConnectionScope>,
          ),
      },
      {
        id: 'recording-site-taken',
        title: 'Every site added',
        description: 'Loom already has a connection: change who uses it instead.',
        render: () => column(onKinds(<NewConnectionOnBoard kind="recording-site" />)),
      },
    ],
  },
]
