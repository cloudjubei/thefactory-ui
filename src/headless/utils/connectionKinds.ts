import {
  MCP_SERVER_CONNECTION_PROVIDER,
  NPM_PROVIDER,
  RECORDING_SITE_CONNECTION_PROVIDER,
} from 'thefactory-tools/constants'
import { recordingSiteIdOfConnection } from 'thefactory-tools/utils'
import { SLACK_PROVIDER } from './colleagueReviewSourceConstants'
import {
  CONNECTION_KIND_COPY,
  CONNECTION_KINDS_ASKING_USED_BY,
  CONNECTION_KINDS_STARTING_NOWHERE,
} from './connectionKindsConstants'
import type {
  ConnectionDeleteCopy,
  ConnectionKind,
  ConnectionOfKind,
  ConnectionRowActions,
  ConnectionSectionsShown,
  NewConnectionBody,
  NewConnectionKind,
  RecordingSiteChoice,
} from './connectionKindsTypes'
import { mcpServerDraftProblem, mcpServerHost } from './mcpServers'
import type { McpServerDraft, McpServerRow } from './mcpServersTypes'
import { npmRegistryHost } from './npmConnection'
import { NPM_CONNECTION_COPY } from './npmConnectionConstants'
import { isOAuthConnection, providerConnectionLine } from './providerConnectionForm'
import { scopeForUsedIn } from './providerConnectionScope'
import type { ConnectionUsedIn, ProviderConnectionScope } from './providerConnectionScopeTypes'
import { providerSignInSpec } from './providerSignIn'
import { PROVIDER_OAUTH_COPY } from './providerConnectionFormConstants'
import type { RecordingSitesView } from './recordingSitesTypes'

/** What a connection is for, from its provider. Pure. */
export function connectionKindOf(provider: string): ConnectionKind {
  if (provider === SLACK_PROVIDER) return 'slack'
  if (provider === MCP_SERVER_CONNECTION_PROVIDER) return 'mcp-server'
  if (provider === RECORDING_SITE_CONNECTION_PROVIDER) return 'recording-site'
  if (provider === NPM_PROVIDER) return 'npm'
  return providerSignInSpec(provider) ? 'sign-in' : 'tickets'
}

/** A connection's second line on its row: what it is and where. Pure. */
export function connectionLine(connection: ConnectionOfKind): string {
  const kind = connectionKindOf(connection.provider)
  if (kind === 'mcp-server') {
    return connection.baseUrl
      ? `${CONNECTION_KIND_COPY.mcpServer} · ${mcpServerHost(connection.baseUrl)}`
      : CONNECTION_KIND_COPY.mcpServer
  }
  if (kind === 'recording-site') {
    return `${CONNECTION_KIND_COPY.recordingSite} · ${CONNECTION_KIND_COPY.ownSignIn}`
  }
  if (kind === 'npm') return npmRegistryHost(connection.baseUrl)
  if (kind === 'slack') {
    return [
      CONNECTION_KIND_COPY.slack,
      isOAuthConnection(connection) ? PROVIDER_OAUTH_COPY.signedIn : undefined,
    ]
      .filter(Boolean)
      .join(' · ')
  }
  return providerConnectionLine(connection)
}

/** What a connection's row offers beside Delete and its Used by: tickets import and edit, Slack edits, npm edits and checks, the rest none. Pure. */
export function connectionRowActions(provider: string): ConnectionRowActions {
  const kind = connectionKindOf(provider)
  return {
    importTickets: kind === 'tickets',
    edit: kind === 'tickets' || kind === 'slack' || kind === 'npm',
    check: kind === 'npm',
  }
}

/** The sections a group's or project's settings show, from the connections it may use. Pure. */
export function connectionSectionsShown(
  connections: readonly ConnectionOfKind[],
): ConnectionSectionsShown {
  const siteIds = connections.flatMap((c) => {
    const siteId = recordingSiteIdOfConnection(c)
    return siteId ? [siteId] : []
  })
  return {
    slack: connections.some((c) => connectionKindOf(c.provider) === 'slack'),
    mcpServers: connections.some((c) => connectionKindOf(c.provider) === 'mcp-server'),
    recordingSiteIds: [...new Set(siteIds)],
  }
}

/** Whether the MCP servers section shows: a server connection is used here, or servers are still held on the group or project. Pure. */
export function mcpSectionShown(
  shown: ConnectionSectionsShown,
  rows: readonly Pick<McpServerRow, 'source'>[] | undefined,
): boolean {
  return shown.mcpServers || !!rows?.some((row) => row.source !== 'connection')
}

