import type { ReactNode } from 'react'
import {
  connectionsUsableIn,
  ProviderConnectionsProvider,
  type ConnectionScopeNames,
} from 'thefactory-ui/headless'
import type {
  ListProjectsGroupsResponse,
  ProjectSpec,
  RedactedProviderConnectionEntry,
} from '../../src/headless/api/generated/types.gen'
import { FAKE_STAMP } from '../../src/fakeBackend/fixtures/stamps'
import { OnFixtures, type FixtureRoutes } from './onFixtures'

type ScopedConnection = RedactedProviderConnectionEntry & {
  scope?: { groupIds?: string[]; projectIds?: string[] }
}

const group = (id: string, title: string, type: 'MAIN' | 'SCOPE', projects: string[]) => ({
  id,
  title,
  type,
  active: true,
  projects,
  ...FAKE_STAMP,
})

export const SCOPE_GROUPS: ListProjectsGroupsResponse = [
  group('osc', 'OSC', 'MAIN', ['compass', 'compass-admin']),
  group('covision', 'Covision', 'MAIN', ['covision-android', 'covision-ios']),
  group('mobile', 'Mobile apps', 'SCOPE', ['covision-android', 'covision-ios']),
]

const project = (id: string, title: string, mainGroupId: string): ProjectSpec => ({
  id,
  title,
  description: `${title}, as the fake backend holds it.`,
  path: `/fake/projects/${id}`,
  repo_url: `https://example.invalid/${id}.git`,
  active: true,
  overrides: {},
  scopeGroupIds: mainGroupId === 'covision' ? ['mobile'] : [],
  mainGroupId,
  ...FAKE_STAMP,
})

export const SCOPE_PROJECTS: ProjectSpec[] = [
  project('compass', 'Compass', 'osc'),
  project('compass-admin', 'Compass Admin', 'osc'),
  project('covision-android', 'Covision Android', 'covision'),
  project('covision-ios', 'Covision iOS', 'covision'),
]

/** The groups and projects as the Used by editor names them. */
export const SCOPE_NAMES: ConnectionScopeNames = {
  groups: SCOPE_GROUPS.map((g) => ({ id: g.id, title: g.title, type: g.type })),
  projects: SCOPE_PROJECTS.map((p) => ({ id: p.id, title: p.title, mainGroupId: p.mainGroupId })),
}

/** A connection as the backend lists it, redacted. */
export const connection = (
  id: string,
  name: string,
  provider: string,
  extra: Partial<Omit<ScopedConnection, 'hasRefreshToken'>> = {},
): ScopedConnection => ({
  id,
  name,
  provider,
  tokenSource: 'api-key',
  ...FAKE_STAMP,
  hasToken: true,
  hasRefreshToken: extra.tokenSource === 'oauth',
  ...extra,
})

export const OSC_JIRA = connection('osc-jira', 'OSC Jira', 'jira', {
  username: 'kamil@osc.example.invalid',
  baseUrl: 'https://osc.atlassian.net',
  scope: { groupIds: ['osc'] },
})
export const OSC_SLACK = connection('osc-slack', 'OSC Slack', 'slack', {
  tokenSource: 'oauth',
  config: { teamName: 'OSC' },
  scope: { groupIds: ['osc'] },
})
export const COVISION_AZURE = connection('covision-azure', 'Covision boards', 'azure-devops', {
  baseUrl: 'https://dev.azure.com/covision',
  scope: { groupIds: ['covision'] },
})
export const ANDROID_GITHUB = connection('android-github', 'Android GitHub', 'github', {
  username: 'covision-bot',
  scope: { projectIds: ['covision-android'] },
})
export const OLD_JIRA = connection('old-jira', 'Old Jira', 'jira', {
  baseUrl: 'https://old.atlassian.net',
  scope: {},
})
export const PERSONAL_GITHUB = connection('personal-github', 'Personal GitHub', 'github', {
  username: 'kamil',
})

export const OSC_ZENOR_MCP = connection('osc-zenor-mcp', 'Zenor', 'mcp-server', {
  tokenSource: undefined,
  hasToken: false,
  baseUrl: 'https://mcp.zenor.example.invalid/mcp',
  config: { authType: 'oauth' },
  scope: { groupIds: ['osc'] },
})
export const OSC_LOOM = connection('osc-loom', 'Loom', 'recording-site', {
  tokenSource: undefined,
  hasToken: false,
  config: { siteId: 'loom' },
  scope: { groupIds: ['osc'] },
})
export const SPARE_MCP = connection('spare-mcp', 'Docs search', 'mcp-server', {
  tokenSource: undefined,
  hasToken: false,
  baseUrl: 'https://docs-search.example.invalid/mcp',
  config: { authType: 'none' },
  scope: {},
})

