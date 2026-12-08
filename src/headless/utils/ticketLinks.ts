import { splitTextLinks } from './textLinks'
import { readTicketConnection } from './ticketConnection'
import type {
  AzureDevOpsPlace,
  AzureWorkItemLink,
  ChatTicketSiteInput,
  TicketLink,
  TicketLinkSegment,
  TicketSite,
} from './ticketLinksTypes'
import type { TicketProvider } from './ticketProviderTypes'

const TICKET_PATH = /^\/browse\/([A-Za-z][A-Za-z0-9_]*)-(\d+)\/?$/
const AZURE_HOST = 'dev.azure.com'
const AZURE_LEGACY_HOST = /^([a-z0-9][a-z0-9-]*)\.visualstudio\.com$/
const WORK_ITEM_ID = /^[1-9]\d*$/
const BARE_URL = /https?:\/\/[^\s<>"']+/g
const SENTENCE_END = /[.,;:!?)\]}]+$/

function webUrl(text: string | undefined): URL | undefined {
  if (!text || !URL.canParse(text)) return undefined
  const url = new URL(text)
  const web = url.protocol === 'https:' || url.protocol === 'http:'
  return web && !url.username && !url.password ? url : undefined
}

function decoded(segment: string): string | undefined {
  try {
    const text = decodeURIComponent(segment)
    return text.trim() ? text : undefined
  } catch {
    return undefined
  }
}

/** The organization a web address is on, and the rest of its path, when it is Azure DevOps's. */
function azurePathOf(url: URL): { organization: string; rest: string[] } | undefined {
  const segments = url.pathname.split('/').filter(Boolean)
  const host = url.hostname.toLowerCase()
  const legacy = AZURE_LEGACY_HOST.exec(host)
  const raw = host === AZURE_HOST ? segments[0] : legacy?.[1]
  const organization = raw === undefined ? undefined : decoded(raw)?.toLowerCase()
  if (!organization) return undefined
  return { organization, rest: host === AZURE_HOST ? segments.slice(1) : segments }
}

/**
 * An Azure DevOps organization or project address taken apart: on
 * dev.azure.com/<org>[/<project>] or <org>.visualstudio.com[/<project>].
 * `undefined` for anything else. Pure.
 */
export function azureDevOpsPlaceOf(baseUrl: string | undefined): AzureDevOpsPlace | undefined {
  const url = webUrl(baseUrl)
  const path = url ? azurePathOf(url) : undefined
  if (!path || path.rest.length > 1) return undefined
  const project = path.rest[0] === undefined ? undefined : decoded(path.rest[0])
  if (path.rest.length === 1 && !project) return undefined
  return { organization: path.organization, ...(project ? { project } : {}) }
}

/**
 * The Azure DevOps work item a web link opens, by `/_workitems/edit/<id>` under
 * an organization, with or without its project. `undefined` for anything else. Pure.
 */
export function azureWorkItemOfUrl(text: string | undefined): AzureWorkItemLink | undefined {
  const url = webUrl(text)
  const path = url ? azurePathOf(url) : undefined
  if (!path) return undefined
  const at = path.rest.indexOf('_workitems')
  const id = path.rest[at + 2]
  if (at < 0 || at > 1 || path.rest[at + 1] !== 'edit' || path.rest.length !== at + 3) {
    return undefined
  }
  if (!id || !WORK_ITEM_ID.test(id)) return undefined
  const project = at === 1 ? decoded(path.rest[0]!) : undefined
  if (at === 1 && !project) return undefined
  return { organization: path.organization, ...(project ? { project } : {}), id }
}

/** The ticket system a web link is a ticket of, read from its address alone. Pure. */
export function ticketProviderOfUrl(text: string | undefined): TicketProvider | undefined {
  if (azureWorkItemOfUrl(text)) return 'azure-devops'
  const url = webUrl(text)
  return url && TICKET_PATH.test(url.pathname.replace(/^.*(?=\/browse\/)/, '')) ? 'jira' : undefined
}

/**
 * A ticket connection's address as the site ticket links are held to: a Jira
 * site with the Jira projects its binding names, or an Azure DevOps
 * organization or project, whose links are any work item of the organization.
 * `undefined` for anything but a web address, or an Azure DevOps one that is
 * none. Pure.
 */
export function ticketSiteOf(
  baseUrl: string | undefined,
  projectKeys: readonly string[] = [],
  provider: TicketProvider = 'jira',
): TicketSite | undefined {
  const url = webUrl(baseUrl)
  if (!url) return undefined
  const base = `${url.origin}${url.pathname.replace(/\/+$/, '')}`
  if (provider === 'azure-devops') {
    return azureDevOpsPlaceOf(base) ? { baseUrl: base, projectKeys: [], provider } : undefined
  }
  const keys = projectKeys.map((key) => key.trim().toUpperCase()).filter(Boolean)
  return { baseUrl: base, projectKeys: [...new Set(keys)] }
}

