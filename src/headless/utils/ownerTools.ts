import type {
  ProcessDefinition,
  ProcessInput,
  ProcessStep,
  ToolsListing,
  WorkScope,
} from 'thefactory-tools/types'
import { toolsTitleFor } from 'thefactory-tools/utils'
import { isToolsFileRef } from 'thefactory-tools/validations'

import {
  CHAT_SEGMENT,
  OWNER_TOOLS_TAB,
  STORIES_SEGMENT,
  PROCESS_RUNS_SEGMENT,
  PROCESS_SCRIPT_INPUT_KINDS,
  PROCESS_TOOLS_FILE_INPUT_KINDS,
  TOOLS_FILE_LANGUAGES,
  TOOLS_REMOTE_SECTION_ID,
} from './ownerToolsConstants'
import type {
  ProcessRunHome,
  ProcessScriptSource,
  ToolsFileRef,
  ToolsGroupLike,
  ToolsOwner,
  ToolsProjectLike,
  ToolsRemoteEvent,
  ToolsRemoteView,
  ToolsScope,
  ToolsTreeRoot,
} from './ownerToolsTypes'
import { FEATURE_LINK_PARAM } from './featureLinkConstants'
import type { ProcessRunListRequest } from './processRunListQuery'

/** Whether a project is another project's or a group's tools: never shown as a project of its own. Pure. */
export function isToolsProject(project: Pick<ToolsProjectLike, 'id' | 'toolsOf'>): boolean {
  return project.toolsOf !== undefined && project.toolsOf !== null
}

/**
 * The projects a person sees: every list, nav, picker, count and search goes
 * through this, so a tools project never shows as a project. The same list
 * back when none is hidden. Pure.
 */
export function visibleProjects<T extends Pick<ToolsProjectLike, 'id' | 'toolsOf'>>(
  projects: readonly T[],
): T[] {
  return projects.some(isToolsProject) ? projects.filter((p) => !isToolsProject(p)) : [...projects]
}

function toolsIdsOf(projects: readonly Pick<ToolsProjectLike, 'id' | 'toolsOf'>[]): Set<string> {
  return new Set(projects.filter(isToolsProject).map((p) => p.id))
}

/** Project ids with every tools project's left out, in their order. Pure. */
export function visibleProjectIds(
  ids: readonly string[],
  projects: readonly Pick<ToolsProjectLike, 'id' | 'toolsOf'>[],
): string[] {
  const hidden = toolsIdsOf(projects)
  return ids.filter((id) => !hidden.has(id))
}

/**
 * Groups as a person sees them: each one's projects without its tools
 * projects. A group with none to hide is the same object, so a memo holds. Pure.
 */
export function visibleGroups<G extends ToolsGroupLike>(
  groups: readonly G[],
  projects: readonly Pick<ToolsProjectLike, 'id' | 'toolsOf'>[],
): G[] {
  const hidden = toolsIdsOf(projects)
  if (hidden.size === 0) return [...groups]
  return groups.map((group) =>
    group.projects.some((id) => hidden.has(id))
      ? { ...group, projects: group.projects.filter((id) => !hidden.has(id)) }
      : group,
  )
}

/**
 * A group's projects to save when a person edited the visible ones: theirs, in
 * their order, with the group's tools projects kept after them. Pure.
 */
export function groupProjectsKeepingTools(
  next: readonly string[],
  stored: readonly string[],
  projects: readonly Pick<ToolsProjectLike, 'id' | 'toolsOf'>[],
): string[] {
  const hidden = toolsIdsOf(projects)
  const kept = stored.filter((id) => hidden.has(id) && !next.includes(id))
  return [...next, ...kept]
}

/** Where the project at `visibleIndex` of a group's visible projects sits among all of them. Pure. */
export function storedGroupProjectIndex(
  stored: readonly string[],
  projects: readonly Pick<ToolsProjectLike, 'id' | 'toolsOf'>[],
  visibleIndex: number,
): number {
  const visible = visibleProjectIds(stored, projects)
  const id = visible[Math.min(Math.max(visibleIndex, 0), visible.length - 1)]
  return id === undefined ? visibleIndex : stored.indexOf(id)
}

/** Whether two owners are the same project or the same group. Pure. */
export function isSameOwner(a: ToolsOwner, b: ToolsOwner): boolean {
  if ('projectId' in a) return 'projectId' in b && a.projectId === b.projectId
  return 'groupId' in b && a.groupId === b.groupId
}

