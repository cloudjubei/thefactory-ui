import { describe, expect, it } from 'vitest'

import { ticketUpdateCard, ticketUpdateDraftCard } from './ticketUpdate'
import { TICKET_UPDATE_COPY } from './ticketUpdateConstants'
import type {
  TicketUpdateData,
  TicketUpdateInReviewMove,
  TicketUpdateInReviewPlan,
  TicketUpdateState,
} from './ticketUpdateTypes'

const CHANNEL = {
  kind: 'channel' as const,
  name: 'proj-team',
  permalink: 'https://acme.slack.com/archives/C1',
}
const POSTED = {
  channel: 'C1',
  ts: '1700000500.000100',
  permalink: 'https://acme.slack.com/archives/C1/p1700000500000100',
  postedAt: '2026-11-20T10:00:00.000Z',
}
const data = (over: Partial<TicketUpdateData> = {}): TicketUpdateData => ({
  offered: true,
  label: 'Slack Message',
  text: 'ABC-1 Export everywhere\nAPI PR: https://github.com/acme/api/pull/7',
  channel: CHANNEL,
  problems: [],
  ...over,
})
const state = (over: Partial<TicketUpdateState> = {}): TicketUpdateState => ({
  data: data(),
  readError: null,
  posting: false,
  error: null,
  ...over,
})