/** The Recordings view with only the sites used here, in its own order. Pure. */
export function recordingSitesViewUsedIn(
  view: RecordingSitesView,
  siteIds: readonly string[],
): RecordingSitesView {
  return { ...view, sites: view.sites.filter((site) => siteIds.includes(site.id)) }
}

/** The recording sites the New connection form offers, each taken once any connection names it. Pure. */
export function recordingSiteChoices(
  sites: readonly { id: string; name: string }[],
  connections: readonly ConnectionOfKind[],
): RecordingSiteChoice[] {
  const taken = new Set(connections.flatMap((c) => recordingSiteIdOfConnection(c) ?? []))
  return sites.map((site) => ({ id: site.id, name: site.name, taken: taken.has(site.id) }))
}

/** Who a new connection starts used by: the group or project it is added in; from Settings, tickets everywhere and the rest nowhere. Pure. */
export function newConnectionScope(
  kind: NewConnectionKind,
  usedIn: ConnectionUsedIn | undefined,
): ProviderConnectionScope | undefined {
  if (usedIn) return scopeForUsedIn(usedIn)
  return CONNECTION_KINDS_STARTING_NOWHERE.includes(kind) ? {} : undefined
}

/** Whether adding a connection goes straight on to its Used by: an MCP server or a recording site added in Settings. Pure. */
export function asksUsedByAfterCreate(
  kind: NewConnectionKind,
  usedIn: ConnectionUsedIn | undefined,
): boolean {
  return !usedIn && CONNECTION_KINDS_ASKING_USED_BY.includes(kind)
}

/** A new MCP server connection's body. Pure. */
export function mcpServerConnectionBody(
  draft: McpServerDraft,
  scope: ProviderConnectionScope | undefined,
): NewConnectionBody {
  return {
    provider: MCP_SERVER_CONNECTION_PROVIDER,
    name: draft.name.trim(),
    token: '',
    baseUrl: draft.url.trim(),
    config: { authType: draft.authType },
    ...(scope ? { scope } : {}),
  }
}

/** A new recording-site connection's body. Pure. */
export function recordingSiteConnectionBody(
  site: { id: string; name: string },
  scope: ProviderConnectionScope | undefined,
): NewConnectionBody {
  return {
    provider: RECORDING_SITE_CONNECTION_PROVIDER,
    name: site.name,
    token: '',
    config: { siteId: site.id },
    ...(scope ? { scope } : {}),
  }
}

/** What stops a new MCP server connection, in plain words: what stops any new server, or a url another server connection holds. Pure. */
export function mcpServerConnectionDraftProblem(
  draft: McpServerDraft,
  connections: readonly ConnectionOfKind[],
): string | undefined {
  const held = connections
    .filter((c) => connectionKindOf(c.provider) === 'mcp-server')
    .map((c) => ({ name: c.name ?? '', url: c.baseUrl ?? '' }))
  return mcpServerDraftProblem(draft, held)
}

/** What deleting a connection's confirm says, by its kind. Pure. */
export function connectionDeleteCopy(connection: {
  name: string
  provider: string
}): ConnectionDeleteCopy {
  const { name } = connection
  const kind = connectionKindOf(connection.provider)
  if (kind === 'tickets') {
    return {
      title: CONNECTION_KIND_COPY.deleteTicket,
      description: CONNECTION_KIND_COPY.deleteTicketText(name),
    }
  }
  if (kind === 'mcp-server') {
    return {
      title: CONNECTION_KIND_COPY.deleteMcpTitle,
      description: CONNECTION_KIND_COPY.deleteMcp(name),
    }
  }
  if (kind === 'npm') {
    return {
      title: NPM_CONNECTION_COPY.deleteTitle,
      description: NPM_CONNECTION_COPY.deleteText(name),
    }
  }
  if (kind === 'recording-site') {
    return {
      title: CONNECTION_KIND_COPY.deleteSiteTitle,
      description: CONNECTION_KIND_COPY.deleteSite(name),
    }
  }
  return {
    title: CONNECTION_KIND_COPY.deleteOtherTitle,
    description: CONNECTION_KIND_COPY.deleteOther(name),
  }
}

/** Whether the backend can sign in to Slack. Pure. */
export function slackSignInOffered(setup: Readonly<Record<string, boolean>>): boolean {
  return Object.hasOwn(setup, SLACK_PROVIDER) && setup[SLACK_PROVIDER] === true
}

/** The recording sites a new connection can be for; undefined while they are read. Pure. */
export function recordingSitesOffered(
  view: RecordingSitesView,
): { id: string; name: string }[] | undefined {
  if (view.loading) return undefined
  return view.sites.map(({ id, name }) => ({ id, name }))
}
