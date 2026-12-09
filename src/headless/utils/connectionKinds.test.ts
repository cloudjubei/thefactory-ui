import { describe, expect, it } from 'vitest'
import { CONNECTION_KIND_COPY, NEW_CONNECTION_KIND_OPTIONS } from './connectionKindsConstants'
import {
  asksUsedByAfterCreate,
  connectionDeleteCopy,
  connectionKindOf,
  connectionLine,
  connectionRowActions,
  connectionSectionsShown,
  mcpSectionShown,
  mcpServerConnectionBody,
  mcpServerConnectionDraftProblem,
  newConnectionScope,
  recordingSiteChoices,
  recordingSiteConnectionBody,
  recordingSitesOffered,
  recordingSitesViewUsedIn,
  slackSignInOffered,
} from './connectionKinds'
import { connectionsUsableIn } from './providerConnectionScope'
import type { ConnectionScopeNames } from './providerConnectionScopeTypes'
import type { RecordingSitesView } from './recordingSitesTypes'

const MCP = (id: string, extra: Record<string, unknown> = {}) => ({
  id,
  name: `Server ${id}`,
  provider: 'mcp-server',
  baseUrl: `https://${id}.example.com/mcp`,
  config: { authType: 'oauth' },
  ...extra,
})
const SITE = (id: string, siteId: string, extra: Record<string, unknown> = {}) => ({
  id,
  name: siteId,
  provider: 'recording-site',
  config: { siteId },
  ...extra,
})
const SLACK = (id: string, extra: Record<string, unknown> = {}) => ({
  id,
  name: 'Slack',
  provider: 'slack',
  tokenSource: 'oauth',
  ...extra,
})
const JIRA = (id: string, extra: Record<string, unknown> = {}) => ({
  id,
  name: 'Jira',
  provider: 'jira',
  ...extra,
})

describe('connectionKindOf', () => {
  it.each([
    ['jira', 'tickets'],
    ['github', 'tickets'],
    ['azure-devops', 'tickets'],
    ['linear', 'tickets'],
    ['slack', 'slack'],
    ['mcp-server', 'mcp-server'],
    ['recording-site', 'recording-site'],
    ['aws', 'sign-in'],
    ['npm', 'npm'],
  ])('%s is a %s connection', (provider, kind) => {
    expect(connectionKindOf(provider)).toBe(kind)
  })
})

describe('connectionLine', () => {
  it('says an MCP server and its host', () => {
    expect(connectionLine(MCP('zen'))).toBe('MCP server · zen.example.com')
  })

  it('says an MCP server alone when it holds no address', () => {
    expect(connectionLine({ provider: 'mcp-server' })).toBe('MCP server')
  })

  it('says a recording site is signed in as the person', () => {
    expect(connectionLine(SITE('r', 'loom'))).toBe('Recording site · your own sign-in')
  })

  it('says Slack and that it is signed in', () => {
    expect(connectionLine(SLACK('s'))).toBe('Slack · Signed in')
  })

  it('says an npm connection’s registry, the public one when none is set', () => {
    expect(connectionLine({ provider: 'npm' })).toBe('registry.npmjs.org')
    expect(connectionLine({ provider: 'npm', baseUrl: 'https://npm.acme.dev' })).toBe(
      'npm.acme.dev',
    )
  })

  it('keeps the ticket line as it was', () => {
    expect(
      connectionLine({ provider: 'jira', username: 'a@b.c', baseUrl: 'https://x.atlassian.net' }),
    ).toBe('Jira · a@b.c · https://x.atlassian.net')
  })
})

describe('connectionRowActions', () => {
  it('lets a ticket connection import tickets and be edited', () => {
    expect(connectionRowActions('jira')).toEqual({ importTickets: true, edit: true, check: false })
  })

  it('lets Slack be edited but not import tickets', () => {
    expect(connectionRowActions('slack')).toEqual({
      importTickets: false,
      edit: true,
      check: false,
    })
  })

  it('lets npm be checked against its registry and edited', () => {
    expect(connectionRowActions('npm')).toEqual({ importTickets: false, edit: true, check: true })
  })

  it.each(['mcp-server', 'recording-site'])('leaves %s with delete alone', (provider) => {
    expect(connectionRowActions(provider)).toEqual({
      importTickets: false,
      edit: false,
      check: false,
    })
  })
})

