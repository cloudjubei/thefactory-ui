/** The story choice that starts one in the picked project from the group story. */
export const GROUP_RUN_ADD_LEG_FROM_GROUP_STORY = 'from-group-story'

/** The "starts after" choice of none: it starts straight away. */
export const GROUP_RUN_ADD_LEG_NO_AFTER = 'none'

export const GROUP_RUN_ADD_LEG_TEXT = {
  button: 'Add a repo',
  title: 'Add a repo',
  project: 'Repo',
  projectPlaceholder: 'Choose a repo',
  joins: (groupTitle: string) => `Joins ${groupTitle}`,
  story: 'Story',
  storyPlaceholder: 'Choose a story',
  fromGroupStory: 'Start one from the group story',
  storiesLoading: 'Reading its stories…',
  storiesNone: 'No story there has work left. Start one from the group story.',
  storiesNoneNoGroupStory: 'No story there has work left. Add one in that project first.',
  after: 'Starts after',
  afterNone: 'Straight away',
  confirm: 'Add repo',
  cancel: 'Cancel',
  adding: (projectTitle: string) => `Adding ${projectTitle}…`,
  failed: 'The repo could not be added.',
  summary: (input: {
    projectTitle: string
    /** The story it works on; none for one started from the group story. */
    storyTitle?: string
    joins?: string
    after?: string
  }) =>
    [
      input.storyTitle
        ? `Adds ${input.projectTitle} working on “${input.storyTitle}”.`
        : `Adds ${input.projectTitle} on a new story started from the group story.`,
      input.joins ? `${input.projectTitle} joins ${input.joins} first.` : undefined,
      input.after ? `It starts once ${input.after} is ready.` : 'It starts straight away.',
    ]
      .filter(Boolean)
      .join(' '),
  partOf: (title: string) => `Part of the group story “${title}”.`,
} as const
