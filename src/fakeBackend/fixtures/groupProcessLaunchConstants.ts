/** What the backend says when the group's form leaves out what to look at. */
export const FAKE_GROUP_FOCUS_REQUIRED = 'What to look at is required.'

/** What the backend says of a process with a step a group's run cannot take. */
export const FAKE_GROUP_RUN_NEEDS_CHECKOUT = (processName: string, stepName: string): string =>
  `Process "${processName}" cannot run for a group: step "${stepName}" works in a project's checkout. A group's run changes code only through a nested process step, run as one leg per member project.`

/** What the backend says when a group's run reaches its legs step with no group story. */
export const FAKE_GROUP_LEGS_UNPLANNED =
  '"Build in each project" runs one leg per part of the run\'s group story, and the run has none: its planning step wrote no group story. Run the planning step again, or start the run again with a group story picked.'
