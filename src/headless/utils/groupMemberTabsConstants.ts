/** How long a group's member reads stay held after its tab is left, so a quick return re-reads nothing. */
export const GROUP_MEMBER_TAB_LINGER_MS = 0

/** How many of a member's top entries its Files line names before counting the rest. */
export const GROUP_FILES_ENTRIES_SHOWN = 4

/** The words a group's Files, Git and Knowledge tabs show, the same on every client. */
export const GROUP_MEMBER_TAB_TEXT = {
  switchLabel: 'Projects',
  empty: 'This group has no projects yet.',
  loading: 'Loading…',
  failed: 'Couldn’t read the group’s projects.',
  retry: 'Try again',
  filesEmpty: 'Empty',
  filesMore: (count: number) => `+${count}`,
  gitClean: 'No changes',
  gitChanges: (count: number) => (count === 1 ? '1 change' : `${count} changes`),
  gitMerging: 'Merging',
  gitFailed: 'Git couldn’t read it',
  knowledgeNone: 'No overview yet',
  knowledgeNoCheckout: 'No checkout here',
} as const
