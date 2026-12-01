/** What a group's run stopped for want of a group story says, on its page. */
export const PROCESS_RUN_GROUP_STORY_COPY = {
  title: 'No group story',
  body: (stepName: string) => `“${stepName}” runs one leg per part of a group story. Pick one.`,
  placeholder: 'Pick a group story',
  attach: 'Attach',
  attached: (title: string) => `Attached “${title}” · starting the legs`,
  none: 'This group has no group story with parts yet.',
  failed: 'The group story could not be attached.',
} as const
