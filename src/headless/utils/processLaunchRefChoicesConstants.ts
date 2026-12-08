/** Every word of a ref field's suggestions. */
export const PROCESS_LAUNCH_REF_COPY = {
  branches: 'Branches',
  commits: 'Recent commits',
  current: 'Current',
  remote: 'Remote',
  search: 'Search branches and commits',
  use: (ref: string): string => `Use ${ref}`,
  clear: 'Clear',
} as const

/** How many recent commits a ref field offers. */
export const PROCESS_LAUNCH_REF_COMMITS = 30

/** How many characters of a sha a ref field shows. */
export const PROCESS_LAUNCH_REF_SHORT_SHA = 7

/** How long a repo's refs, once read, serve every ref field before they are read again. */
export const PROCESS_LAUNCH_REF_FRESH_MS = 60_000
