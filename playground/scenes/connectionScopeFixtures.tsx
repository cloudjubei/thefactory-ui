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
  group('orb', 'ORB', 'MAIN', ['cornice', 'cornice-admin']),
  group('cotterly', 'Cotterly', 'MAIN', ['cotterly-android', 'cotterly-ios']),
  group('mobile', 'Mobile apps', 'SCOPE', ['cotterly-android', 'cotterly-ios']),
]

const project = (id: string, title: string, mainGroupId: string): ProjectSpec => ({
  id,
  title,
  description: `${title}, as the fake backend holds it.`,
  path: `/fake/projects/${id}`,
  repo_url: `https://example.invalid/${id}.git`,
  active: true,
  overrides: {},
  scopeGroupIds: mainGroupId === 'cotterly' ? ['mobile'] : [],
  mainGroupId,
  ...FAKE_STAMP,
})

export const SCOPE_PROJECTS: ProjectSpec[] = [
  project('cornice', 'Cornice', 'orb'),
  project('cornice-admin', 'Cornice Admin', 'orb'),
  project('cotterly-android', 'Cotterly Android', 'cotterly'),
  project('cotterly-ios', 'Cotterly iOS', 'cotterly'),
]

/** The groups and projects as the Used by editor names them. */
export const SCOPE_NAMES: ConnectionScopeNames = {
  groups: SCOPE_GROUPS.map((g) => ({ id: g.id, title: g.title, type: g.type })),
  projects: SCOPE_PROJECTS.map((p) => ({ id: p.id, title: p.title, mainGroupId: p.mainGroupId })),
}

const connection = (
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

export const ORB_JIRA = connection('orb-jira', 'ORB Jira', 'jira', {
  username: 'kevin@orb.example.invalid',
  baseUrl: 'https://orb.atlassian.net',
  scope: { groupIds: ['orb'] },
})
export const ORB_SLACK = connection('orb-slack', 'ORB Slack', 'slack', {
  tokenSource: 'oauth',
  config: { teamName: 'ORB' },
  scope: { groupIds: ['orb'] },
})
export const COTTERLY_AZURE = connection('cotterly-azure', 'Cotterly boards', 'azure-devops', {
  baseUrl: 'https://dev.azure.com/cotterly',
  scope: { groupIds: ['cotterly'] },
})
export const ANDROID_GITHUB = connection('android-github', 'Android GitHub', 'github', {
  username: 'cotterly-bot',
  scope: { projectIds: ['cotterly-android'] },
})
export const OLD_JIRA = connection('old-jira', 'Old Jira', 'jira', {
  baseUrl: 'https://old.atlassian.net',
  scope: {},
})
export const PERSONAL_GITHUB = connection('personal-github', 'Personal GitHub', 'github', {
  username: 'kevin',
})

/** The connections as held: each used by its own group or project, one by none. */
export const SCOPED_CONNECTIONS: ScopedConnection[] = [
  ORB_JIRA,
  ORB_SLACK,
  COTTERLY_AZURE,
  ANDROID_GITHUB,
  OLD_JIRA,
]

/** ORB's tickets bound to Cotterly's Azure connection, which ORB does not use. */
export const ORB_BOUND_TO_AZURE: ListProjectsGroupsResponse = SCOPE_GROUPS.map((g) =>
  g.id === 'orb'
    ? { ...g, ticketConnection: { connectionId: COTTERLY_AZURE.id, access: 'read' as const } }
    : g,
)

function routesFor(
  connections: readonly ScopedConnection[],
  groups: ListProjectsGroupsResponse,
): FixtureRoutes {
  return {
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
      slack: false,
      aws: false,
    }),
  }
}

/** ORB and Cotterly with their connections, each used only where it belongs. */
export function OnConnectionScope({
  connections = SCOPED_CONNECTIONS,
  groups = SCOPE_GROUPS,
  children,
}: {
  connections?: readonly ScopedConnection[]
  groups?: ListProjectsGroupsResponse
  children: ReactNode
}) {
  return (
    <OnFixtures routes={routesFor(connections, groups)}>
      <ProviderConnectionsProvider>{children}</ProviderConnectionsProvider>
    </OnFixtures>
  )
}
