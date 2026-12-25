import type { WorkScope } from 'thefactory-tools/types'
import type { ReactNode } from 'react'
import {
  launchAgentPickMetadata,
  processStopRef,
  StopDrafts,
  useGroupTicketPage,
  useLaunchAgentPick,
  type LaunchModelChipSlot,
} from '../../../headless'
import type { ChatContext } from '../../../headless/api'
import ColleagueReviewPasteBox from './ColleagueReviewPasteBox'
import GroupTicketPage from './GroupTicketPage'
import { ticketReviewClose } from './ReviewCloseControl'
import { openStartedReview } from './GroupTicketsScreen'
import UnsentStopWords from '../process/UnsentStopWords'
import TicketReviewRunCard from './TicketReviewRunCard'

export type GroupTicketPageScreenProps = {
  groupId: string
  ticketKey: string
  /** Back to the Tickets tab; without it the app bar's back stands in. */
  onBack?: () => void
  onOpenStory: (groupStoryId: string) => void
  onOpenPartStory: (projectId: string, storyId: string) => void
  /** Open a run's page in its project: a review run, or the run a round started as a run is reviewed in. */
  onOpenRun: (scope: WorkScope, runId: string) => void
  /** Open a ticket's chat once it has started, or one of its chats. */
  onOpenChat: (context: ChatContext) => void
  /** The app's model chip — the agent a review round runs on. */
  renderModelChip?: (picked: LaunchModelChipSlot) => ReactNode
}

/** A ticket's page, live, with the paste box its Review opens, and the run working it on top with the run's own card. */
export function GroupTicketPageScreen({
  groupId,
  ticketKey,
  onBack,
  onOpenStory,
  onOpenPartStory,
  onOpenRun,
  onOpenChat,
  renderModelChip,
}: GroupTicketPageScreenProps) {
  const { pick, slot } = useLaunchAgentPick()
  const page = useGroupTicketPage(groupId, ticketKey)
  const reviewStop = page.reviewRun.run && processStopRef(page.reviewRun.run)?.key
  const open = (going: Promise<{ context: ChatContext } | undefined>) => {
    void going.then((started) => {
      if (started) onOpenChat(started.context)
    })
  }
  return (
    <StopDrafts stop={reviewStop} owner={JSON.stringify([groupId, ticketKey])}>
      <div className="flex h-full min-h-0 flex-col overflow-y-auto">
        <UnsentStopWords className="mx-3 mt-3" />
        <GroupTicketPage
          state={page.state}
          starting={page.starting}
          busy={page.busy}
          startError={page.startError}
          reviewing={page.reviewing}
          merge={page.merge}
          onApproveAndMerge={page.approveAndMerge}
          onResolveHere={page.resolveHere}
          onAskDeveloper={page.askDeveloper}
          onDiscuss={() => open(page.discuss())}
          onTake={() => open(page.take())}
          onReview={page.review}
          onOpenStory={onOpenStory}
          onOpenPartStory={onOpenPartStory}
          onOpenRun={onOpenRun}
          onOpenChat={onOpenChat}
          onRetry={page.refresh}
          reviewClose={ticketReviewClose(groupId, ticketKey, page.state)}
          {...(page.reviewRun.kind
            ? { runCard: <TicketReviewRunCard reviewRun={page.reviewRun} /> }
            : {})}
          {...(onBack ? { onBack } : {})}
        />
        {page.reviewBox ? (
          <ColleagueReviewPasteBox
            box={page.reviewBox}
            onChange={page.editReview}
            mode={page.reviewMode}
            onModeChange={page.setReviewMode}
            {...(renderModelChip ? { modelChip: renderModelChip(slot) } : {})}
            onStart={() =>
              void page.startReview(launchAgentPickMetadata(pick)).then((started) => {
                if (!started) return
                openStartedReview(started, onOpenChat, onOpenRun)
                page.refresh()
              })
            }
            onClose={page.closeReview}
          />
        ) : null}
      </div>
    </StopDrafts>
  )
}
