import type {
  SaveSlackThreadToKnowledgeData,
  SaveSlackThreadToKnowledgeResponse,
} from '../api/generated'
import type { SlackConnectionView } from './colleagueReviewSourceTypes'

/** What saving a Slack thread to knowledge sends. */
export type SlackThreadKnowledgeBody = SaveSlackThreadToKnowledgeData['body']

/** The knowledge document a thread became, and the story made beside it when asked. */
export type SlackThreadSaved = SaveSlackThreadToKnowledgeResponse

/** What the person asked for: the thread in knowledge, or a story too. */
export type SlackThreadAction = 'knowledge' | 'story'

/** What a save sends, as the person chose it. */
export interface SlackThreadSave {
  permalink: string
  projectId: string
  action: SlackThreadAction
  /** The Slack connection to read it through; absent, the backend picks the group's. */
  connectionId?: string
}

/** Why the last save did not go through, in the backend's words. */
export interface SlackThreadSaveFailure {
  status?: number
  message: string
}

/** Where saving a thread stands. */
export interface SlackThreadKnowledgeState {
  /** The save on its way. */
  saving?: SlackThreadAction
  /** The last save that went through. */
  saved?: SlackThreadSaved
  failure?: SlackThreadSaveFailure
}

/** A project a thread can be kept in. */
export interface SlackThreadProject {
  id: string
  title: string
}

/** What the thread box is drawn from. */
export interface SlackThreadKnowledgeInput {
  /** The link as typed. */
  link: string
  /** The project picked; absent or not among them, the first is used. */
  projectId: string | undefined
  /** The group's projects, in its order. */
  projects: readonly SlackThreadProject[]
  state: SlackThreadKnowledgeState
  /** How the person's Slack stands. */
  connection: SlackConnectionView
}

/** The last save as the box shows it. */
export interface SlackThreadSavedView {
  /** "Saved to Web knowledge", or "Updated in Web knowledge" for a thread saved before. */
  line: string
  /** The document's title and how many messages it holds. */
  document: string
  /** The thread in Slack: only an https link. */
  permalink?: string
  story?: { projectId: string; storyId: string; title: string }
}

/** The thread box: a link, a project, and its two actions. */
export interface SlackThreadKnowledgeView {
  link: string
  /** Why the typed link is not a Slack message's; absent while nothing is typed. */
  linkProblem?: string
  projects: readonly SlackThreadProject[]
  /** The project the thread goes to. */
  projectId: string | undefined
  /** Both actions can be pressed. */
  canSave: boolean
  saving?: SlackThreadAction
  saved?: SlackThreadSavedView
  /** Why the last save failed. */
  error?: string
  /** Only a new Slack sign-in gets the thread read: offered with the error. */
  signInAgain: boolean
  /** The group has no project to keep a thread in. */
  noProjects: boolean
}
