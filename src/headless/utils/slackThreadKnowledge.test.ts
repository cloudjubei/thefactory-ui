import { describe, expect, it } from 'vitest'
import {
  slackThreadKnowledgeBody,
  slackThreadKnowledgeView,
  slackThreadLinkProblem,
  slackThreadProjects,
  slackThreadStartLink,
} from './slackThreadKnowledge'
import type { SlackThreadKnowledgeInput, SlackThreadSaved } from './slackThreadKnowledgeTypes'

const MESSAGE = 'https://acme.slack.com/archives/C07REVIEWS/p1763380000123456'
const PROJECTS = [
  { id: 'web', title: 'Web' },
  { id: 'api', title: 'API' },
]
const CONNECTED = { kind: 'connected' as const, connectionId: 'slack-1', workspace: 'Acme' }

const SAVED: SlackThreadSaved = {
  document: {
    id: 'slack-thread-1',
    projectId: 'api',
    title: 'Login fails on Safari',
    permalink: MESSAGE,
    messageCount: 12,
    created: true,
  },
}

const input = (over: Partial<SlackThreadKnowledgeInput> = {}): SlackThreadKnowledgeInput => ({
  link: MESSAGE,
  projectId: undefined,
  projects: PROJECTS,
  state: {},
  connection: CONNECTED,
  ...over,
})

describe('slackThreadLinkProblem', () => {
  it('passes a Slack message link, with or without a thread query, spaces around it', () => {
    expect(slackThreadLinkProblem(MESSAGE)).toBeUndefined()
    expect(
      slackThreadLinkProblem(` ${MESSAGE}?thread_ts=1763380000.123456&cid=C07 `),
    ).toBeUndefined()
    expect(
      slackThreadLinkProblem('https://acme.enterprise.slack.com/archives/C1/p1763380000123456'),
    ).toBeUndefined()
  })

  it('refuses a channel link, another site, and plain http', () => {
    for (const link of [
      'https://acme.slack.com/archives/C07REVIEWS',
      'https://acme.atlassian.net/browse/OSC-1',
      'http://acme.slack.com/archives/C1/p1763380000123456',
      'not a link',
    ]) {
      expect(slackThreadLinkProblem(link)).toBe('That is not a link to a Slack message.')
    }
  })
})

describe('slackThreadStartLink', () => {
  it('starts from the watched thread when it is a message’s, else blank', () => {
    expect(slackThreadStartLink(MESSAGE)).toBe(MESSAGE)
    expect(slackThreadStartLink('https://acme.slack.com/archives/C07REVIEWS')).toBe('')
    expect(slackThreadStartLink(undefined)).toBe('')
  })
})

describe('slackThreadKnowledgeBody', () => {
  it('sends the trimmed link and the project, and the connection when known', () => {
    expect(
      slackThreadKnowledgeBody({
        permalink: ` ${MESSAGE} `,
        projectId: 'web',
        action: 'knowledge',
        connectionId: 'slack-1',
      }),
    ).toEqual({ permalink: MESSAGE, projectId: 'web', connectionId: 'slack-1' })
  })

  it('asks for a story in the same project, with no connection named when none is known', () => {
    expect(
      slackThreadKnowledgeBody({ permalink: MESSAGE, projectId: 'api', action: 'story' }),
    ).toEqual({ permalink: MESSAGE, projectId: 'api', story: {} })
  })
})

