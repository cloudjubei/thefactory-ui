/** How a group run names the group's run whose step it carries out. */
export const PROCESS_GROUP_PARENT_COPY = {
  label: (runTitle: string | undefined, stepName: string | undefined): string =>
    `Part of ${runTitle ? `“${runTitle}”` : 'the group’s run'}${stepName ? ` · ${stepName}` : ''}`,
  action: 'Open the run',
} as const
