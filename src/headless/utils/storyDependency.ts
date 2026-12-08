import { parseReferenceToken } from 'thefactory-tools/utils'

import type { GetStoryResponse } from '../api/generated'
import type { StoryStatus } from './status'
import { isToolsProject } from './ownerTools'
import type { ToolsProjectLike } from './ownerToolsTypes'
import { DEPENDENCY_LOADING_DISPLAY, DEPENDENCY_MISSING_NUMBER } from './storyDependencyConstants'
import type {
  DependencyElsewhere,
  DependencyResolution,
  ForeignDependency,
  ForeignStoriesState,
  InvalidRefError,
  ResolvedDependency,
  ResolvedRef,
  StoryLookup,
} from './storyDependencyTypes'

type WorkDependency = { projectId?: string; storyId: string; featureId?: string }

/** A dependency read with the reference grammar's `#` form; `undefined` when it is no story or feature id. */
function workDependency(dependency: string): WorkDependency | undefined {
  if (dependency.trim() !== dependency) return undefined
  const parsed = parseReferenceToken(`#${dependency}`)
  if (parsed?.type !== 'reference') return undefined
  const { reference } = parsed
  if (reference.kind !== 'story' && reference.kind !== 'feature') return undefined
  return {
    ...(reference.projectId ? { projectId: reference.projectId } : {}),
    storyId: reference.storyId,
    ...(reference.kind === 'feature' ? { featureId: reference.featureId } : {}),
  }
}

function written(work: WorkDependency): string {
  const project = work.projectId ? `${work.projectId}/` : ''
  return `${project}${work.storyId}${work.featureId ? `.${work.featureId}` : ''}`
}

/** A project's stories, by id and by their 1-based place in the list. */
export function storyLookup(stories: readonly GetStoryResponse[]): StoryLookup {
  const byId = new Map<string, GetStoryResponse>()
  const positions = new Map<string, number>()
  stories.forEach((s, i) => {
    byId.set(s.id, s)
    positions.set(s.id, i + 1)
  })
  return { byId, positions }
}

/** The project, story and feature a dependency names, when it is qualified with a project other than the one in view. */
export function foreignDependency(
  dependency: string,
  activeProjectId: string | null | undefined,
): ForeignDependency | undefined {
  const work = workDependency(dependency)
  if (!work?.projectId || work.projectId === activeProjectId) return undefined
  return { ...work, projectId: work.projectId }
}

/** A dependency as the project in view writes it: without its own project before it. */
export function withoutOwnProject(
  dependency: string,
  activeProjectId: string | null | undefined,
): string {
  const work = workDependency(dependency)
  if (!work?.projectId || work.projectId !== activeProjectId) return dependency
  return written({
    storyId: work.storyId,
    ...(work.featureId ? { featureId: work.featureId } : {}),
  })
}

/** A story or feature found in a project's stories, displayed by its place, with the project it is in when that is not the one in view. */
export function resolveInLookup(
  lookup: StoryLookup,
  storyId: string,
  featureId: string | undefined,
  id: string,
  elsewhere?: DependencyElsewhere,
): ResolvedRef | InvalidRefError {
  const story = lookup.byId.get(storyId)
  if (!story) return { id, code: 'STORY_NOT_FOUND', message: "Story wasn't found" }
  const storyAt = lookup.positions.get(story.id) ?? '?'
  if (featureId === undefined) {
    return { kind: 'story', id, storyId, story, display: `${storyAt}`, ...elsewhere }
  }
  const featureAt = story.features.findIndex((f) => f.id === featureId)
  const feature = story.features[featureAt]
  if (!feature) return { id, code: 'FEATURE_NOT_FOUND', message: "Feature wasn't found" }
  return {
    kind: 'feature',
    id,
    storyId,
    featureId,
    story,
    feature,
    display: `${storyAt}.${featureAt + 1}`,
    ...elsewhere,
  }
}