describe('ticketUpdateCard', () => {
  it('shows a post with nothing in its way, ready to post to its channel by name', () => {
    expect(ticketUpdateCard(state())).toEqual({
      phase: 'ready',
      title: TICKET_UPDATE_COPY.title,
      label: 'Slack Message',
      text: data().text,
      segments: [{ text: data().text, unfilled: false }],
      where: TICKET_UPDATE_COPY.to('#proj-team'),
      channelLink: { label: TICKET_UPDATE_COPY.openChannel, url: CHANNEL.permalink },
      attachHint: TICKET_UPDATE_COPY.attachHint,
      problems: [],
      canPost: true,
      button: TICKET_UPDATE_COPY.post,
      confirm: {
        title: TICKET_UPDATE_COPY.confirmTitle('#proj-team'),
        body: TICKET_UPDATE_COPY.confirmBody,
        confirm: TICKET_UPDATE_COPY.confirm,
        cancel: TICKET_UPDATE_COPY.cancel,
      },
    })
  })

  it('shows nothing before the update is read, or while it is not offered', () => {
    expect(ticketUpdateCard(state({ data: undefined }))).toBeUndefined()
    expect(
      ticketUpdateCard(state({ data: data({ offered: false, problems: ['Waits.'] }) })),
    ).toBeUndefined()
  })

  it('marks a placeholder left in the post so it stands out', () => {
    const card = ticketUpdateCard(state({ data: data({ text: 'ABC-1 {{loom}}' }) }))
    expect(card?.segments).toEqual([
      { text: 'ABC-1 ', unfilled: false },
      { text: '{{loom}}', unfilled: true },
    ])
  })

  it('holds the post back with each reason while anything stands in its way', () => {
    const card = ticketUpdateCard(state({ data: data({ problems: ['One.', 'Two.'] }) }))
    expect(card).toMatchObject({ phase: 'blocked', canPost: false, problems: ['One.', 'Two.'] })
  })

  it('names a watched thread, and a channel Slack gave no name, by what they are', () => {
    const thread = ticketUpdateCard(
      state({
        data: data({ channel: { kind: 'thread', permalink: 'https://acme.slack.com/p1' } }),
      }),
    )
    expect(thread).toMatchObject({
      where: TICKET_UPDATE_COPY.to(TICKET_UPDATE_COPY.watchedThread),
      channelLink: { label: TICKET_UPDATE_COPY.openThread, url: 'https://acme.slack.com/p1' },
      confirm: { title: TICKET_UPDATE_COPY.confirmTitle(TICKET_UPDATE_COPY.watchedThread) },
    })
    const unnamed = ticketUpdateCard(
      state({ data: data({ channel: { kind: 'channel', permalink: CHANNEL.permalink } }) }),
    )
    expect(unnamed?.where).toBe(TICKET_UPDATE_COPY.to(TICKET_UPDATE_COPY.watchedChannel))
  })

  it('links nothing that is not a web link, and goes nowhere without a channel', () => {
    const odd = ticketUpdateCard(
      state({ data: data({ channel: { kind: 'channel', name: 'x', permalink: 'javascript:1' } }) }),
    )
    expect(odd?.channelLink).toBeUndefined()
    const oddPost = ticketUpdateCard(
      state({ data: data({ posted: { ...POSTED, permalink: 'javascript:alert(1)' } }) }),
    )
    expect(oddPost).toMatchObject({
      phase: 'posted',
      postedLine: TICKET_UPDATE_COPY.posted('#proj-team'),
    })
    expect(oddPost?.postedLink).toBeUndefined()
    const { channel: _none, ...bare } = data({ problems: ['No channel.'] })
    const nowhere = ticketUpdateCard(state({ data: bare }))
    expect(nowhere).toMatchObject({ where: TICKET_UPDATE_COPY.nowhere, phase: 'blocked' })
    expect(nowhere?.channelLink).toBeUndefined()
  })

  it('shows the post going at once on the press, and no second press', () => {
    expect(ticketUpdateCard(state({ posting: true }))).toMatchObject({
      phase: 'posting',
      canPost: false,
      button: TICKET_UPDATE_COPY.posting,
    })
  })

  it('shows where a posted update went, with its link', () => {
    const card = ticketUpdateCard(state({ data: data({ posted: POSTED }) }))
    expect(card).toMatchObject({
      phase: 'posted',
      canPost: false,
      postedLine: TICKET_UPDATE_COPY.posted('#proj-team'),
      postedLink: { label: TICKET_UPDATE_COPY.openPost, url: POSTED.permalink },
    })
  })

  it('says why the last post failed, ready to try again', () => {
    expect(ticketUpdateCard(state({ error: 'Slack said no.' }))).toMatchObject({
      phase: 'ready',
      canPost: true,
      error: 'Slack said no.',
    })
  })

  const file = (name: string, mediaType?: string) => ({
    name,
    ...(mediaType ? { mediaType } : {}),
    projectId: 'api',
    evidenceId: `ev-${name}`,
    downloadPath: `/projects/api/review-evidence/ev-${name}/content?download=true`,
  })

  it('lists the files that go with the post, a picture with its thumbnail, and says so on the confirm', () => {
    const card = ticketUpdateCard(
      state({
        data: data({
          attachments: [file('PROOF_ABC-1.md', 'text/markdown'), file('after.png', 'image/png')],
        }),
      }),
    )
    expect(card?.attachments).toEqual({
      label: TICKET_UPDATE_COPY.attached,
      files: [
        {
          key: 'ev-PROOF_ABC-1.md',
          name: 'PROOF_ABC-1.md',
          projectId: 'api',
          evidenceId: 'ev-PROOF_ABC-1.md',
          link: { kind: 'evidence', projectId: 'api', evidenceId: 'ev-PROOF_ABC-1.md' },
          kind: 'text',
          mediaType: 'text/markdown',
        },
        {
          key: 'ev-after.png',
          name: 'after.png',
          projectId: 'api',
          evidenceId: 'ev-after.png',
          link: { kind: 'evidence', projectId: 'api', evidenceId: 'ev-after.png' },
          kind: 'image',
          mediaType: 'image/png',
          thumbnail: { mediaType: 'image/png' },
        },
      ],
    })
    expect(card?.confirm.body).toBe(
      TICKET_UPDATE_COPY.confirmBodyWith(['PROOF_ABC-1.md', 'after.png']),
    )
    expect(card?.confirm.body).toContain('PROOF_ABC-1.md and after.png')
  })

  it('shows no thumbnail for a file with no media type, or one that is no picture', () => {
    const card = ticketUpdateCard(
      state({ data: data({ attachments: [file('notes'), file('walk.mp4', 'video/mp4')] }) }),
    )
    expect(card?.attachments?.files.map((f) => f.thumbnail)).toEqual([undefined, undefined])
  })

  it('still lists the files once the post went', () => {
    const card = ticketUpdateCard(
      state({ data: data({ posted: POSTED, attachments: [file('after.png', 'image/png')] }) }),
    )
    expect(card?.phase).toBe('posted')
    expect(card?.attachments?.files.map((f) => f.name)).toEqual(['after.png'])
  })

  it('says how a file is attached until the post goes, with or without files yet', () => {
    expect(ticketUpdateCard(state())?.attachHint).toBe(TICKET_UPDATE_COPY.attachHint)
    expect(
      ticketUpdateCard(state({ data: data({ attachments: [file('after.png', 'image/png')] }) }))
        ?.attachHint,
    ).toBe(TICKET_UPDATE_COPY.attachHint)
    expect(TICKET_UPDATE_COPY.attachHint).toContain('backticks')
  })

  it('says nothing of attaching once the post went', () => {
    expect(ticketUpdateCard(state({ data: data({ posted: POSTED }) }))).not.toHaveProperty(
      'attachHint',
    )
  })

  it('lists no files for a post that goes alone', () => {
    expect(ticketUpdateCard(state())).not.toHaveProperty('attachments')
    expect(ticketUpdateCard(state({ data: data({ attachments: [] }) }))).not.toHaveProperty(
      'attachments',
    )
  })

  it('never says land in any of its words', () => {
    const words = JSON.stringify([
      ticketUpdateCard(state()),
      ticketUpdateCard(state({ data: data({ posted: POSTED }) })),
      ticketUpdateCard(state({ data: data({ attachments: [file('a.md')] }) })),
      TICKET_UPDATE_COPY,
    ])
    expect(words).not.toMatch(/\bland(ed|ing)?\b/i)
    expect(words).not.toMatch(/\bAI\b|Claude/)
  })
})

