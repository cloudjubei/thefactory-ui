import { useState, type ReactNode } from 'react'
import { ScrollView, Text, View } from 'react-native'
import {
  changeGroupTicketTabs,
  colleagueReviewCardView,
  GROUP_TICKET_TABS_TEXT,
  groupTicketsView,
  groupTicketTabsSuggestionView,
  type ColleagueReviewMode,
  type GroupTicketPageState,
  type GroupTicketsState,
  type GroupTicketTabsSuggestion,
  type GroupTicketTabsSuggestionState,
  type ReviewCardMerge,
  type ReviewCommitsView,
  type ReviewReplyBannerLayout,
} from 'thefactory-ui/headless'
import ColleagueReviewCard from '../../src/native/compound/chat/ColleagueReviewCard'
import { RunModelChip } from '../../src/native/compound/chat/signoff'
import { ColleagueReviewPasteForm } from '../../src/native/compound/groupStories/ColleagueReviewPasteBox'
import GroupTicketPage from '../../src/native/compound/groupStories/GroupTicketPage'
import GroupTicketsList from '../../src/native/compound/groupStories/GroupTicketsList'
import { GroupTicketTabsPanel } from '../../src/native/compound/settings/GroupTicketTabsSettings'
import { GroupTicketTabsSuggestionCard } from '../../src/native/compound/settings/GroupTicketTabsSuggestion'
import { useNativeTheme } from '../../src/native/hooks/useNativeTheme'
import { REVIEW_TICKET } from '../scenes/colleagueReviewFixtures'
import {
  AZURE_SUGGESTION,
  COMMITS_NEW,
  COMMITS_NONE,
  COMMITS_REWRITTEN,
  defaultTickets,
  editorView,
  emptyTab,
  IN_PROGRESS_TICKETS,
  IN_REVIEW_TICKETS,
  JIRA_SUGGESTION,
  MERGE_MOVED,
  MERGE_NOT_MOVED,
  mergeWith,
  mineOnlyTickets,
  OSC_TABS,
  oscTickets,
  OVERVIEW_FULL,
  OVERVIEW_LINKS_ONLY,
  OVERVIEW_TAKEN_TOGETHER,
  OVERVIEW_NO_TICKET,
  OVERVIEW_PART_FAILED,
  OVERVIEW_PUSHED,
  OVERVIEW_REPLY,
  OVERVIEW_REPLY_FILES,
  OVERVIEW_REPLY_LONG,
  OVERVIEW_REPLY_RUN,
  pageState,
  PENDING_TICKETS,
  REVIEWING_COMMITS,
  REVIEWING_TICKETS,
  TABS_NOW,
} from '../scenes/groupTicketTabsFixtures'
import { BOX_FROM_OFFER, ROUND_TWO_WITH_PRS, SLACK_NOW } from '../scenes/slackReviewFixtures'
import type { NativeView } from './views'

const noop = () => {}

function Phone({ children }: { children: ReactNode }) {
  const { theme } = useNativeTheme()
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.surface.base }}
      contentContainerStyle={{ paddingBottom: 24 }}
    >
      <View style={{ width: 390, maxWidth: '100%', gap: 12 }}>{children}</View>
    </ScrollView>
  )
}

const TABS: Record<string, () => GroupTicketsState> = {
  'tabs-default': defaultTickets,
  'tabs-custom': () => oscTickets('pending', PENDING_TICKETS),
  'tabs-in-progress': () => oscTickets('in-progress', IN_PROGRESS_TICKETS),
  'yours-in-review-replies': () => oscTickets('in-review', IN_REVIEW_TICKETS),
  'empty-tab': emptyTab,
  'in-review-reviewing': () => oscTickets('in-review', REVIEWING_TICKETS),
  'in-review-reviewing-segmented': () => oscTickets('in-review', REVIEWING_TICKETS),
}

const COMMITS: Record<string, Readonly<Record<string, ReviewCommitsView>>> = {
  'in-review-reviewing': REVIEWING_COMMITS,
  'in-review-reviewing-segmented': REVIEWING_COMMITS,
}

const WHOSE = new Set(['whose-all', 'whose-mine', 'whose-mine-phone'])

function Tabs({ address }: { address: URLSearchParams }) {
  const id = address.get('state') ?? 'tabs-custom'
  const whose = WHOSE.has(id)
  const start = whose
    ? oscTickets('pending', PENDING_TICKETS)
    : (TABS[id] ?? TABS['tabs-custom']!)()
  const [tab, setTab] = useState(start.tab)
  const [onlyMine, setOnlyMine] = useState(id !== 'whose-all' && whose)
  const shown = onlyMine ? mineOnlyTickets() : start
  return (
    <Phone>
      <GroupTicketsList
        view={groupTicketsView({ ...shown, tab }, TABS_NOW, COMMITS[id])}
        {...(whose ? { onOnlyMineChange: setOnlyMine } : {})}
        {...(id === 'in-review-reviewing-segmented'
          ? { layout: 'segmented' as const, shownFirst: 'others' as const }
          : {})}
        query=""
        onQueryChange={noop}
        onPickTab={setTab}
        onOpen={noop}
        onDiscuss={noop}
        onPlan={noop}
        onReview={noop}
        onDismissOffer={noop}
        onOpenStory={noop}
        onOpenSettings={noop}
        onRetry={noop}
        onLoadMore={noop}
      />
    </Phone>
  )
}

