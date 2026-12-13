import type { WorkScope } from 'thefactory-tools/types'
import type { ReactNode } from 'react'
import {
  launchAgentPickMetadata,
  reviewChatContext,
  reviewStartedDestination,
  useGroupTickets,
  useLaunchAgentPick,
  type ColleagueReviewStarted,
  type LaunchModelChipSlot,
  type TicketRunOpen,
} from '../../../headless'
import type { ChatContext } from '../../../headless/api'
import ColleagueReviewPasteBox from './ColleagueReviewPasteBox'
import GroupTicketsList from './GroupTicketsList'

export type GroupTicketsScreenProps = {
  groupId: string
  onOpenStory: (groupStoryId: string) => void
  /** Open a ticket's chat, once it has started — its review chat too. */
  onOpenChat: (context: ChatContext) => void
  /** Open Settings → Group, for a group with no ticket connection. */
  onOpenSettings: () => void
  /** Open a run's page: the run working a ticket, or the run a round started as a run is reviewed in — with the ticket's key. */
  onOpenRun: (scope: WorkScope, runId: string, ticketKey?: string) => void
  /** Open a ticket's page: what a press on its row does. */
  onOpenTicket: (ticketKey: string) => void
  /** The app's model chip — the agent a review round runs on. */
  renderModelChip?: (picked: LaunchModelChipSlot) => ReactNode
}

/** Open a started round where it is reviewed: its run, which has no chat of the ticket's, else its review chat. */
export function openStartedReview(
  started: ColleagueReviewStarted,
  onOpenChat: (context: ChatContext) => void,
  onOpenRun: (scope: WorkScope, runId: string, ticketKey?: string) => void,
): void {
  const to = reviewStartedDestination(started)
  if (to.kind === 'run') onOpenRun(to.scope, to.runId, started.review.ticketKey)
  else onOpenChat(to.context)
}

/** Open what a ticket's run line opens: a run on its page, with the ticket's key, a group run on its group story, a reviewed ticket's review chat. */
export function openTicketRun(
  open: TicketRunOpen,
  groupId: string,
  on: {
    onOpenStory: (groupStoryId: string) => void
    onOpenRun: (scope: WorkScope, runId: string, ticketKey?: string) => void
    onOpenChat: (context: ChatContext) => void
  },
  ticketKey?: string,
): void {
  if (open.kind === 'group-run') on.onOpenStory(open.groupStoryId)
  else if (open.kind === 'review-chat') on.onOpenChat(reviewChatContext(groupId, open.ticketKey))
  else on.onOpenRun(open.scope, open.runId, ticketKey)
}

/**
 * A group's Tickets tab: its tickets (Jira or Azure DevOps) by tab, to open, discuss, take or
 * review — from an update its Slack thread brought too — each saying the run
 * working it, live, with a way to open it. The agent picked for a review
 * stays picked for the next one.
 */
export function GroupTicketsScreen({
  groupId,
  onOpenStory,
  onOpenChat,
  onOpenSettings,
  onOpenRun,
  onOpenTicket,
  renderModelChip,
}: GroupTicketsScreenProps) {
  const { pick, slot } = useLaunchAgentPick()
  const {
    view,
    query,
    setQuery,
    pickTab,
    setOnlyMine,
    discuss,
    plan,
    togglePick,
    clearPicks,
    setReferences,
    pickReference,
    removeSuggestedReference,
    planPicked,
    loadMore,
    refresh,
    reviewBox,
    openReview,
    dismissOffer,
    closeReview,
    editReview,
    reviewMode,
    setReviewMode,
    startReview,
  } = useGroupTickets(groupId)
  const open = (going: Promise<{ context: ChatContext } | undefined>) => {
    void going.then((started) => {
      if (started) onOpenChat(started.context)
    })
  }
  return (
    <div className="flex h-full min-h-0 flex-col overflow-y-auto">
      <GroupTicketsList
        view={view}
        query={query}
        onQueryChange={setQuery}
        onPickTab={pickTab}
        onOnlyMineChange={setOnlyMine}
        onOpen={onOpenTicket}
        onDiscuss={(key) => open(discuss(key))}
        onPlan={(key) => open(plan(key))}
        together={{
          onTogglePick: togglePick,
          onTakePicked: () => open(planPicked()),
          onClearPicks: clearPicks,
          onReferencesChange: setReferences,
          onPickReference: pickReference,
          onRemoveSuggested: removeSuggestedReference,
        }}
        onReview={openReview}
        onDismissOffer={dismissOffer}
        onOpenStory={onOpenStory}
        onOpenRun={(open, ticketKey) =>
          openTicketRun(open, groupId, { onOpenStory, onOpenRun, onOpenChat }, ticketKey)
        }
        onOpenSettings={onOpenSettings}
        onRetry={() => void refresh()}
        onLoadMore={(name) => void loadMore(name)}
      />
      {reviewBox ? (
        <ColleagueReviewPasteBox
          box={reviewBox}
          onChange={editReview}
          mode={reviewMode}
          onModeChange={setReviewMode}
          {...(renderModelChip ? { modelChip: renderModelChip(slot) } : {})}
          onStart={() =>
            void startReview(launchAgentPickMetadata(pick)).then((started) => {
              if (started) openStartedReview(started, onOpenChat, onOpenRun)
            })
          }
          onClose={closeReview}
        />
      ) : null}
    </div>
  )
}
