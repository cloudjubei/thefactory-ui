import { describe, expect, it } from 'vitest'
import type { DesignIndex } from '../api'
import {
  chatMadeItems,
  designDraftCases,
  designProposalCallView,
  designProposalDescription,
  groupStoryLinkOf,
  isDesignProposalTool,
} from './chatMadeLinks'
import { CHAT_MADE_TEXT } from './chatMadeLinksConstants'

const call = (name: string, result: unknown, args: unknown = {}, resultType = 'success') => ({
  name,
  args,
  result,
  resultType,
  projectId: 'web',
  groupId: 'g1',
})

const AGENT_PROPOSAL = {
  id: 'p1',
  title: 'Builder — faction chips',
  status: 'open',
  entries: [
    { id: 'e1', screen: 'Builder', variant: 'Light' },
    { id: 'e2', screen: 'Builder', variant: 'Dark' },
    { id: 'e3', screen: 'Cards', variant: 'Light' },
  ],
}

describe('isDesignProposalTool', () => {
  it.each([
    ['proposeDesign', true],
    ['proposeDesignDraft', true],
    ['mcp__thefactory__chooseDesignProposal', true],
    ['viewDesignProposal', true],
    ['viewDesignState', false],
    ['addStory', false],
    [undefined, false],
  ])('%s → %s', (name, expected) => {
    expect(isDesignProposalTool(name)).toBe(expected)
  })
})

describe('chatMadeItems: design proposals', () => {
  it('reads a proposal the call answered with, its screens once each', () => {
    expect(chatMadeItems(call('proposeDesign', AGENT_PROPOSAL))).toEqual([
      {
        kind: 'design-proposal',
        proposal: {
          projectId: 'web',
          proposalId: 'p1',
          title: 'Builder — faction chips',
          screen: 'Builder, Cards',
        },
      },
    ])
  })

  it('reads every proposal a draft made, one per choice', () => {
    const items = chatMadeItems(
      call('proposeDesignDraft', [
        { ...AGENT_PROPOSAL, id: 'p1', title: 'Builder — Compact' },
        { id: 'p2', title: 'Builder — Roomy', entries: [] },
      ]),
    )
    expect(items).toEqual([
      {
        kind: 'design-proposal',
        proposal: {
          projectId: 'web',
          proposalId: 'p1',
          title: 'Builder — Compact',
          screen: 'Builder, Cards',
        },
      },
      {
        kind: 'design-proposal',
        proposal: { projectId: 'web', proposalId: 'p2', title: 'Builder — Roomy' },
      },
    ])
  })

  it('reads the proposal a decision wraps, and a stored proposal with no screen names', () => {
    const stored = { id: 'p3', title: 'Cards', entries: [{ id: 'e', target: { screenId: 's1' } }] }
    expect(
      chatMadeItems(call('sendBackDesignProposal', { proposal: stored, delivery: 'chat' })),
    ).toEqual([
      { kind: 'design-proposal', proposal: { projectId: 'web', proposalId: 'p3', title: 'Cards' } },
    ])
    expect(chatMadeItems(call('chooseDesignProposal', stored))).toHaveLength(1)
    expect(
      chatMadeItems(call('acceptDesignProposal', { proposal: stored, accepted: ['e'] }))[0],
    ).toMatchObject({ proposal: { proposalId: 'p3' } })
  })

  it('names the proposal an entry was looked at in, from the call', () => {
    expect(
      chatMadeItems(
        call(
          'viewDesignProposal',
          { proposal: 'Builder — chips', entry: { id: 'e1', screen: 'Builder' } },
          { proposalId: 'p9', entryId: 'e1' },
        ),
      ),
    ).toEqual([
      {
        kind: 'design-proposal',
        proposal: {
          projectId: 'web',
          proposalId: 'p9',
          title: 'Builder — chips',
          screen: 'Builder',
        },
      },
    ])
  })

  it('reads a result sent as JSON text, under an MCP name', () => {
    expect(
      chatMadeItems(call('mcp__thefactory__proposeDesign', JSON.stringify(AGENT_PROPOSAL))),
    ).toHaveLength(1)
    expect(chatMadeItems(call('proposeDesign', '{not json'))).toEqual([])
  })

  it('puts the proposal in the project the call names over the chat’s', () => {
    const items = chatMadeItems(call('proposeDesign', AGENT_PROPOSAL, { projectId: 'admin' }))
    expect(items[0]).toMatchObject({ proposal: { projectId: 'admin' } })
  })

  it('makes nothing without a project, a success, or an id', () => {
    expect(
      chatMadeItems({ ...call('proposeDesign', AGENT_PROPOSAL), projectId: undefined }),
    ).toEqual([])
    for (const resultType of ['running', 'require_confirmation', 'errored', 'not_allowed']) {
      expect(chatMadeItems(call('proposeDesign', AGENT_PROPOSAL, {}, resultType))).toEqual([])
    }
    expect(chatMadeItems(call('proposeDesign', { error: 'No app a1.' }))).toEqual([])
    expect(
      chatMadeItems(call('viewDesignProposal', { error: 'No proposal p9.' }, { proposalId: 'p9' })),
    ).toEqual([])
    expect(chatMadeItems(call('proposeDesign', [null, 3, { title: 'no id' }]))).toEqual([])
    expect(chatMadeItems(call('proposeDesign', undefined))).toEqual([])
  })
})

