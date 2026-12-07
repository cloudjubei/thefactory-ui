import { isToolsProject } from './ownerTools'
import type { ToolsProjectLike } from './ownerToolsTypes'
import type { ChatToolsRef } from './chatToolsRefTypes'
import { DEPENDENCY_MISSING_NUMBER } from './storyDependencyConstants'
import type { DependencyResolution } from './storyDependencyTypes'

/**
 * The story or feature a chat is about when it lives in an owner's tools:
 * the tools' name and its number among the tools' own stories, read through
 * `resolve` (the stories context's resolver, which reads another project's
 * stories on demand). `undefined` for a chat of any other project. Pure.
 */
export function chatToolsRef(
  context: { projectId?: string; storyId?: string; featureId?: string },
  projects: readonly ToolsProjectLike[] | undefined,
  resolve: (dependency: string) => DependencyResolution,
): ChatToolsRef | undefined {
  if (!context.projectId || !context.storyId) return undefined
  const project = projects?.find((p) => p.id === context.projectId)
  if (!project || !isToolsProject(project)) return undefined
  const work = context.featureId ? `${context.storyId}.${context.featureId}` : context.storyId
  const resolved = resolve(`${context.projectId}/${work}`)
  const name = project.title || project.id
  if ('code' in resolved) return { name, ref: DEPENDENCY_MISSING_NUMBER }
  return {
    name,
    ref: resolved.display,
    story: resolved.story,
    ...(resolved.kind === 'feature' ? { feature: resolved.feature } : {}),
  }
}