type PageShown = {
  state: GroupTicketPageState
  merge?: ReviewCardMerge
  replyLayout?: ReviewReplyBannerLayout
  replyExpanded?: boolean
}

const REPLY_PAGES = (replyLayout: ReviewReplyBannerLayout): Record<string, PageShown> => ({
  [`reply-${replyLayout}`]: { state: pageState(OVERVIEW_REPLY, COMMITS_NEW), replyLayout },
  [`reply-${replyLayout}-long`]: {
    state: pageState(OVERVIEW_REPLY_LONG, COMMITS_NONE),
    replyLayout,
  },
  [`reply-${replyLayout}-files`]: {
    state: pageState(OVERVIEW_REPLY_FILES, COMMITS_NEW),
    replyLayout,
    replyExpanded: true,
  },
  [`reply-${replyLayout}-run`]: { state: pageState(OVERVIEW_REPLY_RUN, COMMITS_NEW), replyLayout },
})

const PAGES: Record<string, PageShown> = {
  ...REPLY_PAGES('strip'),
  ...REPLY_PAGES('line'),
  'pushed-no-reply': { state: pageState(OVERVIEW_PUSHED, COMMITS_REWRITTEN) },
  'page-full': { state: pageState(OVERVIEW_FULL), merge: mergeWith(null) },
  'page-links-only': { state: pageState(OVERVIEW_LINKS_ONLY) },
  'page-taken-together': { state: pageState(OVERVIEW_TAKEN_TOGETHER), merge: mergeWith(null) },
  'page-part-failed': { state: pageState(OVERVIEW_PART_FAILED), merge: mergeWith(null) },
  'page-no-ticket': { state: pageState(OVERVIEW_NO_TICKET) },
  'page-loading': { state: { kind: 'loading' } },
}

function Page({ address }: { address: URLSearchParams }) {
  const shown = PAGES[address.get('state') ?? 'page-full'] ?? PAGES['page-full']!
  return (
    <Phone>
      <GroupTicketPage
        state={shown.state}
        onDiscuss={noop}
        onTake={noop}
        onReview={noop}
        onOpenStory={noop}
        onOpenPartStory={noop}
        onOpenRun={noop}
        onOpenChat={noop}
        onRetry={noop}
        onApproveAndMerge={noop}
        {...(shown.merge ? { merge: shown.merge } : {})}
        {...(shown.replyLayout ? { replyLayout: shown.replyLayout } : {})}
        {...(shown.replyExpanded ? { replyExpanded: true } : {})}
      />
    </Phone>
  )
}

const NO_BOARD = 'Could not read the Jira board: Jira has no board for ENG'

const SUGGESTIONS: Record<string, GroupTicketTabsSuggestionState> = {
  'suggest-azure': { kind: 'ready', suggestion: AZURE_SUGGESTION },
  'suggest-jira-replaces': { kind: 'ready', suggestion: JIRA_SUGGESTION },
  'suggest-reading': { kind: 'reading' },
  'suggest-failed': { kind: 'failed', error: NO_BOARD },
  'suggest-phone': { kind: 'ready', suggestion: AZURE_SUGGESTION },
}

function Editor({ address }: { address: URLSearchParams }) {
  const id = address.get('state') ?? ''
  const custom =
    id !== 'editor-default' && (!id.startsWith('suggest-') || id === 'suggest-jira-replaces')
  const board: GroupTicketTabsSuggestion =
    id === 'suggest-jira-replaces' ? JIRA_SUGGESTION : AZURE_SUGGESTION
  const [shown, setShown] = useState({
    tabs: custom ? OSC_TABS : (defaultTickets().tabs.tabs ?? []),
    custom,
  })
  const [suggestion, setSuggestion] = useState<GroupTicketTabsSuggestionState | undefined>(
    SUGGESTIONS[id],
  )
  return (
    <Phone>
      <View style={{ padding: 12 }}>
        <GroupTicketTabsPanel
          view={editorView(shown.tabs, shown.custom, suggestion ? { suggestion } : {})}
          onChange={(change) =>
            setShown({ tabs: changeGroupTicketTabs(shown.tabs, change), custom: true })
          }
          onReset={noop}
          onRetry={noop}
          onSuggest={() =>
            setSuggestion(
              id === 'suggest-failed'
                ? { kind: 'failed', error: NO_BOARD }
                : { kind: 'ready', suggestion: board },
            )
          }
          onAcceptSuggestion={() => {
            if (suggestion?.kind === 'ready') {
              setShown({ tabs: suggestion.suggestion.tabs, custom: true })
            }
            setSuggestion(undefined)
          }}
          onDismissSuggestion={() => setSuggestion(undefined)}
          {...(custom && !suggestion ? { openFirst: 'in-review' } : {})}
        />
      </View>
    </Phone>
  )
}