/** The tools project of an owner, among every project. Pure. */
export function toolsProjectOf<T extends Pick<ToolsProjectLike, 'id' | 'toolsOf'>>(
  projects: readonly T[] | undefined,
  owner: ToolsOwner,
): T | undefined {
  return projects?.find((p) => p.toolsOf !== undefined && isSameOwner(p.toolsOf, owner))
}

/** Whether an owner's tools are a project's or a group's. Pure. */
export function ownerToolsScope(owner: ToolsOwner): ToolsScope {
  return 'projectId' in owner ? 'project' : 'group'
}

/** What a person calls an owner's tools: its tools project's title, else "<Project> Tools" / "<Group> group tools". Pure. */
export function ownerToolsLabel(
  owner: ToolsOwner,
  ownerTitle: string,
  toolsProject?: Pick<ToolsProjectLike, 'title'>,
): string {
  return toolsProject?.title?.trim() || toolsTitleFor(ownerToolsScope(owner), ownerTitle)
}

/** The remote an owner's tools push to, once connected. Pure. */
export function toolsRemoteUrlOf(toolsProject: Pick<ToolsProjectLike, 'repo_url'> | undefined) {
  const url = toolsProject?.repo_url?.trim()
  return url ? url : undefined
}

/**
 * What a run's row names in a project's list when the run is not that
 * project's own: its home project's title (its id when the title is not
 * known), with the wrench when that home is the owner's tools. Nothing for a
 * run listed under its own project. Pure.
 */
export function processRunHome(
  run: { projectId?: string },
  listedProjectId: string,
  projects: readonly ToolsProjectLike[] | undefined,
): ProcessRunHome | undefined {
  if (!run.projectId || run.projectId === listedProjectId) return undefined
  const home = projects?.find((project) => project.id === run.projectId)
  return { label: home?.title || run.projectId, tools: home ? isToolsProject(home) : false }
}

/**
 * The scope a run opens in from a list: the list's own when the run is its
 * owner's tools, so the tools never open as a project; else the run's. Pure.
 */
export function processRunOpenScope(
  run: { projectId?: string; scope: WorkScope },
  listed: WorkScope,
  projects: readonly Pick<ToolsProjectLike, 'id' | 'toolsOf'>[] | undefined,
): WorkScope {
  const home = projects?.find((project) => project.id === run.projectId)
  return home && isToolsProject(home) ? listed : run.scope
}

/**
 * What a project's run list reads: its own runs, and its tools' runs beside
 * them once it has tools. Pure.
 */
export function ownerRunListRequest(
  projectId: string,
  projects: readonly ToolsProjectLike[] | undefined,
): ProcessRunListRequest {
  const tools = toolsProjectOf(projects, { projectId })
  return tools
    ? { scope: { kind: 'group', groupId: '', projectIds: [projectId, tools.id] }, filter: {} }
    : { scope: { kind: 'project', projectId }, filter: {} }
}

/** What a group's tools run list reads: the group tools' runs, or nothing before it has tools. Pure. */
export function groupToolsRunListRequest(
  toolsProjectId: string | undefined,
): ProcessRunListRequest {
  return toolsProjectId
    ? { scope: { kind: 'project', projectId: toolsProjectId }, filter: {} }
    : { scope: { kind: 'group', groupId: '', projectIds: [] }, filter: {} }
}

/** Each owner's tools to browse, the project's before the group's, named as a person calls them. Pure. */
export function toolsTreeRoots(
  listing: Pick<ToolsListing, 'owners'> | undefined,
  projects: readonly ToolsProjectLike[] | undefined,
): ToolsTreeRoot[] {
  return (listing?.owners ?? []).map((owner) => {
    const project = projects?.find((p) => p.id === owner.toolsProjectId)
    return {
      scope: owner.scope,
      toolsProjectId: owner.toolsProjectId,
      label: project?.title || owner.toolsProjectId,
      files: owner.files.map((relativePath) => ({ relativePath })),
    }
  })
}

/** The tools a reference points into: the first owner of its scope. Pure. */
export function toolsRootOfRef(
  ref: ToolsFileRef | undefined,
  roots: readonly ToolsTreeRoot[],
): ToolsTreeRoot | undefined {
  return ref ? roots.find((root) => root.scope === ref.tools) : undefined
}

