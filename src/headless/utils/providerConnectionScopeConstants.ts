/** What Settings → Connections and the Used by editor say. */
export const CONNECTION_SCOPE_COPY = {
  usedBy: 'Used by',
  everywhere: 'Everywhere',
  nowhere: 'Not used anywhere',
  everywhereHint: 'Every group and project can use it.',
  chooseHint:
    'Only the groups and projects chosen can use it. A project also gets its main group’s.',
  nowhereHint: 'Nothing chosen: only Settings → Connections lists it.',
  groups: 'Groups',
  projects: 'Projects',
  groupTag: 'Group',
  projectTag: 'Project',
  editTitle: (name: string) => `Used by · ${name}`,
  saveFailed: 'Could not save Used by. Try again.',
  sectionTitle: 'Connections',
  sectionHint: (title: string) =>
    `Connections ${title} can use. Change who uses one in Settings → Connections.`,
  none: (title: string) => `No connections for ${title} yet.`,
  add: 'Add connection',
  addTitle: (title: string) => `New connection for ${title}`,
  notUsedHere: 'not used here',
} as const

/** How many names a Used by line shows before counting the rest. */
export const CONNECTION_SCOPE_LABEL_NAMES = 2

/** Between the names of a Used by line. */
export const CONNECTION_SCOPE_LABEL_SEPARATOR = ' · '

/** A group's type whose connections its projects also get. */
export const CONNECTION_SCOPE_MAIN_GROUP_TYPE = 'MAIN'

/** The ways the Used by editor can offer groups and projects; the first ships. */
export const USED_BY_LAYOUTS = ['pills', 'list'] as const

/** The Used by editor's layout that ships. */
export const USED_BY_DEFAULT_LAYOUT = 'pills'

/** What each Used by layout is called on the design board. */
export const USED_BY_LAYOUT_LABELS = {
  pills: 'Pills',
  list: 'Checklist',
} as const
