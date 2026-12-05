/** The words of a leg's settings: where a leg that is not running starts. */
export const PROCESS_GROUP_LEG_SETTINGS_COPY = {
  action: 'Leg settings',
  parkAction: 'Change its base',
  title: (projectId: string): string => `Where ${projectId} starts`,
  base: 'Base branch',
  baseHint:
    'The branch its work is cut from and goes back into. Leave empty for the project’s usual branch.',
  stack: 'Stack on',
  stackHint: 'Start on an earlier leg’s held branch instead of the base branch.',
  stackNone: 'Nothing — start from the base branch',
  save: 'Save',
  cancel: 'Cancel',
  unchanged: 'Nothing changed.',
  failed: 'The leg’s base could not be changed.',
} as const
