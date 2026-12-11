import type {
  ProcessGroupNewProjectRemote,
  ProjectLicense,
  ProjectNpmAccess,
  ProjectRepoVisibility,
} from 'thefactory-tools/types'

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

/** A planned new project's publishing chips: what each choice is called, and each value. */
export const GROUP_PLAN_PUBLISHING_COPY = {
  fields: { visibility: 'Repo', license: 'Licence', npmAccess: 'npm' },
  chip: (field: string, value: string) => `${field}: ${value}`,
  values: {
    visibility: { private: 'Private', public: 'Public' } satisfies Record<
      ProjectRepoVisibility,
      string
    >,
    license: {
      'Apache-2.0': 'Apache-2.0',
      'FSL-1.1-ALv2': 'FSL-1.1-ALv2',
      UNLICENSED: 'Unlicensed',
    } satisfies Record<ProjectLicense, string>,
    npmAccess: {
      public: 'Public',
      restricted: 'Restricted',
      none: 'Not published',
    } satisfies Record<ProjectNpmAccess, string>,
  },
  change: (field: string) => `Change ${field}`,
} as const

/** What the order strip is called, for a screen reader. */
export const GROUP_PLAN_ORDER_LABEL = 'The order the projects run in'
