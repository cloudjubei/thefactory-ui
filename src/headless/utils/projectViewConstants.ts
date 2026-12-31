import type { ProjectView } from './projectViewTypes'

/** The Dev / Template switch, in its order. */
export const PROJECT_VIEW_OPTIONS: readonly { value: ProjectView; label: string }[] = [
  { value: 'dev', label: 'Dev' },
  { value: 'template', label: 'Template' },
]

export const PROJECT_VIEW_COPY = {
  switchLabel: 'View',
  hint: { dev: 'Everything, as you build it.', template: 'As its user sees it.' },
  fullView: 'Full view',
  fullViewHint: 'Show every tab, the runs and all badges. Only changes what you see here.',
  isTemplate: 'This project is a template',
  isTemplateHint: 'People can make their own project from it.',
  tabs: 'Template',
  tabsHint:
    'Tabs people get in a project made from this template. App and Settings are always there.',
  saveFailed: 'That change was not kept. Please try again.',
} as const
