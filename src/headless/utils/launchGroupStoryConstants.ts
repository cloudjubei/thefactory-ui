/** What a group's launch says about the group story its legs run. */
export const LAUNCH_GROUP_STORY_COPY = {
  label: 'Group story',
  planner: 'The planner writes it',
  parts: (count: number): string => `${count} part${count === 1 ? '' : 's'}`,
  hint: (steps: readonly string[]): string =>
    `${steps.map((step) => `“${step}”`).join(', ')} runs once per part, in that part's project. Pick a group story, or let the run's planning step write one.`,
} as const

/** The picker's value for no group story picked: the run's planning step writes one. */
export const LAUNCH_GROUP_STORY_PLANNER_VALUE = 'planner'
