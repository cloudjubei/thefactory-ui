import type {
  GetGroupGitStatusResponse,
  GetGroupKnowledgeOverviewResponse,
  ListGroupFilesResponse,
} from '../api'

/** What a group's Files tab reads of each member: the entries at the top of its checkout. */
export type GroupFilesRead = ListGroupFilesResponse['members'][number]

/** What a group's Git tab reads of each member: its status and the branch it is on. */
export type GroupGitRead = GetGroupGitStatusResponse['members'][number]

/** What a group's Knowledge tab reads of each member: its stored overview. */
export type GroupKnowledgeRead = GetGroupKnowledgeOverviewResponse['members'][number]

/** How a member's line reads: as usual, asking to be looked at, or with nothing to show. */
export type GroupMemberTabTone = 'neutral' | 'attention' | 'muted'

/** One member as a group's Files, Git or Knowledge tab lists it; it opens the member's own tab inside the group. */
export type GroupMemberTabRow = {
  projectId: string
  title: string
  /** One line about the member in this tab. */
  detail: string
  /** The branch it is on — Git only. */
  branch?: string
  tone: GroupMemberTabTone
}
