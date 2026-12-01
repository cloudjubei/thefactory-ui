import type { ReactNode } from 'react'
import { ScrollView, View } from 'react-native'
import { McpServerSettingsPanel } from '../../src/native/compound/settings/McpServerSettings'
import { useNativeTheme } from '../../src/native/hooks/useNativeTheme'
import {
  MCP_CLIENT_STATES,
  mcpClientPanelData,
  type McpClientStateId,
} from '../scenes/mcpServerClientFixtures'
import type { NativeView } from './views'

const noop = () => {}
const refused = async () => undefined
const kept = async () => true

function Phone({ children }: { children: ReactNode }) {
  const { theme } = useNativeTheme()
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.surface.base }}
      contentContainerStyle={{ paddingBottom: 24 }}
    >
      <View style={{ width: 390, maxWidth: '100%', padding: 12, gap: 12 }}>{children}</View>
    </ScrollView>
  )
}

const isClientState = (id: string): id is McpClientStateId => Object.hasOwn(MCP_CLIENT_STATES, id)

function ClientState({ address }: { address: URLSearchParams }) {
  const asked = address.get('state') ?? 'client-set'
  const id: McpClientStateId = isClientState(asked) ? asked : 'client-set'
  const state = MCP_CLIENT_STATES[id]
  return (
    <Phone>
      <McpServerSettingsPanel
        {...mcpClientPanelData(state)}
        error={'error' in state ? state.error : null}
        busy={false}
        onAdd={refused}
        onRemove={kept}
        onSetToken={kept}
        onSignIn={noop}
        onTest={noop}
        onSetOnlyReads={noop}
        onSetClient={kept}
        onClearClient={kept}
        {...('openId' in state ? { initialOpenId: state.openId } : {})}
        {...('draft' in state ? { initialDraft: state.draft } : {})}
        {...('clientDraft' in state ? { initialClientDraft: state.clientDraft } : {})}
        {...('editingClient' in state ? { initialEditingClient: state.editingClient } : {})}
        {...('forgettingClient' in state
          ? { initialForgettingClient: state.forgettingClient }
          : {})}
      />
    </Phone>
  )
}

/** An MCP server's own client on mobile, at `?view=mcp-servers&state=client-…`, as the web scenes. */
export const MCP_SERVER_CLIENT_VIEWS: readonly NativeView[] = [
  {
    id: 'mcp-servers',
    title: 'MCP servers: a client you registered',
    render: (a) => <ClientState address={a} />,
  },
]
