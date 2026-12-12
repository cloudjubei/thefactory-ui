import type {
  TicketUpdateData,
  TicketUpdateInReviewMove,
  TicketUpdateState,
} from 'thefactory-ui/headless'

const API_PR = 'https://github.com/example/shop-api/pull/17'
const WEB_PR = 'https://github.com/example/shop-web/pull/42'

const POST = `:rocket: *ABC-123 Add dark mode* is ready for review

API PR: ${API_PR}
Web PR: ${WEB_PR}
Loom: https://www.loom.com/share/5e1f0a

Merge the API first, then the web.`

const CHANNEL = {
  kind: 'channel' as const,
  name: 'shop-team',
  permalink: 'https://example.slack.com/archives/C0SHOP',
}

const READY: TicketUpdateData = {
  offered: true,
  label: 'Slack Message',
  text: POST,
  channel: CHANNEL,
  problems: [],
}

const held = (
  data: TicketUpdateData,
  over: Partial<TicketUpdateState> = {},
): TicketUpdateState => ({
  data,
  readError: null,
  posting: false,
  error: null,
  ...over,
})

/** The ticket update card's states, by id, as the store would hold them. */
const PROOF_FILE = {
  name: 'PROOF_ABC-123.md',
  mediaType: 'text/markdown',
  projectId: 'shop-api',
  evidenceId: 'ev-proof',
  downloadPath: '/projects/shop-api/review-evidence/ev-proof/content?download=true',
}

const EMAIL_RENDER = {
  name: 'email-render.png',
  mediaType: 'image/png',
  projectId: 'shop-api',
  evidenceId: 'ev-email',
  downloadPath: '/projects/shop-api/review-evidence/ev-email/content?download=true',
}

const MOVED_IN_REVIEW: TicketUpdateInReviewMove = {
  ticketKey: 'ABC-123',
  at: '2026-11-20T12:00:01.000Z',
  move: {
    moved: true,
    status: 'In Review',
    from: 'In Progress',
    detail: 'Moved ABC-123 to In Review',
  },
  canRetry: false,
}

const MOVE_REFUSED: TicketUpdateInReviewMove = {
  ticketKey: 'ABC-123',
  at: '2026-11-20T12:00:01.000Z',
  move: {
    moved: false,
    status: 'In Review',
    error: 'ABC-123 was not moved to In Review: No transition to In Review from To Do',
  },
  canRetry: true,
}

const SECOND_MOVED: TicketUpdateInReviewMove = {
  ...MOVED_IN_REVIEW,
  ticketKey: 'ABC-124',
  move: { ...MOVED_IN_REVIEW.move, detail: 'Moved ABC-124 to In Review' },
}

/** A post with what came of moving each of its tickets to in review. */
const postedWith = (...inReviewMoves: TicketUpdateInReviewMove[]) => ({
  channel: 'C0SHOP',
  ts: '1763640000.000400',
  permalink: 'https://example.slack.com/archives/C0SHOP/p1763640000000400',
  postedAt: '2026-11-20T12:00:00.000Z',
  inReviewMoves,
})

