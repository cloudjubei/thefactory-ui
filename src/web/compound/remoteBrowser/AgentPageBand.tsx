import { agentPageCaption } from '../../../headless/utils/remoteBrowserAgent'
import { REMOTE_BROWSER_AGENT_TEXT } from '../../../headless/utils/remoteBrowserConstants'
import type {
  RemoteBrowserAgentActivity,
  RemoteBrowserSession,
} from '../../../headless/utils/remoteBrowserTypes'
import { shortAddress } from '../../../headless/utils/webAddress'
import { Button } from '../../primitives/Button'

export type AgentPageBandProps = {
  /** The page the chat's agent uses. */
  page: RemoteBrowserSession
  /** What the agent is doing, from `useRemoteBrowser`; a step on another page says nothing here. */
  activity?: RemoteBrowserAgentActivity | null
  /** Shows the page beside the chat; left out while it shows there. */
  onWatch?: () => void
}

/**
 * A band of the composer while the chat's agent uses a page: that it does, where, what it is doing
 * on it now, and Watch to see it beside the chat. It sits right above the composer, as the
 * pointing bar does, in the agent's colour.
 */
export default function AgentPageBand({ page, activity, onWatch }: AgentPageBandProps) {
  const caption = agentPageCaption(page, activity)
  return (
    <div
      data-agent-page
      role="region"
      aria-label={REMOTE_BROWSER_AGENT_TEXT.usingPage}
      className="flex min-h-13 shrink-0 items-center gap-2 border-t-2 border-(--status-running-bg) bg-(--status-running-soft-bg) px-3 py-2"
    >
      <span
        aria-hidden
        className="size-2 shrink-0 animate-pulse rounded-full bg-(--status-running-bg) shadow-[0_0_0_3px_var(--status-running-soft-bg)]"
      />
      <div aria-live="polite" className="flex min-w-0 flex-1 flex-col justify-center">
        <div className="flex min-w-0 items-baseline gap-1.5">
          <span className="shrink-0 whitespace-nowrap text-[13px] font-semibold text-(--status-running-soft-fg)">
            {REMOTE_BROWSER_AGENT_TEXT.usingPage}
          </span>
          <span className="min-w-0 truncate text-[12px] text-(--text-secondary)">
            · {shortAddress(page.url)}
          </span>
        </div>
        {caption ? (
          <span data-agent-caption className="truncate text-[12px] text-(--text-secondary)">
            {caption}
          </span>
        ) : null}
      </div>
      {onWatch ? (
        <Button
          variant="secondary"
          size="sm"
          aria-label={REMOTE_BROWSER_AGENT_TEXT.watchLabel}
          title={REMOTE_BROWSER_AGENT_TEXT.watchLabel}
          onClick={onWatch}
        >
          {REMOTE_BROWSER_AGENT_TEXT.watch}
        </Button>
      ) : null}
    </div>
  )
}
