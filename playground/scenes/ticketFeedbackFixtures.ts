import type {
  TicketFeedbackData,
  TicketFeedbackItem,
  TicketFeedbackLeg,
  TicketFeedbackState,
} from 'thefactory-ui/headless'

/** The time the scenes are seen at, so every "5m ago" stays put. */
export const TICKET_FEEDBACK_NOW = Date.parse('2026-11-20T15:00:00.000Z')

const POST = 'https://example.slack.com/archives/C0SHOP/p1763640000000200'

/** The repos the scenes can send back. */
export const TICKET_FEEDBACK_LEGS: TicketFeedbackLeg[] = [
  { legId: 'leg-api', projectId: 'shop-api', name: 'Shop API' },
  { legId: 'leg-web', projectId: 'shop-web', name: 'Shop web' },
]

const ANA: TicketFeedbackItem = {
  id: 'slack:1763641000.000300',
  source: 'slack',
  author: 'Ana Ruiz',
  text: 'Looks great! Does dark mode follow the system setting, or does it only switch from the menu?',
  at: '2026-11-20T12:30:00.000Z',
  link: `${POST}?thread_ts=1763640000.000200`,
}

const TOM: TicketFeedbackItem = {
  id: 'slack:1763648000.000400',
  source: 'slack',
  author: 'Tom Becker',
  text: `Tried it on staging. Two things:
1. The order table header stays white in dark mode.
2. The toggle forgets the choice after a reload.
3. The contrast on the muted labels looks low next to the new background.
4. The chart tooltips still use the light palette.
Happy to pair on it tomorrow.`,
  at: '2026-11-20T14:20:00.000Z',
  link: `${POST}?thread_ts=1763640000.000200&cid=2`,
}

const BO: TicketFeedbackItem = {
  id: 'github:2290017',
  source: 'github',
  author: 'bo-lee',
  text: 'Could `theme` be read once in the layout instead of in every page? It re-renders the whole tree on each switch.',
  at: '2026-11-20T13:05:00.000Z',
  link: 'https://github.com/example/shop-web/pull/42#discussion_r2290017',
  projectId: 'shop-web',
}

const CHEN: TicketFeedbackItem = {
  id: 'github:2290144',
  source: 'github',
  author: 'chen-w',
  text: 'Approved from the API side. The new `preferences` column needs a default for old rows.',
  at: '2026-11-20T14:55:00.000Z',
  link: 'https://github.com/example/shop-api/pull/17#issuecomment-2290144',
  projectId: 'shop-api',
}

const read = (data: TicketFeedbackData, over: Partial<TicketFeedbackState> = {}) => ({
  data,
  readError: null,
  asks: {},
  ...over,
})

const posted = (items: TicketFeedbackItem[], problems: string[] = []): TicketFeedbackData => ({
  items,
  posted: { permalink: POST },
  problems,
})

/** The feedback card's states, by id, as the store would hold them. */
export const TICKET_FEEDBACK_STATES = {
  empty: read(posted([])),
  'slack-only': read(posted([ANA, TOM])),
  mixed: read(
    posted([ANA, BO, TOM, CHEN], ['GitHub could not be read for Shop API: the token expired.']),
  ),
  asking: read(posted([ANA, BO, TOM, CHEN])),
  'sent-back': read(posted([ANA, BO, TOM, CHEN]), { asks: { [TOM.id]: { status: 'sent' } } }),
  refused: read(posted([ANA, BO, TOM, CHEN]), {
    asks: {
      [BO.id]: { status: 'failed', error: 'The group is no longer waiting at its sign-off.' },
    },
  }),
} satisfies Record<string, TicketFeedbackState>

export type TicketFeedbackStateId = keyof typeof TICKET_FEEDBACK_STATES

/** The item whose confirm opens in a state, when one does. */
export const TICKET_FEEDBACK_ASKING: Partial<Record<TicketFeedbackStateId, string>> = {
  asking: TOM.id,
}

/** What each state shows, for the scene's index. */
export const TICKET_FEEDBACK_STATE_TEXT: Record<
  TicketFeedbackStateId,
  { title: string; description: string; overlay?: boolean }
> = {
  empty: {
    title: 'No feedback yet',
    description: 'The update is posted and nobody has replied or commented yet.',
  },
  'slack-only': {
    title: 'Replies in Slack',
    description:
      'Two replies in the update’s thread, oldest first. The long one is clamped with Show more.',
  },
  mixed: {
    title: 'Slack and GitHub',
    description:
      'Thread replies and pull request comments together, oldest first, each with its source and an Open link. What could not be read sits quietly at the bottom.',
  },
  asking: {
    title: 'Ask for changes',
    description:
      'A Slack reply names no repo, so the confirm asks which repo goes back, with an optional note. A pull request comment skips the picker.',
    overlay: true,
  },
  'sent-back': {
    title: 'Sent back',
    description: 'Shown at once on Send back; pressing again sends nothing.',
  },
  refused: {
    title: 'Refused',
    description: 'Back to Ask for changes with the reason. Press again to retry.',
  },
}
