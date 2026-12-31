import { TEMPLATE_FIXED_TABS } from 'thefactory-tools/constants'
import { templateTabsOf } from 'thefactory-tools/utils'

import type { ProjectView, ProjectViewChoice, ProjectViewFlags } from './projectViewTypes'

/** Whether the project is itself a template. Pure. */
export function projectIsTemplate(metadata: ProjectViewFlags): boolean {
  return metadata?.isTemplate === true
}

/**
 * Where the person chooses the project's view: a template's developer at the
 * top of the sidebar, someone who made a project from one in its Settings, and
 * nowhere for any other project. Pure.
 */
export function projectViewChoice(metadata: ProjectViewFlags): ProjectViewChoice | undefined {
  if (projectIsTemplate(metadata)) return 'switch'
  const provenance = metadata?.templateProvenance
  return provenance && typeof provenance === 'object' ? 'setting' : undefined
}

/**
 * The view a project is shown in: the person's pick, else Dev for a template
 * and Template for a project made from one. A project that is neither is
 * always shown in Dev, whatever was picked while it was one. Pure.
 */
export function projectViewOf(metadata: ProjectViewFlags, pick?: ProjectView): ProjectView {
  const choice = projectViewChoice(metadata)
  if (!choice) return 'dev'
  return pick ?? (choice === 'switch' ? 'dev' : 'template')
}

/** A stored pick as a view; `undefined` for anything else. Pure. */
export function readProjectView(raw: string | null | undefined): ProjectView | undefined {
  return raw === 'dev' || raw === 'template' ? raw : undefined
}

/** Whether a tab is always among a template's, so its tick cannot be taken off. Pure. */
export function isTemplateFixedTab(tab: string): boolean {
  return (TEMPLATE_FIXED_TABS as readonly string[]).includes(tab)
}

/** The metadata with a tab ticked or unticked, every picked tab stated. Pure. */
export function withTemplateTab<T extends Record<string, unknown>>(
  metadata: T,
  tab: string,
  on: boolean,
): T & { templateTabs: string[] } {
  const rest = templateTabsOf(metadata).filter((key) => key !== tab)
  const templateTabs = templateTabsOf({ templateTabs: on ? [...rest, tab] : rest })
  return { ...metadata, templateTabs }
}

/** Whether the template's users get this tab. Pure. */
export function isTemplateTabPicked(tab: string, metadata: ProjectViewFlags): boolean {
  return (templateTabsOf(metadata) as string[]).includes(tab)
}