describe('connectionSectionsShown', () => {
  it('shows nothing for no connections, or ticket connections alone', () => {
    const none = { slack: false, mcpServers: false, recordingSiteIds: [] }
    expect(connectionSectionsShown([])).toEqual(none)
    expect(connectionSectionsShown([JIRA('j'), { id: 'a', provider: 'aws' }])).toEqual(none)
  })

  it('shows each section for its kind alone', () => {
    expect(connectionSectionsShown([SLACK('s')])).toEqual({
      slack: true,
      mcpServers: false,
      recordingSiteIds: [],
    })
    expect(connectionSectionsShown([MCP('m')])).toEqual({
      slack: false,
      mcpServers: true,
      recordingSiteIds: [],
    })
    expect(connectionSectionsShown([SITE('r', 'loom')])).toEqual({
      slack: false,
      mcpServers: false,
      recordingSiteIds: ['loom'],
    })
  })

  it('names each site once, in order, and skips a site connection naming none', () => {
    expect(
      connectionSectionsShown([
        SITE('a', 'loom'),
        SITE('b', 'vimeo'),
        SITE('c', 'loom'),
        { id: 'd', provider: 'recording-site', config: {} },
      ]).recordingSiteIds,
    ).toEqual(['loom', 'vimeo'])
  })

  describe('over what a group or project may use', () => {
    const names: ConnectionScopeNames = {
      groups: [
        { id: 'osc', title: 'OSC', type: 'MAIN' },
        { id: 'covision', title: 'Covision', type: 'MAIN' },
        { id: 'scope', title: 'Scope', type: 'SCOPE' },
      ],
      projects: [
        { id: 'osc-app', title: 'OSC app', mainGroupId: 'osc' },
        { id: 'cv-app', title: 'Covision app', mainGroupId: 'covision' },
        { id: 'scoped', title: 'Scoped', mainGroupId: 'scope' },
      ],
    }
    const held = [
      JIRA('jira-everywhere'),
      SLACK('slack-osc', { scope: { groupIds: ['osc'] } }),
      MCP('zen', { scope: { groupIds: ['osc'] } }),
      SITE('loom-osc', 'loom', { scope: { groupIds: ['osc'] } }),
      MCP('nowhere', { scope: {} }),
      SITE('vimeo-app', 'vimeo', { scope: { projectIds: ['cv-app'] } }),
      MCP('scope-mcp', { scope: { groupIds: ['scope'] } }),
    ]
    const shownIn = (usedIn: { groupId: string } | { projectId: string }) =>
      connectionSectionsShown(connectionsUsableIn(held, usedIn, names))

    it('shows all three for the group they are used by', () => {
      expect(shownIn({ groupId: 'osc' })).toEqual({
        slack: true,
        mcpServers: true,
        recordingSiteIds: ['loom'],
      })
    })

    it('shows none for a group they are not used by', () => {
      expect(shownIn({ groupId: 'covision' })).toEqual({
        slack: false,
        mcpServers: false,
        recordingSiteIds: [],
      })
    })

    it('gives a project its main group’s, and its own', () => {
      expect(shownIn({ projectId: 'osc-app' })).toEqual({
        slack: true,
        mcpServers: true,
        recordingSiteIds: ['loom'],
      })
      expect(shownIn({ projectId: 'cv-app' })).toEqual({
        slack: false,
        mcpServers: false,
        recordingSiteIds: ['vimeo'],
      })
    })

    it('gives a project nothing from a group that is not a MAIN group', () => {
      expect(shownIn({ projectId: 'scoped' }).mcpServers).toBe(false)
      expect(shownIn({ groupId: 'scope' }).mcpServers).toBe(true)
    })

    it('shows a connection used everywhere in every group', () => {
      const everywhere = [MCP('open')]
      expect(
        connectionSectionsShown(connectionsUsableIn(everywhere, { groupId: 'covision' }, names))
          .mcpServers,
      ).toBe(true)
    })
  })
})

describe('mcpSectionShown', () => {
  const none = { slack: false, mcpServers: false, recordingSiteIds: [] }
  const some = { ...none, mcpServers: true }

  it('shows the section when an MCP server connection is used here', () => {
    expect(mcpSectionShown(some, undefined)).toBe(true)
    expect(mcpSectionShown(some, [])).toBe(true)
  })

  it('hides it with no connection and no servers held here', () => {
    expect(mcpSectionShown(none, undefined)).toBe(false)
    expect(mcpSectionShown(none, [])).toBe(false)
  })

  it('shows servers still held on the group or the project', () => {
    expect(mcpSectionShown(none, [{ source: 'group' }])).toBe(true)
    expect(mcpSectionShown(none, [{ source: 'project' }])).toBe(true)
  })

  it('does not count a connection’s server the scope no longer reaches', () => {
    expect(mcpSectionShown(none, [{ source: 'connection' }])).toBe(false)
  })
})