const PROPOSALS: Record<string, { provider: string; suggestion: GroupTicketTabsSuggestionState }> =
  {
    azure: {
      provider: 'Azure DevOps · Acme Boards',
      suggestion: { kind: 'ready', suggestion: AZURE_SUGGESTION },
    },
    jira: {
      provider: 'Jira · acme.atlassian.net',
      suggestion: { kind: 'ready', suggestion: JIRA_SUGGESTION },
    },
    reading: { provider: 'Jira · acme.atlassian.net', suggestion: { kind: 'reading' } },
    failed: {
      provider: 'Jira · acme.atlassian.net',
      suggestion: { kind: 'failed', error: NO_BOARD },
    },
  }

function Proposal({ address }: { address: URLSearchParams }) {
  const { theme } = useNativeTheme()
  const shown = PROPOSALS[address.get('state') ?? 'azure'] ?? PROPOSALS.azure!
  const [suggestion, setSuggestion] = useState<GroupTicketTabsSuggestionState | undefined>(
    shown.suggestion,
  )
  const view = groupTicketTabsSuggestionView(suggestion, false)
  return (
    <Phone>
      <View style={{ padding: 12, gap: 12 }}>
        <Text style={{ fontSize: 15, fontWeight: '600', color: theme.text.primary }}>
          Ticket connection
        </Text>
        <Text style={{ fontSize: 13, color: theme.text.primary }}>{shown.provider}</Text>
        <Text style={{ fontSize: 13, color: theme.text.secondary, alignSelf: 'flex-end' }}>
          Saved
        </Text>
        {view ? (
          <GroupTicketTabsSuggestionCard
            view={view}
            ask={GROUP_TICKET_TABS_TEXT.proposalHeading}
            cancelLabel={GROUP_TICKET_TABS_TEXT.notNow}
            onAccept={() => setSuggestion(undefined)}
            onCancel={() => setSuggestion(undefined)}
          />
        ) : null}
      </View>
    </Phone>
  )
}

function Paste({ address }: { address: URLSearchParams }) {
  const [box, setBox] = useState(BOX_FROM_OFFER)
  const [mode, setMode] = useState<ColleagueReviewMode>(
    address.get('state') === 'in-chat' ? 'inline' : 'process',
  )
  return (
    <Phone>
      <View style={{ padding: 12 }}>
        <ColleagueReviewPasteForm
          box={box}
          now={SLACK_NOW}
          onChange={(draft) => setBox({ ...box, draft })}
          mode={mode}
          onModeChange={setMode}
          modelChip={
            <RunModelChip
              model={{ tool: 'claude-code', tag: 'CLI', model: 'Opus 5.5', effort: undefined }}
            />
          }
          onStart={noop}
          pickFiles={async () => []}
        />
      </View>
    </Phone>
  )
}

function Merge({ address }: { address: URLSearchParams }) {
  const merge = mergeWith(address.get('state') === 'not-moved' ? MERGE_NOT_MOVED : MERGE_MOVED)
  const view = colleagueReviewCardView({
    tool: 'record',
    ticketKey: REVIEW_TICKET,
    review: ROUND_TWO_WITH_PRS,
    thread: true,
  })
  return (
    <Phone>
      <View style={{ padding: 12 }}>
        <ColleagueReviewCard
          view={view}
          onDrop={noop}
          onGiven={noop}
          onPost={noop}
          merge={merge}
          onApproveAndMerge={noop}
        />
      </View>
    </Phone>
  )
}

/** The Tickets tab by status, the ticket page and their settings on mobile, at `?view=<id>&state=…`, as the web scenes. */
export const TICKET_TAB_VIEWS: readonly NativeView[] = [
  { id: 'ticket-tabs', title: 'Tickets by status tab', render: (a) => <Tabs address={a} /> },
  { id: 'ticket-page', title: 'Ticket page', render: (a) => <Page address={a} /> },
  {
    id: 'ticket-tabs-settings',
    title: 'Ticket tabs in Settings',
    render: (a) => <Editor address={a} />,
  },
  {
    id: 'ticket-tabs-proposal',
    title: 'Ticket tabs proposed on binding',
    render: (a) => <Proposal address={a} />,
  },
  {
    id: 'review-agent-pick',
    title: 'Review paste box — agent',
    render: (a) => <Paste address={a} />,
  },
  {
    id: 'review-merge-move',
    title: 'Approve & merge — ticket move',
    render: (a) => <Merge address={a} />,
  },
]
