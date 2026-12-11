import { memo, useEffect, useMemo, useState, type ReactNode } from 'react'
import Code from '../../Code'
import { BottomSheet } from '../../../primitives/BottomSheet'
import { Switch } from '../../../primitives/Switch'
import Tooltip from '../../../primitives/Tooltip'
import { IconChevron } from '../../../icons'
import {
  safePreviewString,
  toolArgDisplay,
  toolNotRunReason,
  toolRowReason,
} from '../../../../headless/utils/toolPreview'
import { formatDurationMs } from '../../../../headless/utils/time'
import { toolRowFellShort, toolRowMilestone } from '../../../../headless/utils/gitSetupApproval'
import { commitReceiptView } from '../../../../headless/utils/gitChangeApproval'
import { slowToolLabel } from '../../../../headless/utils/backgroundJobs'
import {
  BACKGROUND_TOOL_RESULT_TYPE,
  TOOL_SLOW_TICK_MS,
} from '../../../../headless/utils/backgroundJobsConstants'
import { backgroundJobIconOf } from '../../../../headless/utils/backgroundJobRow'
import { useBackgroundJobRow } from '../../../../headless/hooks/useBackgroundJob'
import BackgroundJobLine from './BackgroundJobLine'
import StatusIcon, { StatusChip } from './StatusIcon'
import ToolArgInline from './ToolArgInline'
import ToolCallHoverCard from './ToolCallHoverCard'
import ToolOriginBadge from './ToolOriginBadge'
import ToolRowMilestoneLine from './ToolRowMilestoneLine'
import { CommitReceiptConnected } from '../CommitReceipt'
import AlwaysAllowControl from '../AlwaysAllowControl'
import { alwaysAllowChoiceView } from '../../../../headless/utils/alwaysAllow'
import type { AlwaysAllowScope, GrantCovers } from '../../../../headless/utils/chatTypes'
import type { ToolCall, ToolResultType } from './types'
import {
  isSendChatMessageTool,
  sendChatMessageView,
} from '../../../../headless/utils/sendChatMessageView'
import SendChatMessageCard from '../SendChatMessageCard'
import {
  isTicketStatusMoveTool,
  ticketStatusMoveProvider,
} from '../../../../headless/utils/ticketStatusMove'
import { TicketStatusMoveConnected } from '../TicketStatusMoveCard'
import { isTicketStoryProposalTool } from '../../../../headless/utils/ticketStoryProposal'
import { TicketStoryProposalConnected } from '../TicketStoryProposalCard'
import { colleagueReviewToolOf } from '../../../../headless/utils/colleagueReviewCard'
import { ColleagueReviewConnected } from '../ColleagueReviewCard'
import StoredSecretCard from '../StoredSecretCard'
import {
  isShowStoredSecretTool,
  storedSecretView,
} from '../../../../headless/utils/storedSecretView'
import ToolAskRowCard from '../ToolAskRowCard'
import ChatMadeItems from '../ChatMadeItems'
import type { ResourceLink } from 'thefactory-tools/types'
import type { PendingToolGrant } from '../../../../headless/utils/chatTypes'
import { toolAskRowView } from '../../../../headless/utils/toolAskRow'
import { findToolsRowView } from '../../../../headless/utils/toolCatalogueUtils'
import { appNoteToolRow } from '../../../../headless/utils/appNoteToolRows'
import { useChatFileViewing } from '../attachments/ChatFileViewingContext'

// Web small-screen breakpoint mirrors the rest of the package
// (`FileSelector`, `CollapsibleSidebar`) so a single CSS-media-query value
// drives every "switch to tap/bottom-sheet UI" rule across the app.
const SMALL_SCREEN_MEDIA_QUERY = '(max-width: 767px)'