describe('chatMadeItems: stories, features and group stories', () => {
  it('reads the story a write answered with, or the whole story an older call returned', () => {
    const answer = { done: 'Added', storyId: 's1', story: { id: 's1', title: 'T' } }
    expect(chatMadeItems(call('addStory', answer))).toEqual([
      { kind: 'story', projectId: 'web', storyId: 's1' },
    ])
    expect(chatMadeItems(call('addStory', { id: 's2', title: 'Whole' }))).toEqual([
      { kind: 'story', projectId: 'web', storyId: 's2' },
    ])
    expect(chatMadeItems(call('addStory', answer, { projectId: 'be' }))[0]).toMatchObject({
      projectId: 'be',
    })
  })

  it('reads the feature a write answered with, or the last of an older whole story', () => {
    const answer = {
      done: 'Added',
      storyId: 's1',
      story: { id: 's1' },
      feature: { id: 'f2', title: 'F' },
    }
    expect(chatMadeItems(call('addFeature', answer))).toEqual([
      { kind: 'feature', projectId: 'web', storyId: 's1', featureId: 'f2' },
    ])
    expect(
      chatMadeItems(call('addFeature', { id: 's3', features: [{ id: 'a' }, { id: 'b' }] })),
    ).toEqual([{ kind: 'feature', projectId: 'web', storyId: 's3', featureId: 'b' }])
    expect(chatMadeItems(call('addFeature', { id: 's3', features: [] }))).toEqual([])
  })

  it('reads the group story made, in its own group or the chat’s', () => {
    expect(
      chatMadeItems(
        call('createGroupStory', { groupStoryId: 'gs1', groupId: 'g2', title: 'Sessions' }),
      ),
    ).toEqual([{ kind: 'group-story', groupId: 'g2', groupStoryId: 'gs1', title: 'Sessions' }])
    expect(chatMadeItems(call('createGroupStory', { groupStoryId: 'gs1' }))).toEqual([
      { kind: 'group-story', groupId: 'g1', groupStoryId: 'gs1' },
    ])
    expect(
      chatMadeItems({ ...call('createGroupStory', { groupStoryId: 'gs1' }), groupId: undefined }),
    ).toEqual([])
    expect(chatMadeItems(call('createGroupStory', { error: 'No parts.' }))).toEqual([])
  })

  it('makes nothing for a tool that makes nothing', () => {
    expect(chatMadeItems(call('getStory', { id: 's1' }))).toEqual([])
  })
})

describe('groupStoryLinkOf', () => {
  const origin = 'http://localhost:5173'
  it.each([
    ['/groups/g1/stories/gs1', { groupId: 'g1', groupStoryId: 'gs1' }],
    ['http://localhost:5173/groups/g1/stories/gs1/', { groupId: 'g1', groupStoryId: 'gs1' }],
    ['/groups/g%201/stories/gs%2F1', { groupId: 'g 1', groupStoryId: 'gs/1' }],
    ['https://example.com/groups/g1/stories/gs1', undefined],
    ['/groups/g1/stories', undefined],
    ['/groups/g1/stories/gs1/edit', undefined],
    ['/projects/p/stories/s1', undefined],
    ['/groups/%E0%A4%A/stories/x', undefined],
  ])('%s', (href, expected) => {
    expect(groupStoryLinkOf(href, origin)).toEqual(expected)
  })

  it('reads nothing without an origin to hold it to', () => {
    expect(groupStoryLinkOf('/groups/g1/stories/gs1', '')).toBeUndefined()
    expect(groupStoryLinkOf('/groups/g1/stories/gs1', 'not a url')).toBeUndefined()
  })
})

describe('designDraftCases', () => {
  const draft = (cases: string) =>
    `<html><script type="application/json" id="design-cases">${cases}</script></html>`

  it('labels each choice and each variant a draft declares', () => {
    expect(
      designDraftCases(
        draft(
          '{"choose":{"direction":["compact",{"id":"roomy","label":"Roomy"}]},"variants":{"mode":["light","dark"]}}',
        ),
      ),
    ).toEqual({ choices: ['Compact', 'Roomy'], variants: ['Light', 'Dark'] })
  })

  it('reads a draft with variants only as one choice', () => {
    expect(designDraftCases(draft('{"variants":{"mode":["light"]}}'))).toEqual({
      choices: [],
      variants: ['Light'],
    })
  })

  it('reads nothing from a draft that declares none or cannot be read', () => {
    expect(designDraftCases('<html></html>')).toBeUndefined()
    expect(designDraftCases(draft('{nope'))).toBeUndefined()
    expect(designDraftCases(undefined)).toBeUndefined()
  })
})

