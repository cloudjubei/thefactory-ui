import type { ProviderConnectionCreateInput } from '../api/generated'
import type { ProviderConnectionScope } from './providerConnectionScopeTypes'

/** What a connection is for: tickets, Slack, an MCP server, a recording site, npm publishing, or a provider signed in to as the person. */
export type ConnectionKind =
  | 'tickets'
  | 'slack'
  | 'mcp-server'
  | 'recording-site'
  | 'npm'
  | 'sign-in'

/** The kinds the New connection form offers. */
export type NewConnectionKind = Exclude<ConnectionKind, 'sign-in'>

/** One kind the New connection form offers. */
export type NewConnectionKindOption = { kind: NewConnectionKind; label: string }

/** The sections a group's or project's settings show, from the connections it may use. */
export type ConnectionSectionsShown = {
  /** A Slack connection is used here: the Slack review section shows. */
  slack: boolean
  /** An MCP server connection is used here: the MCP servers section shows. */
  mcpServers: boolean
  /** The recording sites whose connection is used here, each once: the Recordings section shows these. */
  recordingSiteIds: string[]
}

/** What a connection's row offers beside Delete and its Used by. */
export type ConnectionRowActions = { importTickets: boolean; edit: boolean; check: boolean }

/** A recording site the New connection form offers; one that already has a connection is taken. */
export type RecordingSiteChoice = { id: string; name: string; taken: boolean }

/** A connection as a kind reads it, without trusting its shape. */
export type ConnectionOfKind = {
  id?: string
  provider: string
  name?: string
  username?: string
  baseUrl?: string
  tokenSource?: string
  config?: Record<string, string>
}

/** A POST body for a new connection, with who uses it. */
export type NewConnectionBody = ProviderConnectionCreateInput & { scope?: ProviderConnectionScope }

/** What the delete confirm says about a connection. */
export type ConnectionDeleteCopy = { title: string; description: string }

/** The sections a group's or project's settings show, and whether the connections are read yet: until then none shows. */
export type ConnectionSectionsState = ConnectionSectionsShown & { isLoaded: boolean }
