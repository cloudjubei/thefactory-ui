import type { ReactNode } from 'react'
import { ScrollView, View } from 'react-native'
import {
  useNewConnectionSources,
  useProviderConnections,
  type ConnectionUsedIn,
  type McpServerDraft,
  type NewConnectionKind,
} from 'thefactory-ui/headless'
import GroupTicketSettings from '../../src/native/compound/projects/GroupTicketSettings'
import GroupRecordingsSettings from '../../src/native/compound/settings/GroupRecordingsSettings'
import GroupSlackSettings from '../../src/native/compound/settings/GroupSlackSettings'
import McpServerSettings from '../../src/native/compound/settings/McpServerSettings'
import NewConnectionForm from '../../src/native/compound/settings/NewConnectionForm'
import ProviderConnectionsSettings from '../../src/native/compound/settings/ProviderConnectionsSettings'
import { KIND_CONNECTIONS, OnConnectionScope } from '../scenes/connectionScopeFixtures'
import type { NativeView } from './views'

const noop = () => {}

const TYPED_SERVER: McpServerDraft = {
  name: 'Product data',
  url: 'https://mcp.product.example.invalid/mcp',
  authType: 'oauth',
}

const KINDS: readonly NewConnectionKind[] = ['tickets', 'slack', 'mcp-server', 'recording-site']

function Phone({ children }: { children: ReactNode }) {
  return (
    <ScrollView>
      <View style={{ width: 390, maxWidth: '100%', padding: 16, gap: 32 }}>{children}</View>
    </ScrollView>
  )
}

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
  )
}

const kindOf = (state: string | null): NewConnectionKind =>
  KINDS.find((kind) => state?.startsWith(kind)) ?? 'tickets'

/**
 * The phone's peers of the web connection-kind scenes:
 * `?view=connection-kinds-group-settings&state=covision|osc`,
 * `?view=connection-kinds-settings&state=with-kinds`,
 * `?view=new-connection-form&state=tickets|slack|slack-group|mcp-server|mcp-server-taken|recording-site|recording-site-taken`.
 */
export const CONNECTION_KINDS_VIEWS: NativeView[] = [
  {
    id: 'connection-kinds-group-settings',
    title: 'Sections only where connected',
    render: (address) => {
      const groupId = address.get('state') === 'osc' ? 'osc' : 'covision'
      return (
        <OnConnectionScope connections={KIND_CONNECTIONS}>
          <Phone>
            <GroupTicketSettings groupId={groupId} />
            <GroupSlackSettings groupId={groupId} />
            <GroupRecordingsSettings usedIn={{ groupId }} />
            <McpServerSettings owner={{ kind: 'group', groupId }} />
          </Phone>
        </OnConnectionScope>
      )
    },
  },
  {
    id: 'connection-kinds-settings',
    title: 'MCP servers and recording sites in Connections',
    render: () => (
      <OnConnectionScope connections={KIND_CONNECTIONS}>
        <Phone>
          <ProviderConnectionsSettings />
        </Phone>
      </OnConnectionScope>
    ),
  },
  {
    id: 'new-connection-form',
    title: 'New connection',
    render: (address) => {
      const state = address.get('state') ?? 'tickets'
      const kind = kindOf(state)
      const usedIn =
        state === 'slack-group' || state === 'recording-site' ? { groupId: 'covision' } : undefined
      const mcpDraft =
        state === 'mcp-server-taken'
          ? { ...TYPED_SERVER, url: 'https://mcp.zenor.example.invalid/mcp' }
          : TYPED_SERVER
      return (
        <OnConnectionScope
          {...(state === 'recording-site' ? {} : { connections: KIND_CONNECTIONS })}
        >
          <Phone>
            <NewConnectionOnBoard
              kind={kind}
              {...(usedIn ? { usedIn } : {})}
              {...(kind === 'mcp-server' ? { mcpDraft } : {})}
            />
          </Phone>
        </OnConnectionScope>
      )
    },
  },
]