export const TICKET_UPDATE_STATES = {
  ready: held(READY),
  blocked: held({
    ...READY,
    text: POST.replace('https://www.loom.com/share/5e1f0a', '{{loom}}').replace(
      `Web PR: ${WEB_PR}`,
      'Web PR: {{pr:shop-web}}',
    ),
    problems: [
      'The Slack Message still has {{loom}}, {{pr:shop-web}} to fill in.',
      'The Slack Message has no link to Shop web’s pull request.',
    ],
  }),
  'no-channel': held({
    offered: true,
    label: 'Slack Message',
    text: POST,
    problems: ['The group watches no Slack channel. Set one on its Tickets tab.'],
  }),
  'not-written': held({
    offered: true,
    label: 'Slack Message',
    channel: CHANNEL,
    problems: ['The Slack Message is not written yet.'],
  }),
  thread: held({
    ...READY,
    channel: {
      kind: 'thread',
      permalink: 'https://example.slack.com/archives/C0SHOP/p1763630000000100',
    },
  }),
  attached: held({
    ...READY,
    text: POST.replace(
      'Loom: https://www.loom.com/share/5e1f0a',
      '*Proof:*\nAttached `PROOF_ABC-123.md`: one person replayed before and after.',
    ),
    attachments: [PROOF_FILE],
  }),
  'not-filed': held({
    ...READY,
    text: POST.replace(
      'Loom: https://www.loom.com/share/5e1f0a',
      '*Proof:*\nAttached `PROOF_ABC-123.md` and `after.png`.',
    ),
    attachments: [PROOF_FILE],
    problems: [
      'The Slack Message names `after.png` to attach, but nothing filed for this ticket has that name.',
    ],
  }),
  posting: held(READY, { posting: true }),
  posted: held({
    ...READY,
    posted: {
      channel: 'C0SHOP',
      ts: '1763640000.000200',
      permalink: 'https://example.slack.com/archives/C0SHOP/p1763640000000200',
      postedAt: '2026-11-20T12:00:00.000Z',
    },
  }),
  'posted-with-files': held({
    ...READY,
    text: POST.replace(
      'Loom: https://www.loom.com/share/5e1f0a',
      '*Proof:*\nAttached `PROOF_ABC-123.md` and `email-render.png`.',
    ),
    attachments: [PROOF_FILE, EMAIL_RENDER],
    posted: {
      channel: 'C0SHOP',
      ts: '1763640000.000300',
      permalink: 'https://example.slack.com/archives/C0SHOP/p1763640000000300',
      postedAt: '2026-11-20T12:05:00.000Z',
    },
  }),
  refused: held(READY, {
    error: 'Slack did not post the update (Slack chat.postMessage: not_in_channel).',
  }),
  'ticket-moves': held({
    ...READY,
    inReviewPlan: { ticketKeys: ['ABC-123'], status: 'In Review' },
  }),
  'ticket-not-moved': held({
    ...READY,
    inReviewPlan: {
      ticketKeys: ['ABC-123'],
      warning:
        'Posting won’t move ABC-123 to in review: the group names no in-review status. Set one on its Tickets tab.',
    },
  }),
  'tickets-move': held({
    ...READY,
    inReviewPlan: { ticketKeys: ['ABC-123', 'ABC-124'], status: 'In Review' },
  }),
  'moved-in-review': held({ ...READY, posted: postedWith(MOVED_IN_REVIEW) }),
  'moves-per-ticket': held({ ...READY, posted: postedWith(SECOND_MOVED, MOVE_REFUSED) }),
  'moves-per-ticket-retrying': held(
    { ...READY, posted: postedWith(SECOND_MOVED, MOVE_REFUSED) },
    { retryingMove: true },
  ),
  'move-refused': held({ ...READY, posted: postedWith(MOVE_REFUSED) }),
  'move-retrying': held({ ...READY, posted: postedWith(MOVE_REFUSED) }, { retryingMove: true }),
  'move-retry-refused': held(
    { ...READY, posted: postedWith(MOVE_REFUSED) },
    {
      moveError: 'The group names no status for tickets in review any more, so nothing was moved.',
    },
  ),
} satisfies Record<string, TicketUpdateState>

export type TicketUpdateStateId = keyof typeof TICKET_UPDATE_STATES

/** What each state shows, for the scene's index. */
export const TICKET_UPDATE_STATE_TEXT: Record<
  TicketUpdateStateId,
  { title: string; description: string }
> = {
  ready: {
    title: 'Ready to post',
    description:
      'Every repo of the ticket is at its sign-off with its pull request open: the post word for word, the channel by name, and Post the ticket update.',
  },
  blocked: {
    title: 'Something stands in the way',
    description:
      'A placeholder left and a repo’s pull request link missing: each reason listed, placeholders marked in the text, and no post.',
  },
  'no-channel': {
    title: 'No channel watched',
    description: 'The group watches no Slack channel yet, so there is nowhere to post.',
  },
  'not-written': {
    title: 'The post is not written yet',
    description: 'The shared output is still to come from the outputs step.',
  },
  thread: {
    title: 'A watched thread',
    description: 'The group watches one thread: the update goes there as a reply.',
  },
  attached: {
    title: 'With a file attached',
    description:
      'The post names `PROOF_ABC-123.md` in backticks and a file of that name was filed for the ticket: it goes out attached to the one message, and the confirm says so.',
  },
  'not-filed': {
    title: 'A named file not filed',
    description:
      'The post names a file nothing filed has: the files it can attach are listed, the missing one is named, and nothing posts until the text or the filing is fixed.',
  },
  posting: {
    title: 'Posting',
    description: 'Shown at once on the confirm: a second press does nothing.',
  },
  posted: {
    title: 'Posted',
    description: 'Where it went, with the link to the message. The group then follows its thread.',
  },
  'posted-with-files': {
    title: 'Posted, with its files',
    description:
      'Once posted the card still lists what went with the message — a picture with its thumbnail, any other file by name — so the person sees what colleagues got.',
  },
  refused: {
    title: 'Slack refused it',
    description: 'Back to ready with Slack’s reason. Press again to retry.',
  },
  'moved-in-review': {
    title: 'Posted, the ticket moved to In Review',
    description:
      'The group names an in-review status in its Slack settings, so posting moved the ticket there; one quiet line under where it went. A group that names none moves nothing, and the card warns of that before posting.',
  },
  'ticket-moves': {
    title: 'Ready to post, the ticket moves with it',
    description:
      'Before posting, one quiet line under Post says where posting moves the ticket: the group’s in-review status.',
  },
  'ticket-not-moved': {
    title: 'Ready to post, the ticket won’t move',
    description:
      'The group names no in-review status, so posting would move nothing: a line in the status colour says so and where to set it, before anything is sent. Post stays available.',
  },
  'move-refused': {
    title: 'Posted, the ticket did not move',
    description:
      'The post went but Jira refused the move: its words in the status colour, and Try again beside them. The post itself is never sent again.',
  },
  'move-retrying': {
    title: 'Trying the move again',
    description:
      'Shown at once on Try again: the line says it is moving, and a second press does nothing.',
  },
  'tickets-move': {
    title: 'Posting moves two tickets',
    description:
      'Work that takes two tickets together: the line before posting names both, as posting moves each to in review.',
  },
  'moves-per-ticket': {
    title: 'A move per ticket',
    description:
      'Posted for two tickets: one row per ticket in the order linked. ABC-124 moved; ABC-123 was refused, with Try again on its own row.',
  },
  'moves-per-ticket-retrying': {
    title: 'Retrying the refused one',
    description:
      'Try again pressed: the refused ticket shows its move on its way at once; the one that moved stays as it is.',
  },
  'move-retry-refused': {
    title: 'The retry was refused',
    description:
      'Back to the refused move with why the retry did not go, ready to try again once the group’s settings are fixed.',
  },
}

