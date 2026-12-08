import type { ChatContext, ResourceLink, WorkScope } from 'thefactory-tools/types'
import { EVIDENCE_MOMENT_LINK_PARAM } from './evidenceLinkConstants'
import { FEATURE_LINK_PARAM } from './featureLinkConstants'
import { fileLocationPath } from './fileLocation'
import { NEEDS_YOU_LINK_PARAM } from './needsYouReferenceConstants'
import { NOTE_LINK_PARAM } from './projectNotesConstants'
import { ownerToolsTabPath, toolsOwnerOfProject, toolsOwnerPath } from './ownerTools'
import type { ToolsProjectLike } from './ownerToolsTypes'

/**
 * A client-agnostic navigation intent derived from a {@link ResourceLink}. The `path` variant covers
 * targets whose in-app route is identical across web/desktop/mobile (project, story, feature — its
 * story's page opened on it via `?feature=` — app tab, a project's or group's notes, a project's design);
 * the `chat` variant hands the client the {@link ChatContext} to build its own chat URL (web encodes
 * the full key into one segment, mobile uses relative path segments — see the per-client
 * `navigateToResource`); the `process` variant hands it a process to open in its process library,
 * which each client keeps at its own route (a project's Settings › Processes on web and desktop,
 * Settings › Processes on mobile), selected by `?process=<processId>`.
 */
export type ResourceNav =
  | { type: 'path'; path: string }
  | { type: 'chat'; context: ChatContext }
  | { type: 'process'; projectId: string; processId: string }

/**
 * Map a {@link ResourceLink} to its {@link ResourceNav}. Given every project,
 * a link into an owner's tools opens in the owner instead ({@link toolsOwnerPath}),
 * so the tools never open as a project. Pure — no routing side effects.
 */
export function resolveResourceNav(
  link: ResourceLink,
  projects?: readonly ToolsProjectLike[],
): ResourceNav {
  const nav = linkNav(link)
  if (!projects) return nav
  if (nav.type === 'path') return { type: 'path', path: toolsOwnerPath(nav.path, projects) }
  if (nav.type === 'process') {
    const owner = toolsOwnerOfProject(nav.projectId, projects)
    if (!owner) return nav
    return 'projectId' in owner
      ? { ...nav, projectId: owner.projectId }
      : { type: 'path', path: ownerToolsTabPath(owner) }
  }
  return nav
}

function linkNav(link: ResourceLink): ResourceNav {
  switch (link.kind) {
    case 'project':
      return { type: 'path', path: `/projects/${enc(link.projectId)}` }
    case 'story':
      return { type: 'path', path: `/projects/${enc(link.projectId)}/stories/${enc(link.storyId)}` }
    case 'feature':
      return {
        type: 'path',
        path: `/projects/${enc(link.projectId)}/stories/${enc(link.storyId)}?${FEATURE_LINK_PARAM}=${enc(link.featureId)}`,
      }
    case 'app': {
      const query = buildQuery(link.view, link.params)
      const base = `/projects/${enc(link.projectId)}/app`
      return { type: 'path', path: query ? `${base}?${query}` : base }
    }
    case 'note':
      return {
        type: 'path',
        path: `/projects/${enc(link.projectId)}/notes?${NOTE_LINK_PARAM}=${enc(link.noteId)}`,
      }
    case 'groupNote':
      return {
        type: 'path',
        path: `/groups/${enc(link.groupId)}/notes?${NOTE_LINK_PARAM}=${enc(link.noteId)}`,
      }
    case 'file':
      return { type: 'path', path: fileLocationPath(link.projectId, link.path) }
    case 'design': {
      const query = buildQuery(undefined, {
        ...(link.screenId !== undefined ? { screen: link.screenId } : {}),
        ...(link.stateId !== undefined ? { state: link.stateId } : {}),
        ...(link.proposalId !== undefined ? { proposal: link.proposalId } : {}),
      })
      const base = `/projects/${enc(link.projectId)}/design`
      return { type: 'path', path: query ? `${base}?${query}` : base }
    }
    case 'run':
      return {
        type: 'path',
        path: processRunPath(
          { kind: 'project', projectId: link.projectId },
          link.runId,
          link.needsYouItemId,
        ),
      }
    case 'groupProcessRun':
      return {
        type: 'path',
        path: processRunPath(
          { kind: 'group', groupId: link.groupId },
          link.runId,
          link.needsYouItemId,
        ),
      }
    case 'evidence': {
      const path = `/projects/${enc(link.projectId)}/evidence/${enc(link.evidenceId)}`
      return {
        type: 'path',
        path: link.at !== undefined ? `${path}?${EVIDENCE_MOMENT_LINK_PARAM}=${link.at}` : path,
      }
    }
    case 'process':
      return { type: 'process', projectId: link.projectId, processId: link.processId }
    case 'chat':
      return { type: 'chat', context: link.context }
  }
}

/**
 * Where a process run's page is, in every client: under its group for a run
 * the group owns, under its project for a project's — opened on one "Needs
 * you" item of its final report when one is named. Pure.
 */
export function processRunPath(scope: WorkScope, runId: string, needsYouItemId?: string): string {
  const owner =
    scope.kind === 'group' ? `/groups/${enc(scope.groupId)}` : `/projects/${enc(scope.projectId)}`
  const path = `${owner}/process-runs/${enc(runId)}`
  return needsYouItemId ? `${path}?${NEEDS_YOU_LINK_PARAM}=${enc(needsYouItemId)}` : path
}

/**
 * Where a process's launch screen is pushed on a phone: under the project or
 * the group the run would start in, a variant's own screen below it. Pure.
 */
export function processRunStartPath(
  scope: WorkScope,
  processId: string,
  variant?: { inputName: string; variantKey: string },
): string {
  const owner =
    scope.kind === 'group' ? `/groups/${enc(scope.groupId)}` : `/projects/${enc(scope.projectId)}`
  const path = `${owner}/process-runs/start/${enc(processId)}`
  return variant ? `${path}/variant/${enc(variant.inputName)}/${enc(variant.variantKey)}` : path
}

/** The link to a process run's page, its group's or its project's. Pure. */
export function processRunLink(scope: WorkScope, runId: string): ResourceLink {
  return scope.kind === 'group'
    ? { kind: 'groupProcessRun', groupId: scope.groupId, runId }
    : { kind: 'run', projectId: scope.projectId, runId }
}

function enc(segment: string): string {
  return encodeURIComponent(segment)
}

function buildQuery(view: string | undefined, params: Record<string, string> | undefined): string {
  const pairs: string[] = []
  if (view !== undefined) pairs.push(`view=${enc(view)}`)
  for (const [k, v] of Object.entries(params ?? {})) pairs.push(`${enc(k)}=${enc(v)}`)
  return pairs.join('&')
}
