import type { ProcessGroupBuildMode } from 'thefactory-tools/types'
import type { GroupLaunchLiveCheckMetadata } from './liveCheckLaunchTypes'
import type { GroupLaunchLiveTestsMetadata } from './liveBackendLaunchTypes'
import type {
  CreateGroupStoryData,
  ExternalRef,
  ListGroupStoriesResponses,
  ListProjectGroupStoriesResponses,
  ListStoryGroupStoriesResponses,
  PreviewGroupStoryRunResponses,
  RunGroupStoryData,
} from '../api'
import type { TicketLaunchMove, TicketMoveDecision, TicketMoveOutcome } from './groupTicketTypes'
import type { StatusPickerValue } from './status'

/** A group story with its parts read now: what the group's Stories tab and its page show. */
export type GroupStoryView = ListGroupStoriesResponses[200][number] & {
  externalIds?: ExternalRef[]
}

/** One part of a group story as its page shows it. */
export type GroupStoryPartView = GroupStoryView['partViews'][number]

/** One story a group story links, as its page shows it: tracked only, never run. */
export type GroupStoryLinkView = GroupStoryView['linkViews'][number]

/** A group story's latest group run. */
export type GroupStoryRunSummary = NonNullable<GroupStoryView['latestRun']>

/** A group story a story is a part of — what the story's header links back to. */
export type GroupStoryMembership = ListStoryGroupStoriesResponses[200][number]

/** The group stories each of a project's stories is a part of, by story id — what a story list's rows show. */
export type GroupStoryMembershipsByStory = ListProjectGroupStoriesResponses[200]

/** What creating or changing a group story sends. */
export type GroupStoryWriteBody = NonNullable<CreateGroupStoryData['body']>

/** What running a group story sends: the agent, a cap per part, each part's branch. */
export type GroupStoryRunBody = NonNullable<RunGroupStoryData['body']> & {
  /** The moves the person approved; left out to launch without moving any ticket. */
  ticketMoves?: TicketMoveDecision[]
  /** The live checks switched on, by project id then feature id. */
  liveChecks?: GroupLaunchLiveCheckMetadata['liveChecks']
  /** The features whose live tests run, by project id; a project all switched off is empty. */
  liveTests?: GroupLaunchLiveTestsMetadata['liveTests']
}

/** A group run that started from its group story. */
export interface GroupStoryRunStartedAnswer {
  groupRunId: string
  message: string
  /** What came of each ticket's move. */
  ticketMoves?: TicketMoveOutcome[]
}

/** What running a group story would start. */
export type GroupStoryRunPreview = PreviewGroupStoryRunResponses[200] & {
  ticketMoves?: TicketLaunchMove[]
  buildMode?: ProcessGroupBuildMode
}

/** One column of a group story's page: the parts that run side by side in a step. */
export interface GroupStoryStepColumn {
  /** 1 first. */
  step: number
  parts: GroupStoryPartView[]
}

/** How a part is had, on the group story form: one of its project's stories, or a new one. */
export type GroupStoryPartChoice = 'existing' | 'new'

/** One part on the group story form: a story of a project, in run order among its project's parts. */
export interface GroupStoryFormRow {
  /** Stable on the form: the story id of a part read from a group story, `new-<n>` for one added. */
  key: string
  projectId: string
  projectTitle: string
  choice: GroupStoryPartChoice
  /** With `existing`: the project's story picked. */
  storyId?: string
  /** With `new`: its title; the group story's own when blank. */
  newStoryTitle?: string
  /** The other projects' parts it needs first, by their keys. */
  needs: string[]
}

/** One story the group story tracks without running, on its form. */
export interface GroupStoryFormLink {
  key: string
  projectId: string
  projectTitle: string
  /** The project's story picked; absent until one is. */
  storyId?: string
}

/** The group story form as the person fills it. */
export interface GroupStoryForm {
  title: string
  description: string
  /** The projects parts and links can be added in: the group's members, and any a part or link is in. */
  projects: GroupStoryMemberProject[]
  /** Its parts; one project's run in the order they are here. */
  rows: GroupStoryFormRow[]
  links: GroupStoryFormLink[]
}

/** Which ways a part can move among its project's parts. */
export interface GroupStoryFormPartMoves {
  up: boolean
  down: boolean
}

/** A member project, as the form lists it. */
export interface GroupStoryMemberProject {
  id: string
  title: string
}

/** What a group story's latest run is doing, as the Stories tab filters by it. */
export type GroupStoryRunState = 'running' | 'needs-you' | 'waiting' | 'not-running'

/** The Stories tab's run filter: any run, or one state. */
export type GroupStoryRunFilter = 'all' | GroupStoryRunState

/** How the Stories tab orders its group stories: the group's own order, or by status. */
export type GroupStorySorting = 'order_asc' | 'order_desc' | 'status_asc' | 'status_desc'

/** How the Stories tab lays its group stories out: rows, or columns by status. */
export type GroupStoryListLayout = 'list' | 'board'

/** What the Stories tab shows: its search, status, project and run filters, its order and its layout. */
export interface GroupStoryListFilter {
  /** Matched against the position, title, description, and each part's project and story. */
  query: string
  status: StatusPickerValue
  /** Only group stories with a part in this project; every one when absent. */
  projectId?: string
  run: GroupStoryRunFilter
  sortBy: GroupStorySorting
  layout: GroupStoryListLayout
}

/** The part of the Stories tab's filter remembered across sessions: its status and run filters, order and layout. */
export type GroupStoryListView = Pick<GroupStoryListFilter, 'status' | 'run' | 'sortBy' | 'layout'>

/** A group story's Run button: whether it can be pressed and what it says, or why not. */
export interface GroupStoryRunButton {
  disabled: boolean
  label: string
}

/** Which parts of a group story's page are open: its Parts, its Overview and the Overview's sections by key. */
export interface GroupStoryFolds {
  parts: boolean
  overview: boolean
  sections: readonly string[]
}

/** A group story page's folds and the ways to change them. */
export interface GroupStoryFoldControls {
  folds: GroupStoryFolds
  toggleParts: () => void
  toggleOverview: () => void
  toggleSection: (key: string) => void
  /** Open exactly these Overview sections, folding the rest — Expand all / Collapse all. */
  setSections: (keys: readonly string[]) => void
}