/** The connections as held: each used by its own group or project, one by none. */
export const SCOPED_CONNECTIONS: ScopedConnection[] = [
  OSC_JIRA,
  OSC_SLACK,
  COVISION_AZURE,
  ANDROID_GITHUB,
  OLD_JIRA,
]

/** The connections with every kind: OSC also uses an MCP server and Loom; an MCP server is used nowhere yet. */
export const KIND_CONNECTIONS: ScopedConnection[] = [
  ...SCOPED_CONNECTIONS,
  OSC_ZENOR_MCP,
  OSC_LOOM,
  SPARE_MCP,
]

/** OSC's tickets bound to Covision's Azure connection, which OSC does not use. */
export const OSC_BOUND_TO_AZURE: ListProjectsGroupsResponse = SCOPE_GROUPS.map((g) =>
  g.id === 'osc'
    ? { ...g, ticketConnection: { connectionId: COVISION_AZURE.id, access: 'read' as const } }
    : g,
)

const FIXED_AT = '2026-12-08T09:00:00.000Z'

/** A group's or project's MCP servers as the backend lists them: the server connections it uses. */
function mcpRows(
  connections: readonly ScopedConnection[],
  usedIn: { groupId: string } | { projectId: string },
) {
  return connectionsUsableIn(connections, usedIn, SCOPE_NAMES)
    .filter((c) => c.provider === 'mcp-server')
    .map((c) => ({
      id: c.id,
      name: c.name,
      url: c.baseUrl ?? '',
      authType: c.config?.authType ?? 'none',
      hasCredential: c.config?.authType !== 'none',
      onlyReads: false,
      source: 'connection',
    }))
}

function mcpStanding(row: { id: string }) {
  return {
    serverId: row.id,
    status: 'connected',
    toolCount: 2,
    omittedTools: 0,
    tools: [
      { name: 'zenor_getUser', toolName: 'getUser', description: 'Read a user.', readOnly: true },
      {
        name: 'zenor_listGoals',
        toolName: 'listGoals',
        description: 'List goals.',
        readOnly: true,
      },
    ],
  }
}

/** The person's recording sites: Loom, signed in. */
const RECORDING_SITE_STATES = {
  sites: [{ id: 'loom', name: 'Loom', state: 'signed-in', signingIn: false, checkedAt: FIXED_AT }],
}

function routesFor(
  connections: readonly ScopedConnection[],
  groups: ListProjectsGroupsResponse,
): FixtureRoutes {
  return {
    '/api/v1/recording-sites': () => RECORDING_SITE_STATES,
    '/api/v1/projects-groups/{id}/mcp-servers': ({ id }) => mcpRows(connections, { groupId: id! }),
    '/api/v1/projects-groups/{id}/mcp-servers/status': ({ id }) =>
      mcpRows(connections, { groupId: id! }).map(mcpStanding),
    '/api/v1/projects/{id}/mcp-servers': ({ id }) => mcpRows(connections, { projectId: id! }),
    '/api/v1/projects/{id}/mcp-servers/status': ({ id }) =>
      mcpRows(connections, { projectId: id! }).map(mcpStanding),
    '/api/v1/groups/{groupId}/review-source': () => ({
      offering: 'ready',
      offers: { new: 0, started: 0, dismissed: 0 },
      settings: { skipTicketStatuses: ['Done'] },
    }),
    '/api/v1/groups/{groupId}/review-source/checks': () => ({ repositories: [] }),
    '/api/v1/projects': () => SCOPE_PROJECTS,
    '/api/v1/projects-groups': () => groups,
    '/api/v1/provider-connections': (_, query) => {
      const groupId = query.get('groupId')
      const projectId = query.get('projectId')
      const usedIn = groupId ? { groupId } : projectId ? { projectId } : undefined
      return connectionsUsableIn(connections, usedIn, SCOPE_NAMES)
    },
    '/api/v1/provider-connections/new-items': () => [],
    '/api/v1/provider-connections/oauth/setup': () => ({
      github: true,
      jira: true,
      slack: true,
      aws: false,
    }),
  }
}

/** OSC and Covision with their connections, each used only where it belongs. */
export function OnConnectionScope({
  connections = SCOPED_CONNECTIONS,
  groups = SCOPE_GROUPS,
  routes = {},
  children,
}: {
  connections?: readonly ScopedConnection[]
  groups?: ListProjectsGroupsResponse
  /** Answers this state gives beside the connections'. */
  routes?: FixtureRoutes
  children: ReactNode
}) {
  return (
    <OnFixtures routes={{ ...routes, ...routesFor(connections, groups) }}>
      <ProviderConnectionsProvider>{children}</ProviderConnectionsProvider>
    </OnFixtures>
  )
}
