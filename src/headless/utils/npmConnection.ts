import { NPM_DEFAULT_REGISTRY, NPM_PROVIDER } from 'thefactory-tools/constants'
import { npmConnectionProblem } from 'thefactory-tools/utils'
import type { NewConnectionBody } from './connectionKindsTypes'
import type { ProviderOAuthStartBody } from './providerConnectionFormTypes'
import { NPM_CONNECTION_COPY as COPY } from './npmConnectionConstants'
import type {
  NpmConnectionCheckState,
  NpmConnectionDraft,
  NpmConnectionRowLines,
} from './npmConnectionTypes'
import type { ProviderConnectionScope } from './providerConnectionScopeTypes'
import { timeAgo } from './time'

/** The host of the registry an npm connection publishes to: the public one when none is set. Pure. */
export function npmRegistryHost(registry: string | undefined): string {
  const url = registry?.trim() || NPM_DEFAULT_REGISTRY
  try {
    return new URL(url).host
  } catch {
    return url
  }
}

function nameFor(registry: string): string {
  return registry ? `${COPY.name} · ${npmRegistryHost(registry)}` : COPY.name
}

/** Why the npm form cannot be saved, in plain words; an edit may leave the token held. Pure. */
export function npmConnectionDraftProblem(
  draft: NpmConnectionDraft,
  options: { editing?: boolean } = {},
): string | undefined {
  const token = draft.token.trim() || (options.editing ? 'held' : '')
  return npmConnectionProblem({ provider: NPM_PROVIDER, token, baseUrl: draft.registry })
}

/** A new npm connection's body: the token, the registry only when given, named by it. Pure. */
export function npmConnectionBody(
  draft: NpmConnectionDraft,
  scope: ProviderConnectionScope | undefined,
): NewConnectionBody {
  const registry = draft.registry.trim()
  return {
    provider: NPM_PROVIDER,
    name: nameFor(registry),
    token: draft.token.trim(),
    ...(registry ? { baseUrl: registry } : {}),
    ...(scope ? { scope } : {}),
  }
}

/** What an npm sign-in sends: the registry typed, the connection named by it, used by whom it starts with. Pure. */
export function npmSignInBody(
  registry: string,
  scope: ProviderConnectionScope | undefined,
): ProviderOAuthStartBody {
  const typed = registry.trim()
  return {
    name: nameFor(typed),
    ...(typed ? { registry: typed } : {}),
    ...(scope ? { scope } : {}),
  }
}

/** Why the registry typed cannot be signed in to, in plain words; empty signs in to the public one. Pure. */
export function npmSignInRegistryProblem(registry: string): string | undefined {
  return npmConnectionProblem({ provider: NPM_PROVIDER, token: NPM_PROVIDER, baseUrl: registry })
}

/** The form an npm connection's Edit opens on: its registry, the token left empty. Pure. */
export function npmConnectionDraftOf(connection: { baseUrl?: string }): NpmConnectionDraft {
  return { token: '', registry: connection.baseUrl ?? '' }
}

/** What an edit sends: a new token only when typed, the registry as typed. Pure. */
export function npmConnectionEditPatch(draft: NpmConnectionDraft): {
  name: string
  token?: string
  baseUrl: string
} {
  const registry = draft.registry.trim()
  const token = draft.token.trim()
  return { name: nameFor(registry), ...(token ? { token } : {}), baseUrl: registry }
}

/** An npm connection's row under its name: who it signs in as and when checked, or why not. Pure. */
export function npmConnectionRowLines(
  connection: { baseUrl?: string },
  check: NpmConnectionCheckState | undefined,
  now: number,
): NpmConnectionRowLines {
  const host = npmRegistryHost(connection.baseUrl)
  if (!check) return { line: host }
  if (check.state === 'checking') return { line: `${host} · ${COPY.checking}` }
  if (check.state === 'failed') return { line: host, error: check.error }
  const checked = COPY.checkedAt(timeAgo(now, check.at))
  if (check.result.ok) {
    return { line: [COPY.signedInAs(check.result.username), host, checked].join(' · ') }
  }
  return { line: `${host} · ${checked}`, error: check.result.error }
}
