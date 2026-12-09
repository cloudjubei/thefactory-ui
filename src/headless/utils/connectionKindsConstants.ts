import type {
  ConnectionSectionsShown,
  NewConnectionKind,
  NewConnectionKindOption,
} from './connectionKindsTypes'

/** The New connection form's kinds, in the order offered. */
export const NEW_CONNECTION_KIND_OPTIONS: readonly NewConnectionKindOption[] = [
  { kind: 'tickets', label: 'Tickets' },
  { kind: 'slack', label: 'Slack' },
  { kind: 'mcp-server', label: 'MCP server' },
  { kind: 'recording-site', label: 'Recording site' },
  { kind: 'npm', label: 'npm' },
]

/** The kind the New connection form opens on. */
export const NEW_CONNECTION_DEFAULT_KIND: NewConnectionKind = 'tickets'

/** The kinds that start used nowhere when added in Settings → Connections. */
export const CONNECTION_KINDS_STARTING_NOWHERE: readonly NewConnectionKind[] = [
  'slack',
  'mcp-server',
  'recording-site',
]

/** The kinds whose Used by is asked straight after they are added in Settings → Connections. */
export const CONNECTION_KINDS_ASKING_USED_BY: readonly NewConnectionKind[] = [
  'mcp-server',
  'recording-site',
]

/** What the New connection form and connection rows say of the kinds. */
export const CONNECTION_KIND_COPY = {
  kindLabel: 'Kind',
  newTitle: 'New connection',
  mcpServer: 'MCP server',
  recordingSite: 'Recording site',
  ownSignIn: 'your own sign-in',
  slack: 'Slack',
  add: 'Add',
  cancel: 'Cancel',
  slackClientIdLabel: 'Slack app client ID',
  slackSignIn: 'Sign in with Slack',
  slackStartsNowhere: 'It starts used nowhere. Choose who uses it on its Used by.',
  slackNotSetUp: 'Slack sign-in is not set up on this backend.',
  recordingSitePick: 'Site',
  recordingSiteHint: 'Reviews watch recordings on it through your own sign-in.',
  recordingSitesNone: 'Every site is added already.',
  recordingSitesLoading: 'Reading the sites…',
  addFailed: 'Could not add the connection.',
  deleteTicket: 'Delete ticket connection',
  deleteMcpTitle: 'Delete MCP server',
  deleteSiteTitle: 'Delete recording site',
  deleteOtherTitle: 'Delete connection',
  deleteTicketText: (name: string) =>
    `This removes "${name}". Imported stories keep their links but can no longer be refreshed from the provider.`,
  deleteMcp: (name: string) =>
    `This removes "${name}" and its sign-in. Agents in the groups and projects using it lose its tools.`,
  deleteSite: (name: string) =>
    `This removes "${name}" from the groups and projects using it. Your own sign-in stays.`,
  deleteOther: (name: string) => `This removes "${name}" from the groups and projects using it.`,
} as const

/** No section shown: before the connections are read, or with none of their kinds used. */
export const NO_CONNECTION_SECTIONS: ConnectionSectionsShown = {
  slack: false,
  mcpServers: false,
  recordingSiteIds: [],
}