const INDEX = {
  version: 1,
  apps: [{ id: 'a1', name: 'Web', kind: 'product', aliases: [], createdAt: 0, updatedAt: 0 }],
  screens: [
    {
      id: 's1',
      appId: 'a1',
      name: 'Builder',
      kind: 'screen',
      aliases: [],
      uses: [],
      variants: ['Light'],
      createdAt: 0,
      updatedAt: 0,
    },
  ],
  states: [{ id: 'st1', screenId: 's1', name: 'Default', createdAt: 0, updatedAt: 0 }],
  versions: [],
  tidyPlans: [],
  proposals: [
    {
      id: 'p1',
      appId: 'a1',
      title: 'Builder — chips, renamed',
      status: 'sent-back',
      origin: { by: 'agent' },
      entries: [
        {
          id: 'e1',
          target: { screenId: 's1', stateId: 'st1' },
          variant: 'Light',
          source: {},
          links: [],
          pieces: [],
        },
        {
          id: 'e2',
          target: { screenName: 'Roster' },
          variant: 'Light',
          source: {},
          links: [],
          pieces: [],
        },
      ],
      pieces: [],
      createdAt: 0,
      updatedAt: 0,
    },
  ],
} as unknown as DesignIndex

describe('designProposalDescription', () => {
  const link = { kind: 'design' as const, projectId: 'web', proposalId: 'p1' }

  it('reads the proposal as the design has it now: title, screens and status', () => {
    expect(designProposalDescription(INDEX, true, link, { title: 'old' })).toEqual({
      kind: 'design',
      label: CHAT_MADE_TEXT.proposal,
      title: 'Builder — chips, renamed',
      facts: [
        { label: CHAT_MADE_TEXT.screen, value: 'Builder, Roster' },
        { label: CHAT_MADE_TEXT.status, value: 'Sent back' },
      ],
      link,
    })
  })

  it('reads what the call said while the design is read', () => {
    expect(
      designProposalDescription(undefined, false, link, { title: 'Builder', screen: 'Builder' }),
    ).toEqual({
      kind: 'design',
      label: CHAT_MADE_TEXT.proposal,
      title: 'Builder',
      facts: [{ label: CHAT_MADE_TEXT.screen, value: 'Builder' }],
      link,
    })
    expect(designProposalDescription(undefined, false, link)).toEqual({
      kind: 'design',
      label: CHAT_MADE_TEXT.proposal,
      loading: true,
      link,
    })
  })

  it('says a proposal the design no longer has is gone', () => {
    const gone = { ...link, proposalId: 'nope' }
    expect(designProposalDescription(INDEX, true, gone, { title: 'Was' })).toEqual({
      kind: 'design',
      label: CHAT_MADE_TEXT.proposal,
      title: 'Was',
      missing: true,
      link: gone,
    })
  })
})

describe('designProposalCallView', () => {
  const html =
    '<script type="application/json" id="design-cases">{"choose":{"look":["a","b"]}}</script>'

  it('reads what a draft proposes before it runs: title, screen, cases and why', () => {
    expect(
      designProposalCallView({
        name: 'proposeDesignDraft',
        args: { html, title: 'Builder — look', screenName: 'Builder', why: 'No screen fits' },
        result: undefined,
        resultType: 'require_confirmation',
        projectId: 'web',
      }),
    ).toEqual({
      title: 'Builder — look',
      screen: 'Builder',
      cases: { choices: ['A', 'B'], variants: [] },
      why: 'No screen fits',
      makes: true,
      proposals: [],
    })
  })

  it('reads the screens and files of proposed images, once each', () => {
    expect(
      designProposalCallView({
        name: 'proposeDesign',
        args: {
          title: 'Cards',
          entries: [
            { screenName: 'Cards', path: 'shots/a.png' },
            { screenName: 'Cards', url: 'https://x/b.png' },
            { screenName: 'Roster' },
          ],
        },
        result: undefined,
        resultType: 'running',
      }),
    ).toEqual({
      title: 'Cards',
      screen: 'Cards, Roster',
      file: 'a.png, b.png',
      makes: true,
      proposals: [],
    })
  })

  it('reads a draft from a file, and what it made once done', () => {
    expect(
      designProposalCallView({
        name: 'proposeDesignDraft',
        args: { path: 'drafts/look.html' },
        result: [{ id: 'p1', title: 'Look — A' }],
        resultType: 'success',
        projectId: 'web',
      }),
    ).toEqual({
      file: 'look.html',
      makes: true,
      proposals: [{ projectId: 'web', proposalId: 'p1', title: 'Look — A' }],
    })
  })

  it('reads a decision by the proposal it names', () => {
    expect(
      designProposalCallView({
        name: 'rejectDesignProposal',
        args: { proposalId: 'p1' },
        result: undefined,
        resultType: 'pending',
      }),
    ).toEqual({ makes: false, proposals: [] })
  })
})