/** A picked file as a reference: whose tools it is in, and its path. Pure. */
export function toolsFileRefOf(root: Pick<ToolsTreeRoot, 'scope'>, path: string): ToolsFileRef {
  return { tools: root.scope, path }
}

/** Whether a value is a tools file reference. Pure. */
export function asToolsFileRef(value: unknown): ToolsFileRef | undefined {
  return isToolsFileRef(value) ? value : undefined
}

/** The remote section as it opens: connected when the tools have a remote, else its entry. Pure. */
export function toolsRemoteInitial(url: string | undefined): ToolsRemoteView {
  return url ? { kind: 'connected', url, pending: false } : { kind: 'entry' }
}

/**
 * The remote section after one thing happened. A submit shows it connected at
 * once; a refusal takes it back to the form with the URL and why. Pure.
 */
export function toolsRemoteNext(view: ToolsRemoteView, event: ToolsRemoteEvent): ToolsRemoteView {
  switch (event.type) {
    case 'open':
      return view.kind === 'entry' ? { kind: 'form', url: '' } : view
    case 'cancel':
      return view.kind === 'form' ? { kind: 'entry' } : view
    case 'edit':
      return view.kind === 'form' ? { kind: 'form', url: event.url } : view
    case 'submit': {
      if (view.kind !== 'form') return view
      const url = view.url.trim()
      return url ? { kind: 'connected', url, pending: true } : view
    }
    case 'connected':
      return { kind: 'connected', url: event.url, pending: false }
    case 'refused':
      return { kind: 'form', url: event.url, error: event.error }
    case 'loaded':
      if (view.kind === 'connected' && view.pending) return view
      if (event.url) return { kind: 'connected', url: event.url, pending: false }
      return view.kind === 'form' ? view : { kind: 'entry' }
  }
}

/** Where a script step's script comes from: a fixed tools file, or a launch input. Pure. */
export function processScriptSource(step: Pick<ProcessStep, 'script'>): ProcessScriptSource {
  return step.script?.note !== undefined && step.script.tools === undefined ? 'input' : 'tools'
}

/** The launch inputs a script step can read its script from: a note or a tools file. Pure. */
export function processScriptInputChoices(
  definition: Pick<ProcessDefinition, 'inputs'>,
): { value: string; label: string }[] {
  return (definition.inputs ?? [])
    .filter((input) => PROCESS_SCRIPT_INPUT_KINDS.includes(input.kind))
    .map((input) => ({ value: input.name, label: input.label }))
}

/** A script step reading its script from a fixed tools file, its other settings kept. Pure. */
export function withProcessScriptTools(
  step: ProcessStep,
  ref: ToolsFileRef | undefined,
): ProcessStep {
  const { note: _note, tools: _tools, ...rest } = step.script ?? {}
  return { ...step, script: { ...rest, ...(ref ? { tools: ref } : {}) } }
}

/** A script step reading its script from a launch input, its other settings kept. Pure. */
export function withProcessScriptInput(step: ProcessStep, inputName: string): ProcessStep {
  const { note: _note, tools: _tools, ...rest } = step.script ?? {}
  return { ...step, script: { ...rest, note: inputName } }
}

/** Whose tools a scope picks from: a project's lookup (its own, then its group's), or a group's. Pure. */
export function toolsOwnerOfScope(scope: WorkScope | undefined): ToolsOwner | undefined {
  if (!scope) return undefined
  return scope.kind === 'group' ? { groupId: scope.groupId } : { projectId: scope.projectId }
}

/**
 * Whether a process's inputs pick a tools file anywhere, a variant's fields
 * included: a tools-file input, or a refs input, whose patch can be one. Pure.
 */
export function processInputsPickToolsFiles(
  inputs: readonly Pick<ProcessInput, 'kind' | 'fields'>[] | undefined,
): boolean {
  const picks = (kind: string) => PROCESS_TOOLS_FILE_INPUT_KINDS.includes(kind)
  return (inputs ?? []).some(
    (input) => picks(input.kind) || (input.fields ?? []).some((f) => picks(f.kind)),
  )
}

/** The highlighting a tools file is read with, by its extension. Pure. */
export function toolsFileLanguage(path: string): string {
  const ext = path.slice(path.lastIndexOf('.') + 1).toLowerCase()
  return TOOLS_FILE_LANGUAGES[ext] ?? 'text'
}

/**
 * How a project is named wherever it is shown: its title, or its id when the
 * title is not known; an owner's tools by their name, with the wrench. Pure.
 */