describe('slackThreadKnowledgeView', () => {
  it('picks the first project until one is chosen, and lets both actions go', () => {
    expect(slackThreadKnowledgeView(input())).toEqual({
      link: MESSAGE,
      projects: PROJECTS,
      projectId: 'web',
      canSave: true,
      signInAgain: false,
      noProjects: false,
    })
    expect(slackThreadKnowledgeView(input({ projectId: 'api' }))).toMatchObject({
      projectId: 'api',
    })
  })

  it('falls back to the first project when the chosen one left the group', () => {
    expect(slackThreadKnowledgeView(input({ projectId: 'gone' }))).toMatchObject({
      projectId: 'web',
    })
  })

  it('says what is wrong with a typed link, and nothing while the field is empty', () => {
    expect(slackThreadKnowledgeView(input({ link: 'https://x.com' }))).toMatchObject({
      linkProblem: 'That is not a link to a Slack message.',
      canSave: false,
    })
    const blank = slackThreadKnowledgeView(input({ link: '  ' }))
    expect(blank).toMatchObject({ canSave: false })
    expect(blank).not.toHaveProperty('linkProblem')
  })

  it('cannot save with no project in the group', () => {
    expect(slackThreadKnowledgeView(input({ projects: [] }))).toMatchObject({
      projectId: undefined,
      canSave: false,
      noProjects: true,
    })
  })

  it('cannot save before Slack is connected', () => {
    expect(
      slackThreadKnowledgeView(input({ connection: { kind: 'not-connected', canSignIn: true } })),
    ).toMatchObject({ canSave: false })
  })

  it('holds both actions while a save is on its way', () => {
    expect(slackThreadKnowledgeView(input({ state: { saving: 'story' } }))).toMatchObject({
      saving: 'story',
      canSave: false,
    })
  })

  it('says where the thread was saved, with its title, size and link', () => {
    expect(slackThreadKnowledgeView(input({ state: { saved: SAVED } })).saved).toEqual({
      line: 'Saved to API knowledge',
      document: 'Login fails on Safari · 12 messages',
      permalink: MESSAGE,
    })
  })

  it('says a thread saved before was updated, and names the story made', () => {
    const saved: SlackThreadSaved = {
      document: { ...SAVED.document, created: false, messageCount: 1, permalink: 'javascript:x' },
      story: { id: 's-9', projectId: 'web', title: 'Fix the Safari login' },
    }
    expect(slackThreadKnowledgeView(input({ state: { saved } })).saved).toEqual({
      line: 'Updated in API knowledge',
      document: 'Login fails on Safari · 1 message',
      story: { projectId: 'web', storyId: 's-9', title: 'Fix the Safari login' },
    })
  })

  it('names a project no longer in the group by its id', () => {
    const saved = { document: { ...SAVED.document, projectId: 'old' } }
    expect(slackThreadKnowledgeView(input({ state: { saved } })).saved?.line).toBe(
      'Saved to old knowledge',
    )
  })

  it('shows why a save failed, offering a new sign-in only when Slack asks for one', () => {
    const failure = { status: 409, message: 'Sign in again first.' }
    expect(slackThreadKnowledgeView(input({ state: { failure } }))).toMatchObject({
      error: 'Sign in again first.',
      signInAgain: false,
    })
    expect(
      slackThreadKnowledgeView(
        input({
          state: { failure },
          connection: { kind: 'sign-in-again', connectionId: 'slack-1', workspace: 'Acme' },
        }),
      ),
    ).toMatchObject({ error: 'Sign in again first.', signInAgain: true, canSave: true })
    expect(
      slackThreadKnowledgeView(
        input({
          state: { failure: { status: 502, message: 'Slack could not read it' } },
          connection: { kind: 'sign-in-again', connectionId: 'slack-1', workspace: 'Acme' },
        }),
      ),
    ).toMatchObject({ signInAgain: false })
  })
})

describe('slackThreadProjects', () => {
  it('lists the group’s projects in its order, by title, an unknown one by its id', () => {
    expect(
      slackThreadProjects(
        ['api', 'web', 'gone'],
        [
          { id: 'web', title: 'Web' },
          { id: 'api', title: 'API' },
          { id: 'other', title: 'Other' },
        ],
      ),
    ).toEqual([
      { id: 'api', title: 'API' },
      { id: 'web', title: 'Web' },
      { id: 'gone', title: 'gone' },
    ])
    expect(slackThreadProjects(undefined, [{ id: 'web', title: 'Web' }])).toEqual([])
  })
})