/** Another project's story or feature: loading until its project's stories are in, missing only once they are and it is not among them. */
export function resolveForeignDependency(
  dependency: ForeignDependency,
  state: ForeignStoriesState | undefined,
  projectName: string,
): DependencyResolution {
  const id = written(dependency)
  const { projectId } = dependency
  if (!state || state.status === 'loading') {
    return {
      id,
      code: 'LOADING',
      message: `Loading ${projectName}'s stories`,
      projectId,
      projectName,
    }
  }
  if (state.status === 'failed') {
    return { id, code: 'PROJECT_NOT_FOUND', message: `Project ${projectName} wasn't found` }
  }
  return resolveInLookup(state.lookup, dependency.storyId, dependency.featureId, id, {
    projectId,
    projectName,
  })
}

/** A resolved dependency as its chip shows it; `null` when it was not found. */
export function dependencyChipOf(resolution: DependencyResolution): ResolvedDependency | null {
  if ('code' in resolution) {
    if (resolution.code !== 'LOADING') return null
    return { kind: 'loading', display: DEPENDENCY_LOADING_DISPLAY, project: resolution.projectName }
  }
  const where = resolution.projectId
    ? { projectId: resolution.projectId, project: resolution.projectName ?? resolution.projectId }
    : {}
  if (resolution.kind === 'feature') {
    const f = resolution.feature
    return {
      kind: 'feature',
      display: resolution.display,
      storyId: resolution.storyId,
      featureId: resolution.featureId,
      feature: {
        id: f.id,
        title: f.title,
        description: f.description,
        status: f.status,
        blockers: f.blockers,
      },
      ...where,
    }
  }
  const s = resolution.story
  return {
    kind: 'story',
    display: resolution.display,
    storyId: resolution.storyId,
    story: {
      id: s.id,
      title: s.title,
      description: s.description,
      status: s.status,
      blockers: s.blockers,
    },
    ...where,
  }
}

/**
 * The status a feature shows: a pending feature reads as blocked while anything
 * it, or its story `storyId`, waits on is not done yet, so a feature waiting on
 * a blocker never looks ready to work. Work elsewhere is done only once it is
 * merged; a feature of its own story counts once reviewable, since the story's
 * run builds on it. Any other status shows as it is; a blocker that cannot be
 * resolved counts as nothing. Pure.
 */
export function featureShownStatus(
  status: StoryStatus,
  featureBlockers: readonly DependencyResolution[],
  storyBlockers: readonly DependencyResolution[],
  storyId: string,
): StoryStatus {
  if (status !== 'pending') return status
  const waits = [...featureBlockers, ...storyBlockers].some((b) => {
    if (!('kind' in b)) return false
    if (b.kind === 'story') return b.story.status !== 'done'
    if (b.feature.status === 'done') return false
    return !(b.feature.status === 'reviewable' && b.storyId === storyId)
  })
  return waits ? 'blocked' : status
}

/** The story a resolved reference found — its own or the one its feature is in — in whichever project it lives; `undefined` while loading or when it was not found. */
export function storyOfResolution(resolution: DependencyResolution): GetStoryResponse | undefined {
  return 'story' in resolution ? resolution.story : undefined
}

/**
 * A dependency as its chip shows it, never naming an owner's tools by their
 * project id: a story or feature of a tools project shows the tools' name with
 * the wrench and its number, and one not found there shows the name and `?`.
 * Anything else not found shows as it was written. Pure.
 */
export function dependencyChipFor(
  resolution: DependencyResolution,
  dependency: string,
  projects: readonly ToolsProjectLike[] | undefined,
): ResolvedDependency {
  const chip = dependencyChipOf(resolution)
  const projectId =
    (chip && 'projectId' in chip ? chip.projectId : undefined) ??
    ('projectId' in resolution && typeof resolution.projectId === 'string'
      ? resolution.projectId
      : undefined) ??
    workDependency(dependency)?.projectId
  const tools = projects?.find((p) => p.id === projectId && isToolsProject(p))
  if (!tools) return chip ?? { kind: 'missing', display: dependency }
  const project = tools.title || tools.id
  if (!chip || chip.kind === 'missing') {
    return { kind: 'missing', display: DEPENDENCY_MISSING_NUMBER, project, tools: true }
  }
  return { ...chip, project, tools: true }
}