describe('recordingSitesViewUsedIn', () => {
  const row = (id: string) => ({
    id,
    name: id,
    state: 'signed-in' as const,
    stateLabel: 'Signed in',
    tone: 'done' as const,
    signingIn: false,
    busy: false,
    action: 'Sign in again',
    primary: false,
  })
  const view: RecordingSitesView = { loading: false, sites: [row('loom'), row('vimeo')] }

  it('keeps only the sites used here, in the view’s order', () => {
    expect(recordingSitesViewUsedIn(view, ['vimeo', 'loom']).sites.map((s) => s.id)).toEqual([
      'loom',
      'vimeo',
    ])
    expect(recordingSitesViewUsedIn(view, ['vimeo']).sites.map((s) => s.id)).toEqual(['vimeo'])
  })

  it('keeps none when none is used, and keeps loading and read errors', () => {
    expect(recordingSitesViewUsedIn(view, []).sites).toEqual([])
    expect(
      recordingSitesViewUsedIn({ loading: true, sites: [], readError: 'x' }, ['loom']),
    ).toEqual({ loading: true, sites: [], readError: 'x' })
  })
})

describe('recordingSiteChoices', () => {
  const sites = [
    { id: 'loom', name: 'Loom' },
    { id: 'vimeo', name: 'Vimeo' },
  ]

  it('marks a site that already has a connection, wherever it is used', () => {
    expect(
      recordingSiteChoices(sites, [SITE('a', 'loom', { scope: {} }), JIRA('j'), MCP('m')]),
    ).toEqual([
      { id: 'loom', name: 'Loom', taken: true },
      { id: 'vimeo', name: 'Vimeo', taken: false },
    ])
  })

  it('offers every site with none connected', () => {
    expect(recordingSiteChoices(sites, []).every((s) => !s.taken)).toBe(true)
  })
})

describe('newConnectionScope', () => {
  it('uses a new connection added in a group’s or project’s settings there', () => {
    for (const kind of ['tickets', 'slack', 'mcp-server', 'recording-site', 'npm'] as const) {
      expect(newConnectionScope(kind, { groupId: 'osc' })).toEqual({ groupIds: ['osc'] })
      expect(newConnectionScope(kind, { projectId: 'app' })).toEqual({ projectIds: ['app'] })
    }
  })

  it('leaves a ticket or npm connection added in Settings used everywhere', () => {
    expect(newConnectionScope('tickets', undefined)).toBeUndefined()
    expect(newConnectionScope('npm', undefined)).toBeUndefined()
    expect(asksUsedByAfterCreate('npm', undefined)).toBe(false)
  })

  it('starts every other kind added in Settings used nowhere', () => {
    for (const kind of ['slack', 'mcp-server', 'recording-site'] as const) {
      expect(newConnectionScope(kind, undefined)).toEqual({})
    }
  })
})

describe('asksUsedByAfterCreate', () => {
  it('asks Used by for an MCP server or recording site added in Settings', () => {
    expect(asksUsedByAfterCreate('mcp-server', undefined)).toBe(true)
    expect(asksUsedByAfterCreate('recording-site', undefined)).toBe(true)
  })

  it('does not ask in a group’s or project’s settings, nor for tickets or Slack', () => {
    expect(asksUsedByAfterCreate('mcp-server', { groupId: 'osc' })).toBe(false)
    expect(asksUsedByAfterCreate('recording-site', { projectId: 'p' })).toBe(false)
    expect(asksUsedByAfterCreate('tickets', undefined)).toBe(false)
    expect(asksUsedByAfterCreate('slack', undefined)).toBe(false)
  })
})

describe('mcpServerConnectionBody', () => {
  it('sends the trimmed server as an MCP server connection with its sign-in kind', () => {
    expect(
      mcpServerConnectionBody(
        { name: ' Zen ', url: ' https://zen.example.com/mcp ', authType: 'bearer' },
        { groupIds: ['osc'] },
      ),
    ).toEqual({
      provider: 'mcp-server',
      name: 'Zen',
      token: '',
      baseUrl: 'https://zen.example.com/mcp',
      config: { authType: 'bearer' },
      scope: { groupIds: ['osc'] },
    })
  })

  it('leaves the scope off when there is none', () => {
    expect(
      mcpServerConnectionBody(
        { name: 'Zen', url: 'https://zen.example.com/mcp', authType: 'none' },
        undefined,
      ),
    ).not.toHaveProperty('scope')
  })
})

