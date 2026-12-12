import { resolveRenamedProjectId } from 'thefactory-tools/utils'
import type { ProjectRenameRecord } from 'thefactory-tools/types'
import { PROJECT_ROUTE_SEGMENTS } from './projectRenameRouteConstants'
import type { ProjectRenameRoute, ProjectRenameRouteState } from './projectRenameRouteTypes'

function splitUrl(url: string): { path: string; rest: string } {
  const end = url.search(/[?#]/)
  return end < 0 ? { path: url, rest: '' } : { path: url.slice(0, end), rest: url.slice(end) }
}

function decodeSegment(segment: string): string | undefined {
  try {
    return decodeURIComponent(segment)
  } catch {
    return undefined
  }
}

function mapPathSegments(path: string, onProjectId: (id: string) => string | undefined): string {
  const segments = path.split('/')
  return segments
    .map((segment, i) => {
      const decoded = decodeSegment(segment)
      if (!decoded) return segment
      if (i > 0 && PROJECT_ROUTE_SEGMENTS.includes(segments[i - 1]!)) {
        const next = onProjectId(decoded)
        return next === undefined ? segment : encodeURIComponent(next)
      }
      if (!decoded.includes('/')) return segment
      const inner = mapPathSegments(decoded, onProjectId)
      return inner === decoded ? segment : encodeURIComponent(inner)
    })
    .join('/')
}

/** Every project id the path of a route names, chat keys inside it included; the query and hash are not read. Pure. */
export function projectIdsInPath(url: string): string[] {
  const ids: string[] = []
  mapPathSegments(splitUrl(url).path, (id) => {
    ids.push(id)
    return undefined
  })
  return ids
}

/**
 * The route with every project it names that is not listed but was renamed moved to the id the
 * project goes by now, the rest of the path, the query and the hash as they were; `undefined`
 * when nothing moves. Pure.
 */
export function rewriteRenamedProjectPath(
  url: string,
  knownIds: ReadonlySet<string>,
  renames: readonly ProjectRenameRecord[],
): string | undefined {
  const { path, rest } = splitUrl(url)
  const next = mapPathSegments(path, (id) => {
    if (knownIds.has(id)) return undefined
    const toId = resolveRenamedProjectId(renames, id)
    return toId === id ? undefined : toId
  })
  return next === path ? undefined : `${next}${rest}`
}

/**
 * Whether a route shows, waits or moves: a project that is not listed is held until the rename
 * map is known, so an old link never flashes as missing before it moves to the new id. Until the
 * projects are listed a route shows as it would without renames. Pure.
 */
export function renamedProjectRoute(
  url: string,
  state: ProjectRenameRouteState,
): ProjectRenameRoute {
  if (!state.projectsLoaded) return { kind: 'show' }
  const unknown = projectIdsInPath(url).some((id) => !state.knownIds.has(id))
  if (!unknown) return { kind: 'show' }
  if (!state.renamesLoaded) return { kind: 'wait' }
  const to = rewriteRenamedProjectPath(url, state.knownIds, state.renames)
  return to === undefined ? { kind: 'show' } : { kind: 'redirect', to }
}

/**
 * The renames this device may still have to catch up on, oldest first: those whose old id is not a
 * project now (an old id that names a project again belongs to that project). Pure.
 */
export function pendingProjectRenames(
  renames: readonly ProjectRenameRecord[],
  knownIds: ReadonlySet<string>,
): ProjectRenameRecord[] {
  return [...renames]
    .sort((a, b) => a.renamedAt.localeCompare(b.renamedAt))
    .filter((r) => r.fromId !== r.toId && !knownIds.has(r.fromId))
}