export function projectRefView(
  projectId: string,
  projects: readonly ToolsProjectLike[] | undefined,
): ProcessRunHome {
  const project = projects?.find((p) => p.id === projectId)
  return { label: project?.title || projectId, tools: project ? isToolsProject(project) : false }
}

/** The owner a project is the tools of; `undefined` for any other project. Pure. */
export function toolsOwnerOfProject(
  projectId: string | undefined,
  projects: readonly ToolsProjectLike[] | undefined,
): ToolsOwner | undefined {
  return projects?.find((p) => p.id === projectId)?.toolsOf ?? undefined
}

/** The owner's Tools tab, which opens on its tools. Pure. */
export function ownerToolsTabPath(owner: ToolsOwner): string {
  return 'projectId' in owner
    ? `/projects/${encodeURIComponent(owner.projectId)}/${OWNER_TOOLS_TAB}`
    : `/groups/${encodeURIComponent(owner.groupId)}/${OWNER_TOOLS_TAB}`
}

/**
 * An in-app path with the owner in place of its tools: a project's tools run
 * opens in the project, and anything else of an owner's tools — and a group's
 * tools run — opens the owner's Tools tab. Any other path is kept. Pure.
 */
export function toolsOwnerPath(
  path: string,
  projects: readonly ToolsProjectLike[] | undefined,
): string {
  const match = /^\/projects\/([^/?#]+)(.*)$/.exec(path)
  if (!match) return path
  const owner = toolsOwnerOfProject(decodeURIComponent(match[1]!), projects)
  if (!owner) return path
  const rest = match[2] ?? ''
  const base =
    'projectId' in owner
      ? `/projects/${encodeURIComponent(owner.projectId)}`
      : `/groups/${encodeURIComponent(owner.groupId)}`
  if (rest.startsWith(`/${CHAT_SEGMENT}/`)) return `${base}${rest}`
  if (rest.startsWith(`/${STORIES_SEGMENT}/`)) return `${ownerToolsTabPath(owner)}${rest}`
  if ('projectId' in owner && rest.startsWith(`/${PROCESS_RUNS_SEGMENT}/`)) return `${base}${rest}`
  return ownerToolsTabPath(owner)
}

/**
 * Where a chat's page sits: under its project or group, and a chat of an
 * owner's tools under that owner — its context, the tools' own, still names
 * the chat. Pure.
 */
export function chatRouteScope(
  context: { projectId?: string; groupId?: string },
  projects: readonly ToolsProjectLike[] | undefined,
): WorkScope | undefined {
  const owner = toolsOwnerOfProject(context.projectId, projects)
  if (owner) {
    return 'projectId' in owner
      ? { kind: 'project', projectId: owner.projectId }
      : { kind: 'group', groupId: owner.groupId }
  }
  if (context.groupId) return { kind: 'group', groupId: context.groupId }
  return context.projectId ? { kind: 'project', projectId: context.projectId } : undefined
}

/**
 * A story of an owner's tools, or one of its features, opened inside the
 * owner: `/projects/<owner>/tools/stories/<storyId>` (a group's under
 * `/groups/<groupId>`), a feature by the story page's feature param. Pure.
 */
export function toolsStoryPath(owner: ToolsOwner, storyId: string, featureId?: string): string {
  const path = `${ownerToolsTabPath(owner)}/${STORIES_SEGMENT}/${encodeURIComponent(storyId)}`
  return featureId ? `${path}?${FEATURE_LINK_PARAM}=${encodeURIComponent(featureId)}` : path
}

/** Where "Open git" goes for a project: its Git tab, or its owner's Tools tab for an owner's tools. Pure. */
export function projectGitPath(
  projectId: string,
  projects: readonly ToolsProjectLike[] | undefined,
): string {
  const owner = toolsOwnerOfProject(projectId, projects)
  return owner ? ownerToolsTabPath(owner) : `/projects/${encodeURIComponent(projectId)}/git`
}

/** Where "Remote in Settings" goes: the owner's Settings, opened on its tools' remote section. Pure. */
export function toolsRemoteSettingsPath(owner: ToolsOwner): string {
  const base =
    'projectId' in owner
      ? `/projects/${encodeURIComponent(owner.projectId)}`
      : `/groups/${encodeURIComponent(owner.groupId)}`
  return `${base}/settings#${TOOLS_REMOTE_SECTION_ID}`
}
