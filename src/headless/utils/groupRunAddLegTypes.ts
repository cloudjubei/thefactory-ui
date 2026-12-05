import type { Story } from '../api/generated'

/** What the person picked so far in "Add a repo". */
export interface GroupRunAddLegDraft {
  projectId?: string
  /** A story of that project, or {@link GROUP_RUN_ADD_LEG_FROM_GROUP_STORY}. */
  storyId?: string
  /** The leg it starts after; none: it starts straight away. */
  after?: string
}

/** A project a repo can be added from. */
export interface GroupRunAddLegProject {
  id: string
  title: string
}

/** What "Add a repo" is drawn from. */
export interface GroupRunAddLegInput {
  projects: readonly GroupRunAddLegProject[]
  /** The run's group's projects now; undefined while not read. */
  members: readonly string[] | undefined
  /** The picked project's stories; undefined while they are read. */
  stories: readonly Story[] | undefined
  storiesError?: string
  draft: GroupRunAddLegDraft
  /** Why the last add was refused. */
  error?: string
}

/** One choice in a list. */
export interface GroupRunAddLegOption {
  value: string
  label: string
  /** Said beside it, e.g. that the repo joins the group. */
  hint?: string
}

/** "Add a repo" as the dialog draws it. */
export interface GroupRunAddLegView {
  title: string
  projectLabel: string
  projects: GroupRunAddLegOption[]
  storyLabel: string
  stories: GroupRunAddLegOption[]
  /** Said in place of the stories while there is no list to pick from. */
  storiesNote?: string
  afterLabel: string
  after: GroupRunAddLegOption[]
  /** What adding it does, once a repo and a story are picked. */
  summary?: string
  confirm: string
  cancel: string
  canConfirm: boolean
  error?: string
}

/** What the group run page's "Add a repo" button says. */
export interface GroupRunAddLegButtonView {
  label: string
  /** Why the run takes no repo now; the button is off with it. */
  closed?: string
  /** While a repo is being added: what it says on the page. */
  adding?: string
}

/** A story to start in the picked project from the group story. */
export interface GroupRunAddLegStoryInput {
  title: string
  description: string
}

/** What the group run page's "Add a repo" holds. */
export interface GroupRunAddLegState {
  open: boolean
  draft: GroupRunAddLegDraft
  /** Each project's stories read so far, by project id. */
  stories: Readonly<Record<string, Story[]>>
  /** Why a project's stories could not be read, by project id. */
  storiesErrors: Readonly<Record<string, string>>
  /** The project being added, while it is. */
  adding?: string
  /** Why the last add was refused. */
  error?: string
}

/** Where a group run's new story comes from: its group, and its group story when it has one. */
export interface GroupRunAddLegTarget {
  groupId: string
  groupStoryId?: string
  /** The group's projects now; undefined while not read. */
  members: readonly string[] | undefined
}