describe('ticketUpdateDraftCard', () => {
  const TEMPLATE = { label: 'Slack post template', noteId: 'n1', groupId: 'factory' }
  const early = (over: Partial<TicketUpdateData> = {}): TicketUpdateData => ({
    offered: false,
    label: 'Slack Message',
    channel: CHANNEL,
    problems: ['The group run is not at its sign-off.'],
    edit: { text: 'ABC-1 {{loom}}', draft: true, template: TEMPLATE },
    ...over,
  })

  it('offers the draft from its template to edit and post, linking the template', () => {
    expect(ticketUpdateDraftCard(state({ data: early() }))).toEqual({
      title: TICKET_UPDATE_COPY.title,
      label: 'Slack Message',
      text: 'ABC-1 {{loom}}',
      from: TICKET_UPDATE_COPY.draftedFrom,
      templateLink: {
        label: 'Slack post template',
        path: '/groups/factory/notes?note=n1',
      },
      where: TICKET_UPDATE_COPY.to('#proj-team'),
      channelLink: { label: TICKET_UPDATE_COPY.openChannel, url: CHANNEL.permalink },
      canPost: true,
      posting: false,
      button: TICKET_UPDATE_COPY.post,
      confirm: {
        title: TICKET_UPDATE_COPY.confirmTitle('#proj-team'),
        body: TICKET_UPDATE_COPY.confirmBody,
        confirm: TICKET_UPDATE_COPY.confirm,
        cancel: TICKET_UPDATE_COPY.cancel,
      },
    })
  })

  it('links a project’s template note by its project', () => {
    const card = ticketUpdateDraftCard(
      state({
        data: early({
          edit: {
            text: 'x',
            draft: true,
            template: { label: 'T', noteId: 'n2', projectId: 'api' },
          },
        }),
      }),
    )
    expect(card?.templateLink).toEqual({ label: 'T', path: '/projects/api/notes?note=n2' })
  })

  it('says it starts from the written output once there is one, with no template to link', () => {
    const card = ticketUpdateDraftCard(
      state({ data: early({ edit: { text: 'Written', draft: false } }) }),
    )
    expect(card).toMatchObject({
      text: 'Written',
      from: TICKET_UPDATE_COPY.writtenFrom('Slack Message'),
    })
    expect(card).not.toHaveProperty('templateLink')
  })

  it('keeps the person’s own words over the draft, and holds Post while they are empty', () => {
    expect(ticketUpdateDraftCard(state({ data: early(), draft: 'Mine' }))?.text).toBe('Mine')
    expect(ticketUpdateDraftCard(state({ data: early(), draft: '  ' }))?.canPost).toBe(false)
  })

  it('shows the post on its way at once, and why it failed', () => {
    expect(ticketUpdateDraftCard(state({ data: early(), posting: true }))).toMatchObject({
      posting: true,
      canPost: false,
      button: TICKET_UPDATE_COPY.posting,
    })
    expect(ticketUpdateDraftCard(state({ data: early(), error: 'No.' }))?.error).toBe('No.')
  })

  it('says where it went once posted', () => {
    const card = ticketUpdateDraftCard(
      state({ data: { ...early(), offered: true, edit: undefined, posted: POSTED } }),
    )
    expect(card).toMatchObject({
      canPost: false,
      postedLine: TICKET_UPDATE_COPY.posted('#proj-team'),
      postedLink: { label: TICKET_UPDATE_COPY.openPost, url: POSTED.permalink },
    })
  })

  it('shows nothing until read, or where no one may post their own words', () => {
    expect(ticketUpdateDraftCard(state({ data: undefined }))).toBeUndefined()
    expect(ticketUpdateDraftCard(state({ data: early({ edit: undefined }) }))).toBeUndefined()
  })
})