function useIsSmallScreen(): boolean {
  const [isSmall, setIsSmall] = useState(() =>
    typeof window === 'undefined' ? false : window.matchMedia(SMALL_SCREEN_MEDIA_QUERY).matches,
  )
  useEffect(() => {
    if (typeof window === 'undefined') return
    const mq = window.matchMedia(SMALL_SCREEN_MEDIA_QUERY)
    const handler = (e: MediaQueryListEvent) => setIsSmall(e.matches)
    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [])
  return isSmall
}

export type ToolCallCardProps = {
  toolCall: ToolCall
  result?: unknown
  resultType?: ToolResultType
  durationMs?: number
  /** When the call was made — a running call says where it waits once it has run a while. */
  startedAt?: string
  /**
   * Optional pluggable result renderer. The card itself stays renderer-
   * agnostic; consumers (web, desktop) pass a registry that maps the
   * tool name to a custom React node. When omitted, the card falls back
   * to a JSON dump of the result inside `<Code>`.
   *
   * Same signature is forwarded to the hover card so the rich preview
   * uses the same registry.
   */
  renderResult?: (args: {
    toolCall: ToolCall
    result?: unknown
    resultType?: ToolResultType
  }) => ReactNode
  /**
   * Optional path/headline shown under the tool name (e.g. the file the
   * tool operates on). Renderers in web compute this from arguments via
   * `getToolHeaderPath`; the card itself doesn't know the schema.
   */
  headerPath?: string

  // ----- Inline tool-confirmation flow (mirrors desktop) -----

  /** Pre-applied preview for `require_confirmation` write tools — host
   * supplies it via `MessageList.previewTool`. When `selectable` is true
   * and a preview is available it's forwarded to the hover card so the
   * user sees what the tool will do before granting it. */
  previewResult?: unknown
  /** When true, the card shows a checkbox the user can toggle to grant /
   * deny this specific tool inside an inline confirmation batch. */
  selectable?: boolean
  /** Whether the checkbox is checked. */
  selected?: boolean
  onToggleSelect?: () => void
  /** Where "Always allow" may apply for this call, the default first. Defaults to this chat only. */
  alwaysAllowScopes?: readonly AlwaysAllowScope[]
  /** What an always-allow of this call covers. Defaults to the whole tool. */
  grantCovers?: GrantCovers
  /** Marked "Always allow" in this place: the batch's Resume grants it there. */
  alwaysAllowScope?: AlwaysAllowScope
  /** Mark "Always allow" in `scope`, or (`undefined`) unmark — offered beside the toggle. */
  onAlwaysAllow?: (scope: AlwaysAllowScope | undefined) => void
  /** Route an in-app `overseer://…` link on the row (a sent message's target chat). */
  onResourceLink?: (link: ResourceLink) => void
  /** The chat this row is in, by name — the sender of a message the call sends to another chat. */
  sourceChatTitle?: string
  /**
   * The ask this row decides. Where its card says more than the row, the row
   * reads compact — the card's headline, "Cannot be undone" where it is — and
   * opens to that card on click.
   */
  ask?: PendingToolGrant
  /** Start with the ask's card open. */
  askOpen?: boolean
  /**
   * The place of the page the agent has open beside the chat, as notes name it: a pointing tool's
   * row names it when the call names no file or address. Defaults to the chat's
   * (`ChatFileViewingProvider`).
   */
  appNotePlace?: string
}

const CHAT_ONLY: readonly AlwaysAllowScope[] = ['chat']

function jsonString(v: unknown): string {
  return safePreviewString(v).text
}

function ToolCallCardInner({
  toolCall,
  result,
  resultType,
  durationMs,
  startedAt,
  renderResult,
  headerPath,
  previewResult,
  selectable = false,
  selected = false,
  onToggleSelect,
  alwaysAllowScopes = CHAT_ONLY,
  grantCovers = 'tool',
  alwaysAllowScope,
  onAlwaysAllow,
  onResourceLink,
  sourceChatTitle,
  ask,
  askOpen = false,
  appNotePlace,
}: ToolCallCardProps) {
  const viewing = useChatFileViewing()
  const pageNow = appNotePlace ?? viewing?.pageNow ?? ''
  const [argsOpen, setArgsOpen] = useState(false)
  const askView = useMemo(
    () => (ask && selectable ? toolAskRowView(ask) : undefined),
    [ask, selectable],
  )
  const [cardOpen, setCardOpen] = useState(askOpen)
  const [resultOpen, setResultOpen] = useState(false)
  // A running call's row counts how long it has waited; nothing else re-renders
  // a memoised card while its call is open.
  const [, setTick] = useState(0)
  useEffect(() => {
    if (resultType !== 'running' || startedAt === undefined) return
    const id = setInterval(() => setTick((t) => t + 1), TOOL_SLOW_TICK_MS)
    return () => clearInterval(id)
  }, [resultType, startedAt])
  const [sheetOpen, setSheetOpen] = useState(false)
  const isSmallScreen = useIsSmallScreen()
  const storedSecret = useMemo(
    () =>
      isShowStoredSecretTool(toolCall.name)
        ? storedSecretView({ args: toolCall.arguments, result, resultType })
        : undefined,
    [toolCall.name, toolCall.arguments, result, resultType],
  )
  const lookup = useMemo(
    () => findToolsRowView(toolCall, result, resultType),
    [toolCall, result, resultType],
  )
  const noteRow = useMemo(
    () =>
      appNoteToolRow(
        toolCall.name,
        toolCall.arguments,
        resultType === 'success' ? result : undefined,
        pageNow,
      ),
    [toolCall.name, toolCall.arguments, result, resultType, pageNow],
  )
  const job = useBackgroundJobRow({ name: toolCall.name, args: toolCall.arguments, result })
  const inBackground = resultType === BACKGROUND_TOOL_RESULT_TYPE
  const jobIcon = inBackground && job.view ? backgroundJobIconOf(job.view) : undefined

  const hasArgs = useMemo(() => {
    const a = toolCall.arguments
    if (!a) return false
    if (typeof a !== 'object') return true
    return Object.keys(a as object).length > 0
  }, [toolCall.arguments])

  // Compact one-line view of the args, shown inline next to the tool name (paths
  // render with the nice dir+filename display, a command/pattern as a code
  // snippet); the full args expand under the chevron. Falls back to a JSON
  // one-liner when no single field stands in for the call.
  const argDisplay = useMemo(() => {
    if (noteRow) return noteRow.arg ? { kind: 'text' as const, text: noteRow.arg } : null
    if (!hasArgs) return null
    return (
      toolArgDisplay(toolCall) ?? { kind: 'text' as const, text: jsonString(toolCall.arguments) }
    )
  }, [hasArgs, toolCall, noteRow])
  const timeLabel = durationMs ? formatDurationMs(durationMs) : ''
  const milestone = toolRowMilestone(
    toolCall.name,
    result,
    resultType,
    toolCall.awaitingDecision === true,
    toolCall.executionResult,
  )

  // A commit the person approved is one receipt line, in place of the row:
  // committing was the decision, and the line says what came of it.
  const receipt = commitReceiptView(toolCall.name, result, resultType, toolCall.changeFiles)
  if (receipt) return <CommitReceiptConnected view={receipt} runId={toolCall.runId} />

  const hasPopup = resultType !== 'aborted' && !lookup
  const isRequireConfirm = resultType === 'require_confirmation'
  const alreadyHandled = toolCall.alreadyHandled
  const reason = alreadyHandled ?? toolRowReason(resultType, result)
  const ticketMove = isTicketStatusMoveTool(toolCall.name)
  const ticketStory = isTicketStoryProposalTool(toolCall.name)
  const reviewTool = colleagueReviewToolOf(toolCall.name)
  const ownCard = ticketMove || ticketStory || reviewTool !== undefined
  const detail =
    lookup?.names !== undefined
      ? null
      : resultType === 'errored'
        ? { code: jsonString(result), language: 'text' as const, label: 'View error' }
        : resultType === 'success'
          ? { code: jsonString(result), language: 'json' as const, label: 'View result' }
          : resultType === 'not_allowed' && result !== undefined && reason === undefined
            ? {
                code: toolNotRunReason(result),
                language: 'text' as const,
                label: 'Why it did not run',
              }
            : null

  const anchorClassName = [
    'block w-full rounded-md border text-sm text-(--text-primary)',
    'focus:outline-none focus:ring-2 focus:ring-blue-500/40',
    isRequireConfirm
      ? 'bg-teal-500/15 border-teal-500/60'
      : 'border-(--border-subtle) bg-(--surface-overlay)',
  ].join(' ')

  const body = (
    <>
      {/* Row 1: status icon · tool name · compact input · time chip · chevron.
          The status icon (left) conveys outcome, so no separate status pill. On a
          narrow row the input drops to a line of its own, readable in full width. */}
      <div className="@container">
        <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 px-3 py-2">
          <StatusIcon
            resultType={jobIcon?.resultType ?? resultType}
            fellShort={jobIcon?.fellShort ?? toolRowFellShort(resultType, milestone)}
            alreadyHandled={alreadyHandled !== undefined}
          />
          <span className="min-w-0 truncate font-semibold">
            {noteRow?.label ?? lookup?.label ?? toolCall.name}
          </span>
          <ToolOriginBadge origin={toolCall.origin} />
          {askView ? (
            <>
              <span
                className="min-w-0 flex-1 truncate text-(--text-secondary) @max-md:order-last @max-md:basis-full"
                title={askView.headline}
              >
                {askView.headline}
              </span>
              <span className="hidden flex-1 @max-md:block" aria-hidden />
            </>
          ) : argDisplay && !ownCard ? (
            <>
              <ToolArgInline
                display={argDisplay}
                className="@max-md:order-last @max-md:basis-full"
              />
              <span className="hidden flex-1 @max-md:block" aria-hidden />
            </>
          ) : (
            <span className="flex-1" />
          )}
          <StatusChip
            resultType={resultType}
            timeLabel={timeLabel}
            awaitingDecision={toolCall.awaitingDecision === true}
            alreadyHandled={alreadyHandled !== undefined}
            {...(inBackground && job.view?.label ? { label: job.view.label } : {})}
            slowLabel={
              resultType === 'running'
                ? slowToolLabel({
                    ...(toolCall.origin !== undefined ? { origin: toolCall.origin } : {}),
                    ...(startedAt !== undefined ? { startedAt } : {}),
                    nowMs: Date.now(),
                  })
                : undefined
            }
          />
          {/* The grant toggle shows ONLY for genuinely confirmable tools awaiting
            the user's approval — never for auto-call / already-running tools. */}
          {askView?.tag ? (
            <span className="shrink-0 rounded-full bg-(--status-blocked-soft-bg) px-2 py-0.5 text-[11px] font-semibold text-(--status-blocked-soft-fg)">
              {askView.tag}
            </span>
          ) : null}
          {selectable && onAlwaysAllow ? (
            <span onClick={(e) => e.stopPropagation()}>
              <AlwaysAllowControl
                view={alwaysAllowChoiceView({
                  scopes: alwaysAllowScopes,
                  toolName: toolCall.name,
                  covers: grantCovers,
                  ...(alwaysAllowScope ? { marked: alwaysAllowScope } : {}),
                })}
                toolName={toolCall.name}
                onChoose={onAlwaysAllow}
              />
            </span>
          ) : null}
          {selectable ? (
            <span onClick={(e) => e.stopPropagation()}>
              <Switch checked={!!selected} onCheckedChange={() => onToggleSelect?.()} />
            </span>
          ) : null}
          {askView ? (
            <button
              type="button"
              className="p-1 rounded hover:bg-(--surface-raised) shrink-0"
              onClick={(e) => {
                e.stopPropagation()
                setCardOpen((v) => !v)
              }}
              aria-expanded={cardOpen}
              aria-label={cardOpen ? 'Hide details' : 'Show details'}
            >
              <IconChevron
                className="w-4 h-4 transition-transform"
                style={{ transform: `rotate(${cardOpen ? 90 : 0}deg)` }}
              />
            </button>
          ) : hasArgs ? (
            <button
              type="button"
              className="p-1 rounded hover:bg-(--surface-raised) shrink-0"
              onClick={(e) => {
                e.stopPropagation()
                setArgsOpen((v) => !v)
              }}
              aria-expanded={argsOpen}
              aria-label="Toggle arguments"
            >
              <IconChevron
                className="w-4 h-4 transition-transform"
                style={{ transform: `rotate(${argsOpen ? 90 : 0}deg)` }}
              />
            </button>
          ) : null}
        </div>
      </div>

      {reason && !ownCard ? (
        <div className="-mt-1 px-3 pb-2">
          <p
            className={`line-clamp-3 text-xs leading-snug break-words ${resultType === 'errored' ? 'text-(--status-stuck-soft-fg)' : 'text-(--text-secondary)'}`}
            title={reason}
          >
            {reason}
          </p>
        </div>
      ) : null}

      {job.view ? (
        <BackgroundJobLine view={job.view} onCancel={job.cancel} showLabel={!inBackground} />
      ) : null}

      {lookup?.foundLine && !reason ? (
        <div className="-mt-1 px-3 pb-2">
          <p
            className="line-clamp-2 text-xs leading-snug break-words text-(--text-secondary)"
            title={lookup.foundLine}
          >
            {lookup.foundLine}
          </p>
        </div>
      ) : null}

      {milestone ? <ToolRowMilestoneLine milestone={milestone} /> : null}

      {/* What the call made or named — a design proposal, a story, a feature,
          a group story — opens from the row itself, not only from its hover. */}
      <ChatMadeItems
        name={toolCall.name}
        args={toolCall.arguments}
        result={result}
        resultType={resultType}
      />

      {/* A message into another chat speaks for the person there: what goes
          where is read on the row itself, before and after the decision —
          never only in a hover. */}
      {isSendChatMessageTool(toolCall.name) ? (
        <div
          className="border-t border-(--border-subtle) bg-(--surface-base) px-3 py-2.5"
          onClick={(e) => e.stopPropagation()}
        >
          {renderResult?.({ toolCall, result, resultType }) ?? (
            <SendChatMessageCard
              view={sendChatMessageView({
                args: toolCall.arguments,
                result,
                ...(resultType !== undefined ? { resultType } : {}),
              })}
              {...(onResourceLink ? { onResourceLink } : {})}
              {...(sourceChatTitle ? { sourceChatTitle } : {})}
            />
          )}
        </div>
      ) : null}

      {/* A ticket's status move reads on the row itself: the ticket and the
          statuses it moves between, or why it did not move. Its ask's card says
          the same while it is open. */}
      {ticketMove && !(askView && cardOpen) ? (
        <div
          className="border-t border-(--border-subtle) bg-(--surface-base) px-3 py-2.5"
          onClick={(e) => e.stopPropagation()}
        >
          <TicketStatusMoveConnected
            provider={ticketStatusMoveProvider(toolCall.name)}
            args={toolCall.arguments}
            result={result}
            {...(resultType !== undefined ? { resultType } : {})}
            actionId={ask?.id}
          />
        </div>
      ) : null}

      {/* The group story proposed for a ticket reads on the row: what was asked
          for, then the story that was made or why none was. */}
      {ticketStory && !(askView && cardOpen) ? (
        <div
          className="border-t border-(--border-subtle) bg-(--surface-base) px-3 py-2.5"
          onClick={(e) => e.stopPropagation()}
        >
          <TicketStoryProposalConnected
            args={toolCall.arguments}
            result={result}
            {...(resultType !== undefined ? { resultType } : {})}
          />
        </div>
      ) : null}

      {/* A ticket's colleague review reads on its review tools' rows, live: the
          round the call was about, what became of each finding, the reply to
          copy, and the person's own Drop and Given. */}
      {reviewTool && !(askView && cardOpen) ? (
        <div
          className="border-t border-(--border-subtle) bg-(--surface-base) px-3 py-2.5"
          onClick={(e) => e.stopPropagation()}
        >
          <ColleagueReviewConnected
            tool={reviewTool}
            args={toolCall.arguments}
            result={result}
            {...(resultType !== undefined ? { resultType } : {})}
          />
        </div>
      ) : null}

      {/* A stored secret the agent showed the person: revealed on the row, by
          them alone — the agent is told only which one it was. */}
      {storedSecret ? (
        <div
          className="border-t border-(--border-subtle) bg-(--surface-base) px-3 py-2.5"
          onClick={(e) => e.stopPropagation()}
        >
          <StoredSecretCard secret={storedSecret} />
        </div>
      ) : null}

      {toolCall.decisionNote ? (
        <div className="px-3 pb-1.5 text-[11px] text-(--text-secondary)">
          {toolCall.decisionNote}
        </div>
      ) : null}

      {argsOpen && hasArgs ? (
        <div className="px-3 pb-2">
          <Code language="json" code={jsonString(toolCall.arguments)} />
        </div>
      ) : null}

      {detail ? (
        <div className="border-t border-(--border-subtle)">
          <button
            type="button"
            className="w-full flex items-center justify-between px-3 py-1.5 text-left text-xs hover:bg-(--surface-raised)"
            onClick={(e) => {
              e.stopPropagation()
              setResultOpen((v) => !v)
            }}
            aria-expanded={resultOpen}
          >
            <span className="font-medium">{detail.label}</span>
            <span className="text-(--text-secondary)">{resultOpen ? '−' : '+'}</span>
          </button>
          {resultOpen ? (
            <div className="border-t border-(--border-subtle) p-2 max-h-72 overflow-auto bg-(--surface-raised)">
              <Code language={detail.language} code={detail.code} />
            </div>
          ) : null}
        </div>
      ) : null}

      {ask && askView && cardOpen ? (
        <div
          className="cursor-auto border-t border-(--border-subtle) bg-(--surface-base) p-2"
          onClick={(e) => e.stopPropagation()}
        >
          <ToolAskRowCard grant={ask} onClose={() => setCardOpen(false)} />
        </div>
      ) : null}
    </>
  )

  if (askView) {
    return (
      <div
        role="button"
        tabIndex={0}
        aria-expanded={cardOpen}
        className={`${anchorClassName} cursor-pointer`}
        onClick={() => setCardOpen((v) => !v)}
        onKeyDown={(e) => {
          if (e.target !== e.currentTarget) return
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            setCardOpen((v) => !v)
          }
        }}
      >
        {body}
      </div>
    )
  }

  if (!hasPopup) {
    return <div className={anchorClassName}>{body}</div>
  }

  // When the tool is awaiting confirmation and the host supplied a preview,
  // forward it to the hover card as the `result` so the rich preview can
  // render the proposed diff/patch.
  const hoverResult = previewResult ?? result

  const isSmall = toolCall.name === 'completeAssignment' || toolCall.name === 'blockFeature'
  const canShowSplitToggle =
    (toolCall.name === 'writeFile' && resultType !== undefined && resultType !== 'errored') ||
    ((toolCall.name === 'updateStory' || toolCall.name === 'updateFeature') &&
      (resultType === 'require_confirmation' ||
        resultType === 'pending' ||
        resultType === 'running'))

  // Small-screen viewports get a tap-to-open bottom sheet instead of the
  // hover-driven tooltip. Touch devices either can't trigger `:hover` at
  // all, or fire it as a sticky single-tap, so the tooltip path is
  // unreliable there. This mirrors the native mobile pattern in
  // `ToolPreviewSheet` so the rich preview reads the same on both.
  if (isSmallScreen) {
    return (
      <>
        <div
          role="button"
          tabIndex={0}
          className={`${anchorClassName} cursor-pointer`}
          onClick={() => setSheetOpen(true)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              setSheetOpen(true)
            }
          }}
        >
          {body}
        </div>
        <BottomSheet
          isOpen={sheetOpen}
          onClose={() => setSheetOpen(false)}
          ariaLabel={`Tool call: ${toolCall.name}`}
          minHeightFraction={0.2}
          maxHeightFraction={0.8}
        >
          <div className="overflow-auto p-3">
            <ToolCallHoverCard
              toolCall={toolCall}
              result={hoverResult}
              resultType={resultType}
              renderResult={renderResult}
              splitToggle={canShowSplitToggle}
              headerPath={headerPath}
              variant={isSmall ? 'small' : 'default'}
              widthMode="fluid"
            />
          </div>
        </BottomSheet>
      </>
    )
  }

  return (
    <Tooltip
      variant="bare"
      sideAlign="start"
      placement="right"
      delayMs={150}
      content={
        <ToolCallHoverCard
          toolCall={toolCall}
          result={hoverResult}
          resultType={resultType}
          renderResult={renderResult}
          splitToggle={canShowSplitToggle}
          headerPath={headerPath}
          variant={isSmall ? 'small' : 'default'}
        />
      }
      anchorAs="div"
      anchorClassName={anchorClassName}
      anchorTabIndex={0}
    >
      {body}
    </Tooltip>
  )
}

export default memo(ToolCallCardInner)
