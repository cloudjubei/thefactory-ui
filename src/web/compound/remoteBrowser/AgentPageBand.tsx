import { agentPageCaption } from '../../../headless/utils/remoteBrowserAgent'
import { REMOTE_BROWSER_AGENT_TEXT } from '../../../headless/utils/remoteBrowserConstants'
import type {
  RemoteBrowserAgentActivity,
  RemoteBrowserSession,
} from '../../../headless/utils/remoteBrowserTypes'
import { shortAddress } from '../../../headless/utils/webAddress'
import { IconClose } from '../../icons'
import { Button } from '../../primitives/Button'

export type AgentPageBandProps = {
  /** The page the chat's agent uses. */
  page: RemoteBrowserSession
  /** The agent drives its page now, from `useAgentDriving`; otherwise its page is only left open. */
  working: boolean
  /** What the agent is doing, from `useRemoteBrowser`; a step on another page says nothing here. */
  activity?: RemoteBrowserAgentActivity | null
  /** Shows the page beside the chat; left out while it shows there. */
  onWatch?: () => void
  /** Closes the agent's page; offered once the agent is no longer at work. */
  onClose?: () => void
}

/**
 * A band of the composer for the chat's agent's page. While the agent works: that it uses a page,
 * where, what it is doing on it now, in the agent's colour. Once it is done but the page is still
 * open: a quiet band saying so, with Close. Watch shows the page beside the chat either way.
 */
export default function AgentPageBand({
  page,
  working,
  activity,
  onWatch,
  onClose,
}: AgentPageBandProps) {
  const caption = working ? agentPageCaption(page, activity) : null
  const title = working ? REMOTE_BROWSER_AGENT_TEXT.usingPage : REMOTE_BROWSER_AGENT_TEXT.pageOpen
  return (
    <div
      data-agent-page={working ? 'working' : 'open'}
      role="region"
      aria-label={title}
      className={`flex min-h-13 shrink-0 items-center gap-2 border-t-2 px-3 py-2 ${
        working
          ? 'border-(--status-running-bg) bg-(--status-running-soft-bg)'
          : 'border-(--border-default) bg-(--surface-muted)'
      }`}
    >
      {working ? (
        <span
          aria-hidden
          className="size-2 shrink-0 animate-pulse rounded-full bg-(--status-running-bg) shadow-[0_0_0_3px_var(--status-running-soft-bg)]"
        />
      ) : null}
      <div aria-live="polite" className="flex min-w-0 flex-1 flex-col justify-center">
        <div className="flex min-w-0 items-baseline gap-1.5">
          <span
            className={`shrink-0 whitespace-nowrap text-[13px] font-semibold ${
              working ? 'text-(--status-running-soft-fg)' : 'text-(--text-primary)'
            }`}
          >
            {title}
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
      {!working && onClose ? (
        <Button
          variant="ghost"
          size="icon"
          aria-label={REMOTE_BROWSER_AGENT_TEXT.closeLabel}
          title={REMOTE_BROWSER_AGENT_TEXT.closeLabel}
          onClick={onClose}
        >
          <IconClose className="size-4" />
        </Button>
      ) : null}
    </div>
  )
}