describe('the ticket’s move to in review on the ticket update', () => {
  const kept = {
    ticketKey: 'ABC-1',
    at: '2026-12-04T10:00:01.000Z',
    move: { moved: true, status: 'In Review', from: 'To Do', detail: 'Moved ABC-1 to In Review' },
    canRetry: false,
  }
  const refused = {
    ...kept,
    move: { moved: false, status: 'In Review', error: 'ABC-1 was not moved to In Review: no' },
    canRetry: true,
  }
  const postedWith = (...inReviewMoves: TicketUpdateInReviewMove[]) =>
    data({ posted: { ...POSTED, ...(inReviewMoves.length > 0 ? { inReviewMoves } : {}) } })
  const moves = (over: Partial<TicketUpdateState>, ...each: TicketUpdateInReviewMove[]) =>
    ticketUpdateCard(state({ data: postedWith(...each), ...over }))?.inReviewMoves

  it('says nothing when no move was tried', () => {
    expect(ticketUpdateCard(state({ data: postedWith() }))).not.toHaveProperty('inReviewMoves')
  })

  it('says where the ticket moved', () => {
    expect(moves({}, kept)).toEqual([
      {
        line: TICKET_UPDATE_COPY.moved('Moved ABC-1 to In Review'),
        failed: false,
        canRetry: false,
        retrying: false,
        button: TICKET_UPDATE_COPY.retryMove,
      },
    ])
  })

  it('says a ticket that needed no move is there, by its status when the tracker says nothing more', () => {
    const there = { ...kept, move: { moved: false, status: 'In Review' } }
    expect(moves({}, there)?.[0]?.line).toBe(
      TICKET_UPDATE_COPY.moved(TICKET_UPDATE_COPY.movedTo('ABC-1', 'In Review')),
    )
  })

  it('says why the ticket did not move and offers it again', () => {
    expect(moves({}, refused)).toEqual([
      {
        line: 'ABC-1 was not moved to In Review: no',
        failed: true,
        canRetry: true,
        retrying: false,
        button: TICKET_UPDATE_COPY.retryMove,
      },
    ])
  })

  it('shows the retry on its way at once, and why it failed', () => {
    expect(moves({ retryingMove: true }, refused)).toEqual([
      {
        line: TICKET_UPDATE_COPY.moving('ABC-1', 'In Review'),
        failed: false,
        canRetry: false,
        retrying: true,
        button: TICKET_UPDATE_COPY.retryingMove,
      },
    ])
    expect(moves({ moveError: 'No status.' }, refused)?.[0]).toMatchObject({
      failed: true,
      canRetry: true,
      error: 'No status.',
    })
  })

  it('gives every ticket its own row, in order, retrying only the ones refused', () => {
    const second = {
      ...refused,
      ticketKey: 'ABC-2',
      move: { moved: false, status: 'In Review', error: 'ABC-2 was not moved to In Review: no' },
    }
    expect(moves({}, kept, second)?.map((row) => [row.line, row.canRetry])).toEqual([
      [TICKET_UPDATE_COPY.moved('Moved ABC-1 to In Review'), false],
      ['ABC-2 was not moved to In Review: no', true],
    ])
    const retrying = moves({ retryingMove: true, moveError: 'No.' }, kept, second)
    expect(retrying?.map((row) => [row.line, row.retrying, row.error])).toEqual([
      [TICKET_UPDATE_COPY.moved('Moved ABC-1 to In Review'), false, undefined],
      [TICKET_UPDATE_COPY.moving('ABC-2', 'In Review'), true, undefined],
    ])
    expect(moves({ moveError: 'No.' }, kept, second)?.map((row) => row.error)).toEqual([
      undefined,
      'No.',
    ])
  })

  it('shows the same on a person’s own post', () => {
    const own = state({ data: { ...postedWith(refused), offered: false } })
    expect(ticketUpdateDraftCard(own)?.inReviewMoves?.[0]).toMatchObject({
      failed: true,
      canRetry: true,
    })
    expect(
      ticketUpdateDraftCard(state({ data: { ...postedWith(), offered: false } })),
    ).not.toHaveProperty('inReviewMoves')
  })

  it('never says land in any of its words', () => {
    for (const line of [
      TICKET_UPDATE_COPY.retryMove,
      TICKET_UPDATE_COPY.retryingMove,
      TICKET_UPDATE_COPY.moveFailed,
      TICKET_UPDATE_COPY.moving('ABC-1', 'In Review'),
      TICKET_UPDATE_COPY.movedTo('ABC-1', 'In Review'),
    ]) {
      expect(line).not.toMatch(/\bland/i)
    }
  })
})

