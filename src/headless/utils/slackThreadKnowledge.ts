import { SLACK_THREAD_KNOWLEDGE_TEXT as TEXT } from './colleagueReviewSourceConstants'
import { slackMessageLink } from './colleagueReviewSource'
import type {
  SlackThreadKnowledgeBody,
  SlackThreadKnowledgeInput,
  SlackThreadKnowledgeView,
  SlackThreadProject,
  SlackThreadSave,
  SlackThreadSaved,
  SlackThreadSavedView,
} from './slackThreadKnowledgeTypes'

const SLACK_MESSAGE_LINK =
  /^https:\/\/[a-z0-9-]+(\.[a-z0-9-]+)*\.slack\.com\/archives\/[a-z0-9]+\/p\d{10,}(\?\S*)?$/i

const SIGN_IN_AGAIN_STATUS = 409

/** Why the text is not a link to a Slack message, or `undefined` when it is. Pure. */
export function slackThreadLinkProblem(text: string): string | undefined {
  return SLACK_MESSAGE_LINK.test(text.trim()) ? undefined : TEXT.notMessageLink
}

/** The link the box starts from: the watched thread when it is a message's, else nothing. Pure. */
export function slackThreadStartLink(watched: string | undefined): string {
  return watched && slackThreadLinkProblem(watched) === undefined ? watched : ''
}

/** The group's projects in its order, by title; one not known here by its id. Pure. */
export function slackThreadProjects(
  projectIds: readonly string[] | undefined,
  projects: readonly SlackThreadProject[],
): SlackThreadProject[] {
  return (projectIds ?? []).map((id) => ({
    id,
    title: projects.find((project) => project.id === id)?.title ?? id,
  }))
}

/** What a save sends: the trimmed link, the project, the connection when known, a story when asked. Pure. */
export function slackThreadKnowledgeBody(save: SlackThreadSave): SlackThreadKnowledgeBody {
  return {
    permalink: save.permalink.trim(),
    projectId: save.projectId,
    ...(save.connectionId ? { connectionId: save.connectionId } : {}),
    ...(save.action === 'story' ? { story: {} } : {}),
  }
}

function savedView(
  saved: SlackThreadSaved,
  projects: readonly SlackThreadProject[],
): SlackThreadSavedView {
  const { document: savedDocument, story } = saved
  const project =
    projects.find((candidate) => candidate.id === savedDocument.projectId)?.title ??
    savedDocument.projectId
  const permalink = slackMessageLink(savedDocument.permalink)
  return {
    line: savedDocument.created ? TEXT.saved(project) : TEXT.updated(project),
    document: TEXT.document(savedDocument.title, savedDocument.messageCount),
    ...(permalink ? { permalink } : {}),
    ...(story
      ? { story: { projectId: story.projectId, storyId: story.id, title: story.title } }
      : {}),
  }
}

/** The thread box as views draw it. Pure. */
export function slackThreadKnowledgeView(
  input: SlackThreadKnowledgeInput,
): SlackThreadKnowledgeView {
  const { link, projects, state, connection } = input
  const projectId = projects.some((project) => project.id === input.projectId)
    ? input.projectId
    : projects[0]?.id
  const linkProblem = link.trim() ? slackThreadLinkProblem(link) : TEXT.notMessageLink
  const canSave =
    linkProblem === undefined &&
    projectId !== undefined &&
    state.saving === undefined &&
    connection.kind !== 'not-connected'
  const { failure } = state
  return {
    link,
    ...(link.trim() && linkProblem ? { linkProblem } : {}),
    projects,
    projectId,
    canSave,
    ...(state.saving ? { saving: state.saving } : {}),
    ...(state.saved ? { saved: savedView(state.saved, projects) } : {}),
    ...(failure ? { error: failure.message } : {}),
    signInAgain: failure?.status === SIGN_IN_AGAIN_STATUS && connection.kind === 'sign-in-again',
    noProjects: projects.length === 0,
  }
}
