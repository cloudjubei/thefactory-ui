import {
  mcpServersIntro,
  mcpServerViews,
  type McpServerClientDraft,
  type McpServerDraft,
  type McpServerRow,
  type McpServerStanding,
  type McpServerView,
} from 'thefactory-ui/headless'

/** A server that lets no app register itself: the person brings the client they registered. */
export const CLIENT_SERVER: McpServerRow = {
  id: 'tracker',
  name: 'Tracker',
  url: 'https://mcp.tracker.example.com/mcp',
  authType: 'oauth',
  hasCredential: false,
  onlyReads: false,
  source: 'project',
}

export const REGISTERED_CLIENT = {
  clientId: 'ovs-7f3a9c',
  redirectUrl: 'https://overseer.example.com/mcp/callback',
  hasClientSecret: true,
}

const NEEDS_SIGN_IN: McpServerStanding = {
  serverId: 'tracker',
  status: 'needs-sign-in',
  toolCount: 0,
  omittedTools: 0,
  tools: [],
}

const CONNECTED: McpServerStanding = { ...NEEDS_SIGN_IN, status: 'connected' }

/** One state of the client scenes: what the section is given and where it starts. */
export interface McpClientSceneState {
  rows: McpServerRow[]
  standings: McpServerStanding[]
  savingClient?: string[]
  error?: string
  openId?: string
  draft?: McpServerDraft
  clientDraft?: McpServerClientDraft
  editingClient?: boolean
  forgettingClient?: boolean
}

/** Each client state, the same on web and on the phone. */
export const MCP_CLIENT_STATES = {
  'client-add': {
    rows: [],
    standings: [],
    draft: { name: 'Tracker', url: CLIENT_SERVER.url, authType: 'oauth' },
    clientDraft: { clientId: 'ovs-7f3a9c', clientSecret: 'typed-secret', redirectUrl: '' },
  },
  'client-add-bad-return': {
    rows: [],
    standings: [],
    draft: { name: 'Tracker', url: CLIENT_SERVER.url, authType: 'oauth' },
    clientDraft: { clientId: 'ovs-7f3a9c', clientSecret: '', redirectUrl: 'tracker://callback' },
  },
  'client-none': { rows: [CLIENT_SERVER], standings: [NEEDS_SIGN_IN], openId: 'tracker' },
  'client-form': {
    rows: [CLIENT_SERVER],
    standings: [NEEDS_SIGN_IN],
    openId: 'tracker',
    editingClient: true,
  },
  'client-set': {
    rows: [{ ...CLIENT_SERVER, client: REGISTERED_CLIENT, hasCredential: true }],
    standings: [CONNECTED],
    openId: 'tracker',
  },
  'client-change': {
    rows: [{ ...CLIENT_SERVER, client: REGISTERED_CLIENT, hasCredential: true }],
    standings: [CONNECTED],
    openId: 'tracker',
    editingClient: true,
  },
  'client-saving': {
    rows: [{ ...CLIENT_SERVER, client: { clientId: 'ovs-7f3a9c', hasClientSecret: false } }],
    standings: [NEEDS_SIGN_IN],
    openId: 'tracker',
    savingClient: ['tracker'],
  },
  'client-refused': {
    rows: [CLIENT_SERVER],
    standings: [NEEDS_SIGN_IN],
    openId: 'tracker',
    error: 'The return address must start http:// or https://.',
  },
  'client-forget': {
    rows: [{ ...CLIENT_SERVER, client: REGISTERED_CLIENT, hasCredential: true }],
    standings: [CONNECTED],
    openId: 'tracker',
    forgettingClient: true,
  },
  'client-sign-in-failed': {
    rows: [
      {
        ...CLIENT_SERVER,
        client: { ...REGISTERED_CLIENT, hasClientSecret: false },
        signInFailure: 'invalid_client: the client secret is missing or wrong',
      },
    ],
    standings: [NEEDS_SIGN_IN],
    openId: 'tracker',
  },
} satisfies Record<string, McpClientSceneState>

export type McpClientStateId = keyof typeof MCP_CLIENT_STATES

const OWNER = { kind: 'project' as const, projectId: 'osc-web' }

/** What the section shows in one client state. */
export function mcpClientPanelData(state: McpClientSceneState): {
  views: McpServerView[]
  ownRows: McpServerRow[]
  intro: string
} {
  return {
    views: mcpServerViews({
      owner: OWNER,
      rows: state.rows,
      standings: state.standings,
      ...(state.savingClient ? { savingClient: state.savingClient } : {}),
    }),
    ownRows: state.rows,
    intro: mcpServersIntro(OWNER, 'OSC web', 'MAIN'),
  }
}