describe('what posting does to the ticket, before the update is posted', () => {
  const warning =
    'Posting won’t move ABC-1 to in review: the group names no in-review status. Set one on its Tickets tab.'
  const withPlan = (inReviewPlan: TicketUpdateInReviewPlan) =>
    state({ data: data({ inReviewPlan }) })

  it('says where posting moves the ticket', () => {
    expect(
      ticketUpdateCard(withPlan({ ticketKeys: ['ABC-1'], status: 'In Review' }))?.inReviewPlan,
    ).toEqual({
      line: TICKET_UPDATE_COPY.postingMoves('ABC-1', 'In Review'),
      failed: false,
      canRetry: false,
      retrying: false,
      button: '',
    })
  })

  it('names every ticket posting moves', () => {
    expect(
      ticketUpdateCard(withPlan({ ticketKeys: ['4638', '4639'], status: 'Ready For QA' }))
        ?.inReviewPlan?.line,
    ).toBe('Posting moves 4638 and 4639 to Ready For QA.')
  })

  it('warns why posting will not move the ticket', () => {
    expect(
      ticketUpdateCard(withPlan({ ticketKeys: ['ABC-1'], status: 'In Review', warning }))
        ?.inReviewPlan,
    ).toMatchObject({ line: warning, failed: true, canRetry: false })
  })

  it('says the same on a person’s own post before it goes', () => {
    const own = state({
      data: data({
        offered: false,
        edit: { text: 'Mine', draft: false },
        inReviewPlan: { ticketKeys: ['ABC-1'], warning },
      }),
    })
    expect(ticketUpdateDraftCard(own)?.inReviewPlan).toMatchObject({ line: warning, failed: true })
  })

  it('says nothing for work with no ticket, or once posted', () => {
    expect(ticketUpdateCard(state())).not.toHaveProperty('inReviewPlan')
    const posted = state({
      data: data({ posted: POSTED, inReviewPlan: { ticketKeys: ['ABC-1'], warning } }),
    })
    expect(ticketUpdateCard(posted)).not.toHaveProperty('inReviewPlan')
    expect(ticketUpdateDraftCard(posted)).not.toHaveProperty('inReviewPlan')
  })

  it('never says land in its words', () => {
    expect(TICKET_UPDATE_COPY.postingMoves('ABC-1', 'In Review')).not.toMatch(/\bland/i)
  })
})