describe('recordingSiteConnectionBody', () => {
  it('names the site and keeps a scope naming no one', () => {
    expect(recordingSiteConnectionBody({ id: 'loom', name: 'Loom' }, {})).toEqual({
      provider: 'recording-site',
      name: 'Loom',
      token: '',
      config: { siteId: 'loom' },
      scope: {},
    })
  })
})

describe('mcpServerConnectionDraftProblem', () => {
  const held = [MCP('zen'), JIRA('j', { baseUrl: 'https://free.example.com/mcp' })]

  it('passes a new server', () => {
    expect(
      mcpServerConnectionDraftProblem(
        { name: 'Other', url: 'https://free.example.com/mcp', authType: 'oauth' },
        held,
      ),
    ).toBeUndefined()
  })

  it('refuses a url another MCP server connection holds, whoever uses it', () => {
    expect(
      mcpServerConnectionDraftProblem(
        { name: 'Other', url: 'https://zen.example.com/mcp/', authType: 'oauth' },
        held,
      ),
    ).toBe('A server here already has that URL.')
  })

  it('refuses what any new server is refused', () => {
    expect(
      mcpServerConnectionDraftProblem(
        { name: '', url: 'https://a.example.com', authType: 'none' },
        [],
      ),
    ).toBe('Give it a name.')
    expect(
      mcpServerConnectionDraftProblem(
        { name: 'A', url: 'http://a.example.com', authType: 'none' },
        [],
      ),
    ).toBe('Use https. Plain http works only for localhost.')
  })
})

describe('connectionDeleteCopy', () => {
  it('words deleting an MCP server with its sign-in', () => {
    expect(connectionDeleteCopy({ name: 'Zen', provider: 'mcp-server' })).toEqual({
      title: 'Delete MCP server',
      description: CONNECTION_KIND_COPY.deleteMcp('Zen'),
    })
  })

  it('words deleting an npm connection by what stops publishing', () => {
    expect(connectionDeleteCopy({ name: 'npm', provider: 'npm' })).toEqual({
      title: 'Delete npm connection',
      description:
        'This removes "npm". Deployments that publish to npm can no longer publish with it.',
    })
  })

  it('words deleting a recording site, leaving the person’s sign-in', () => {
    expect(connectionDeleteCopy({ name: 'Loom', provider: 'recording-site' }).title).toBe(
      'Delete recording site',
    )
  })

  it('keeps the ticket wording for ticket connections and Slack', () => {
    expect(connectionDeleteCopy({ name: 'J', provider: 'jira' }).title).toBe(
      'Delete ticket connection',
    )
    expect(connectionDeleteCopy({ name: 'S', provider: 'slack' }).title).toBe('Delete connection')
  })
})

describe('NEW_CONNECTION_KIND_OPTIONS', () => {
  it('offers the five kinds with short labels', () => {
    expect(NEW_CONNECTION_KIND_OPTIONS.map((o) => o.label)).toEqual([
      'Tickets',
      'Slack',
      'MCP server',
      'Recording site',
      'npm',
    ])
  })
})

describe('slackSignInOffered', () => {
  it('offers Slack sign-in only when the backend has it set up', () => {
    expect(slackSignInOffered({ slack: true })).toBe(true)
    expect(slackSignInOffered({ slack: false })).toBe(false)
    expect(slackSignInOffered({ github: true })).toBe(false)
  })
})

describe('recordingSitesOffered', () => {
  const site = {
    id: 'loom',
    name: 'Loom',
    state: 'unknown' as const,
    stateLabel: '',
    tone: 'empty' as const,
    signingIn: false,
    busy: false,
    action: '',
    primary: true,
  }

  it('is unknown while the sites are read', () => {
    expect(recordingSitesOffered({ loading: true, sites: [] })).toBeUndefined()
  })

  it('names each site there is', () => {
    expect(recordingSitesOffered({ loading: false, sites: [site] })).toEqual([
      { id: 'loom', name: 'Loom' },
    ])
  })

  it('offers none when they could not be read', () => {
    expect(recordingSitesOffered({ loading: false, sites: [], readError: 'x' })).toEqual([])
  })
})
