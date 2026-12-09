import type { ProcessGroupNewProjectRemote } from 'thefactory-tools/types'

/** A planned new project's words on the group plan. */
export const GROUP_PLAN_NEW_PROJECT_COPY = {
  title: 'New project',
  from: (project: string) => `from ${project}`,
  remoteShort: { github: 'GitHub', none: 'No remote' } satisfies Record<
    ProcessGroupNewProjectRemote,
    string
  >,
  remote: {
    github: 'A new GitHub repository',
    none: 'None: only its folder',
  } satisfies Record<ProcessGroupNewProjectRemote, string>,
  labels: {
    project: 'Project',
    title: 'Title',
    folder: 'Folder',
    setupFrom: 'Setup from',
    remote: 'Remote',
    order: 'Order',
  },
  first: 'First',
  step: (n: number) => `Step ${n}`,
  after: (names: string) => `after ${names}`,
  waitsFor: (names: string, many: boolean) => `${names} ${many ? 'wait' : 'waits'} for it`,
  noLeg: 'No leg works in it yet',
  failed: 'Creating it failed',
} as const

/** What the order strip is called, for a screen reader. */
export const GROUP_PLAN_ORDER_LABEL = 'The order the projects run in'
