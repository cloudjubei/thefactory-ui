/** Why the real backend refuses a group edit, word for word. */
export const FAKE_GROUP_REFUSED = {
  referenceOnlyNotMembers: (projectIds: readonly string[]): string =>
    `Only a group's own projects can be reference only in it; not in the group: ${projectIds.join(', ')}.`,
} as const