const DRAFT = `:rocket: *ABC-123 Add dark mode* is ready for review

API PR: ${API_PR}
Web PR: {{pr:shop-web}}
Loom: {{loom}}`

const EARLY: TicketUpdateData = {
  offered: false,
  label: 'Slack Message',
  channel: CHANNEL,
  problems: ['The group run is not at its sign-off.'],
  edit: {
    text: DRAFT,
    draft: true,
    template: { label: 'Slack post template', noteId: 'note-slack', groupId: 'shop' },
  },
}

/** The ticket update a person writes before the sign-off, by id, as the store would hold them. */
export const TICKET_UPDATE_DRAFT_STATES = {
  drafted: held(EARLY),
  written: held({ ...EARLY, edit: { text: POST, draft: false } }),
  edited: held(EARLY, { draft: POST }),
  emptied: held(EARLY, { draft: '' }),
  posting: held(EARLY, { draft: POST, posting: true }),
  refused: held(EARLY, {
    draft: POST,
    error: 'Slack did not post the update (Slack chat.postMessage: not_in_channel).',
  }),
  posted: held({
    ...READY,
    text: POST,
    posted: {
      channel: 'C0SHOP',
      ts: '1700000500.000100',
      permalink: 'https://example.slack.com/archives/C0SHOP/p1700000500000100',
      postedAt: '2026-12-04T10:00:00.000Z',
    },
  }),
  'posted-move-refused': held({
    ...READY,
    text: POST,
    posted: postedWith(MOVE_REFUSED),
  }),
} satisfies Record<string, TicketUpdateState>

export type TicketUpdateDraftStateId = keyof typeof TICKET_UPDATE_DRAFT_STATES

export const TICKET_UPDATE_DRAFT_STATE_TEXT: Record<
  TicketUpdateDraftStateId,
  { title: string; description: string }
> = {
  drafted: {
    title: 'Drafted from the template',
    description:
      'The group run is still going and nothing is written yet: the group’s template with the ticket and the pull requests known so far filled in, placeholders still to come left as they are, the template to open, and Post the ticket update.',
  },
  written: {
    title: 'Started from the written post',
    description: 'The outputs step wrote the post already: the person edits that instead.',
  },
  edited: { title: 'The person’s own words', description: 'What they typed is what goes.' },
  emptied: { title: 'Nothing to post', description: 'With every word cleared, Post waits.' },
  posting: { title: 'Posting', description: 'Shown at once on the confirm; the words lock.' },
  refused: {
    title: 'Slack refused it',
    description: 'Back to the words with why, nothing lost, to try again.',
  },
  posted: {
    title: 'Posted early',
    description: 'Where it went; the sign-off later shows it posted and posts nothing again.',
  },
  'posted-move-refused': {
    title: 'Posted early, the ticket did not move',
    description:
      'Posting early moves the ticket for review too: the same line and Try again as on the sign-off.',
  },
}