function azureTicketLinkOf(url: string, site: TicketSite): TicketLink | undefined {
  const item = azureWorkItemOfUrl(url)
  const place = azureDevOpsPlaceOf(site.baseUrl)
  return item && place && item.organization === place.organization
    ? { key: item.id, url }
    : undefined
}

/**
 * The ticket a link points at, when it is one on the chat's ticket site. On
 * Jira: the site's own scheme, host and port, and `/browse/KEY-123` under it,
 * within the Jira projects the binding names. On Azure DevOps: a work item of
 * the site's organization, on either of its hosts. Anything else, however much
 * it looks like a ticket, is `undefined` and stays a plain link. Pure.
 */
export function ticketLinkOf(url: string, site: TicketSite | undefined): TicketLink | undefined {
  if (site?.provider === 'azure-devops') return azureTicketLinkOf(url, site)
  const link = webUrl(url)
  const base = site ? webUrl(site.baseUrl) : undefined
  if (!site || !link || !base || link.origin !== base.origin) return undefined
  const under = base.pathname.replace(/\/+$/, '')
  if (!link.pathname.startsWith(`${under}/`)) return undefined
  const match = TICKET_PATH.exec(link.pathname.slice(under.length))
  if (!match) return undefined
  const project = match[1]!.toUpperCase()
  if (site.projectKeys.length > 0 && !site.projectKeys.includes(project)) return undefined
  return { key: `${project}-${match[2]}`, url }
}

/**
 * The address of a ticket on a site, when the key is one that site's links can
 * hold: `/browse/KEY-123` on Jira, `/_workitems/edit/<id>` under an Azure
 * DevOps organization or project. `undefined` for anything else. Pure.
 */
export function ticketUrlOnSite(
  siteUrl: string | undefined,
  key: string,
  provider: TicketProvider = 'jira',
): string | undefined {
  const site = ticketSiteOf(siteUrl, [], provider)
  if (!site) return undefined
  const path = provider === 'azure-devops' ? `_workitems/edit/${key}` : `browse/${key}`
  return ticketLinkOf(`${site.baseUrl}/${path}`, site)?.url
}

function pushText(segments: TicketLinkSegment[], value: string): void {
  if (!value) return
  const last = segments[segments.length - 1]
  if (last?.type === 'text') last.value += value
  else segments.push({ type: 'text', value })
}

function pushBareTickets(segments: TicketLinkSegment[], text: string, site: TicketSite): void {
  let at = 0
  for (const match of text.matchAll(BARE_URL)) {
    const url = match[0].replace(SENTENCE_END, '')
    const ticket = ticketLinkOf(url, site)
    if (!ticket) continue
    pushText(segments, text.slice(at, match.index))
    segments.push({ type: 'ticket', ...ticket })
    at = match.index + url.length
  }
  pushText(segments, text.slice(at))
}

/**
 * A message's text with its links apart, those to a ticket on the chat's ticket
 * site marked as tickets: a written `[label](url)`, where the link is trusted
 * over its label, and a bare address in the text. With no site it reads as
 * `splitTextLinks` does. Pure.
 */
export function splitTicketLinks(text: string, site: TicketSite | undefined): TicketLinkSegment[] {
  const segments: TicketLinkSegment[] = []
  for (const part of splitTextLinks(text)) {
    if (part.type === 'link') {
      const ticket = ticketLinkOf(part.url, site)
      segments.push(ticket ? { type: 'ticket', ...ticket } : part)
    } else if (site) pushBareTickets(segments, part.value, site)
    else pushText(segments, part.value)
  }
  return segments
}

/**
 * The ticket site a chat's links are held to, by the rule the backend reads a
 * ticket's preview through: a project chat's effective binding (its own, else
 * its main group's), else a group chat's group's. `undefined` with no binding, a
 * binding to something other than Jira or Azure DevOps, or anything not loaded
 * yet. Pure.
 */
export function chatTicketSite(input: ChatTicketSiteInput): TicketSite | undefined {
  const { projectId, groupId, projects = [], groups = [], connections = [] } = input
  const bindingOf = (id: string | null | undefined) =>
    groups.find((group) => group.id === id)?.ticketConnection
  let binding: { connectionId: string; projectKeys?: string[] } | undefined
  if (projectId) {
    const project = projects.find((p) => p.id === projectId)
    if (!project) return undefined
    const own = readTicketConnection(
      (project.metadata as { ticketConnection?: unknown } | undefined)?.ticketConnection,
    )
    if (own === 'none') return undefined
    binding = own ?? bindingOf(project.mainGroupId)
  } else if (groupId) binding = bindingOf(groupId)
  if (!binding) return undefined
  const connection = connections.find(({ id }) => id === binding.connectionId)
  if (connection?.provider === 'azure-devops') {
    return ticketSiteOf(connection.baseUrl, [], 'azure-devops')
  }
  return connection?.provider === 'jira'
    ? ticketSiteOf(connection.baseUrl, binding.projectKeys)
    : undefined
}
