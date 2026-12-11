import { useChatFileViewing } from './attachments/ChatFileViewingContext'
import type { ReferenceTarget } from 'thefactory-tools/types'
import { memo, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import Markdown from '../Markdown'
import type { ResourceLink } from 'thefactory-tools/types'
import RichText from '../files/RichText'
import SentAppNotes from './SentAppNotes'
import type { UikitFileMeta } from '../files/FileDisplay'
import type { ChatFileSaving } from '../../../headless/utils/chatFileSaveTypes'
import type { ChatVideoAttachments } from '../../../headless/utils/videoAttachmentTypes'
import MessageFiles from './MessageFiles'
import SentRecordings from './SentRecordings'
import { filesBesideRecordings, recordingRefsOf } from '../../../headless/utils/chatRecordingView'
import Tooltip from '../../primitives/Tooltip'
import { IconRefresh, IconToolbox } from '../../icons'
import { SubagentSteps, ToolCallCard, type ToolCall, type ToolResultType } from './ToolCall'
import BackgroundResultsRow from './BackgroundResultsRow'
import { backgroundJobAnchorOf } from '../../../headless/utils/backgroundJobs'
import type {
  AlwaysAllowScope,
  ChatMessageLike,
  GrantCovers,
  PendingToolGrant,
} from '../../../headless/utils/chatTypes'
import type { MessageDeleteControl } from '../../../headless/utils/chatMessageDeleteTypes'
import type { MessageRestartControl } from '../../../headless/utils/chatMessageRestartTypes'
import { cliDotColor, cliLabel, parseCliAgentModelTag } from '../../../headless/utils/cliRunner'
import { modelDisplayName } from '../../../headless/utils/runModel'
import {
  costDetailsView,
  messageUsageCost,
  messageUsageSourceLabel,
} from '../../../headless/utils/costDetails'
import { USAGE_SOURCE_LABELS } from '../../../headless/utils/costDetailsConstants'
import CostDetailsPanel from '../chips/CostDetailsPanel'
import { ManagerCardView } from './ManagerCards'
import { RunParkClosure } from './ParkClosureLine'
import AnsweredQuestionBubble from './AnsweredQuestionBubble'
import { answeredQuestionOf } from '../../../headless/utils/agentQuestions'
import OpenQuestionsCard from './OpenQuestionsCard'
import ChatStopCard from './ChatStopCard'
import { chatStopRestart } from '../../../headless/utils/chatStopNotice'
import {
  CardRowFrame,
  MessageDeleteButton,
  RestartTurnButton,
  type MessageDeleteBinding,
  type MessageRestartBinding,
} from './MessageRowControls'

function formatFriendlyTimestamp(iso: string): string {
  try {
    const d = new Date(iso)
    if (Number.isNaN(d.getTime())) return ''
    return d.toLocaleString(undefined, {
      hour: '2-digit',
      minute: '2-digit',
      month: 'short',
      day: 'numeric',
    })
  } catch {
    return ''
  }
}

function messageIso(m: ChatMessageLike | undefined): string | undefined {
  if (!m) return undefined
  return m.completedAt ?? m.startedAt
}

function CollapsibleContent({
  children,
  maxHeight = 600,
}: {
  children: ReactNode
  maxHeight?: number
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [expanded, setExpanded] = useState(false)
  const [needsCollapse, setNeedsCollapse] = useState(false)

  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const ro = new ResizeObserver(() => {
      if (!el) return
      setNeedsCollapse(el.scrollHeight > maxHeight + 8)
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [maxHeight])

  return (
    <div className="flex flex-col">
      <div
        ref={containerRef}
        style={{
          maxHeight: expanded ? 'none' : `${maxHeight}px`,
          overflow: expanded ? 'auto' : 'hidden',
        }}
      >
        {children}
      </div>
      {needsCollapse ? (
        <button
          type="button"
          className="self-end mt-2 inline-flex items-center justify-center rounded border border-(--border-subtle) bg-(--surface-overlay) text-(--text-secondary) hover:bg-(--surface-raised) text-[12px] px-3 py-1.5"
          onClick={() => setExpanded((v) => !v)}
        >
          {expanded ? 'Show less' : 'Show more'}
        </button>
      ) : null}
    </div>
  )
}

/**
 * The per-message `$` chip. Hover (or a click, which pins it) opens the same
 * cost details every cost chip opens, so a CLI turn covered by a subscription
 * reads as included — not as `$0.0000`, and never as a missing price. When the
 * message stored where its tokens were spent, the chip says API or CLI.
 */
function UsageChip({ message }: { message: ChatMessageLike }) {
  const usage = message.usage
  const cost = useMemo(
    () => (usage ? messageUsageCost(usage, message.model) : undefined),
    [usage, message.model],
  )
  const view = useMemo(() => costDetailsView(cost), [cost])
  if (!view) return null
  const sourceLabel = cost?.source ? USAGE_SOURCE_LABELS[cost.source] : undefined
  return (
    <Tooltip
      content={<CostDetailsPanel view={view} title="Message usage" />}
      placement="top"
      delayMs={150}
    >
      <button
        type="button"
        className="text-[11px] text-(--text-secondary) inline-flex items-center gap-1 border border-(--border-subtle) bg-(--surface-overlay) rounded-full px-2 py-[2px] hover:bg-(--surface-raised) transition-colors"
        aria-label={sourceLabel ? `Show ${sourceLabel} message usage` : 'Show message usage'}
      >
        <span className="font-medium">$</span>
        {sourceLabel ? (
          <span className="text-[10px] leading-tight font-semibold tracking-wide">
            {sourceLabel}
          </span>
        ) : null}
      </button>
    </Tooltip>
  )
}

export type MessageRowProps = {
  msg: ChatMessageLike & { showModel?: boolean; isFirstInGroup?: boolean }
  globalIndex: number
  totalMessages: number
  isThinking: boolean
  isLast: boolean
  prevUserMessagesLen: number
  enhancedTotalLength: number

  renderToolResult?: (args: {
    toolCall: ToolCall
    result?: unknown
    resultType?: ToolResultType
    sideBySide?: boolean
  }) => ReactNode
  getToolHeaderPath?: (toolCall: ToolCall) => string | undefined

  onDeleteLastMessage?: () => void
  /**
   * Describes the delete affordance for this row (label + refusal), computed by
   * the list via `describeLastMessageDelete`. Absent ⇒ the row offers no delete.
   */
  deleteControl?: MessageDeleteControl
  /** True while the delete control is hovered and THIS row is one of the doomed. */
  deletePreview?: boolean
  /** Raised on hover/focus of the delete control so the list can light the range. */
  onDeletePreviewChange?: (active: boolean) => void
  /** A delete is still landing — the control spins and refuses a second press. */
  deleting?: boolean

  onRestartTurn?: () => void
  /**
   * Describes the restart affordance for this row (label + refusal), computed by
   * the list via `describeLastUserMessageRestart`. Absent ⇒ the row offers no
   * restart.
   */
  restartControl?: MessageRestartControl
  onRetry?: () => void

  /** Resolve an `@<path>` inline file mention to file metadata. Host wires
   * this against its FilesContext-equivalent so user bubbles render the
   * referenced file chip instead of a "not found" placeholder. */
  onResolveFile?: (token: string) => UikitFileMeta | null
  /** Render an inline `#<id>` reference. Host wires this against its
   * StoriesContext-equivalent. */
  renderReference?: (target: ReferenceTarget) => ReactNode | undefined
  /** Route an in-app `overseer://…` resource link the assistant emitted (F.2). Host wires this to
   * its `navigateToResource`; omitted ⇒ such links open externally like any other. */
  onResourceLink?: (link: ResourceLink) => void
  /** This chat's display name — the sender of a message an agent sends from it. */
  chatTitle?: string
  /** Render the workspace-diff panel for a CLI-agent reply (`msg.cliRunId`).
   * Host binds it to the chat's project (e.g. `CliRunArtifactPanel`). */
  renderCliRunArtifact?: (runId: string) => ReactNode
  /**
   * Render the live state of the process run this message announced
   * (`msg.processRunId`). Host binds it to the chat's project (e.g.
   * `ProcessRunChip` opening the pipeline).
   *
   * The message REPORTS and never decides: the run's choices live in the
   * pipeline, where their context is, and a second door to them here is how two
   * surfaces drift apart.
   */
  renderProcessRun?: (processRunId: string) => ReactNode
  /**
   * Render the live state of the group run this message announced
   * (`msg.processGroupRunId`). A group notice about one project's run carries
   * that run too, and shows the run — where the ask is answered — instead.
   */
  renderProcessGroupRun?: (groupRunId: string) => ReactNode

  /**
   * A viewable URL for a file sent with a message, so a sent image shows as a
   * thumbnail that opens full size. Omit where files cannot be read back.
   */
  getAttachmentPreviewUrl?: (path: string) => Promise<string | null>
  /** Where this chat's videos read how they stand. */
  videoAttachments?: ChatVideoAttachments
  /** Where the files an agent's reply showed are saved: the chat's project. */
  fileSaving?: ChatFileSaving

  // ----- Inline tool-confirmation flow (forwarded to ToolCallCard) -----
  /** Pre-applied preview (if any) for `require_confirmation` write tools. */
  toolPreview?: unknown
  /** When true, the tool card shows a checkbox in an active confirmation batch. */
  toolSelectable?: boolean
  /** When true, the checkbox is checked. */
  toolSelected?: boolean
  onToggleToolSelect?: () => void
  /** Where "Always allow" may apply for this call, the default first. */
  toolAlwaysAllowScopes?: readonly AlwaysAllowScope[]
  /** What an always-allow of this call covers. */
  toolGrantCovers?: GrantCovers
  /** Marked "Always allow" in this place: the batch's Resume grants it there. */
  toolAlwaysAllowScope?: AlwaysAllowScope
  /** Mark "Always allow" in a place, or unmark — offered beside the toggle when the ask allows it. */
  onAlwaysAllowTool?: (scope: AlwaysAllowScope | undefined) => void
  /** The ask the row decides — its compact line and the card it opens to. */
  toolAsk?: PendingToolGrant

  thinkingLabel?: string
  setLastMessageRef?: (el: HTMLDivElement | null) => void
  /** How this row's ask was settled, when it waited on one — an answered question folds to a bubble. */
  decidedAsk?: { status: string; answer?: string } | undefined
}

function MessageRow({
  msg,
  globalIndex,
  isThinking,
  isLast,
  prevUserMessagesLen,
  enhancedTotalLength,
  renderToolResult,
  getToolHeaderPath,
  onDeleteLastMessage,
  deleteControl,
  deletePreview = false,
  onDeletePreviewChange,
  deleting = false,
  onRestartTurn,
  restartControl,
  onRetry,
  onResolveFile,
  renderReference,
  onResourceLink,
  chatTitle,
  renderCliRunArtifact,
  renderProcessRun,
  renderProcessGroupRun,
  getAttachmentPreviewUrl,
  videoAttachments,
  fileSaving,
  toolPreview,
  toolSelectable,
  toolSelected,
  onToggleToolSelect,
  toolAlwaysAllowScopes,
  toolGrantCovers,
  toolAlwaysAllowScope,
  onAlwaysAllowTool,
  toolAsk,
  thinkingLabel,
  setLastMessageRef,
  decidedAsk,
}: MessageRowProps) {
  const fileViewing = useChatFileViewing()
  const role = msg.role
  const deleteBinding: MessageDeleteBinding | undefined =
    onDeleteLastMessage && deleteControl
      ? {
          control: deleteControl,
          onDelete: onDeleteLastMessage,
          preview: deletePreview,
          onPreviewChange: onDeletePreviewChange,
          deleting,
        }
      : undefined
  const restartBinding: MessageRestartBinding | undefined =
    onRestartTurn && restartControl
      ? { control: restartControl, onRestart: onRestartTurn }
      : undefined
  const frame = {
    index: globalIndex,
    rowRef: isLast ? setLastMessageRef : undefined,
    deleteBinding,
  }

  // One card for a stop, drawn from its notice — never also the error box or the message's text.
  if (msg.stopNotice) {
    const restart = chatStopRestart({
      ...(restartBinding ? { restart: restartBinding.control } : {}),
      hasRetry: !!onRetry,
      isLast,
      isThinking,
    })
    return (
      <CardRowFrame {...frame}>
        <div className="flex items-start gap-2">
          <div
            className="shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-semibold bg-[color-mix(in_srgb,var(--accent-primary)_14%,transparent)] text-(--text-primary) border border-(--border-subtle)"
            aria-hidden
          >
            AI
          </div>
          <div className="min-w-0 flex-1">
            <ChatStopCard
              notice={msg.stopNotice}
              {...(restart
                ? {
                    restart,
                    onRestart: () => (restart.via === 'restart' ? onRestartTurn?.() : onRetry?.()),
                  }
                : {})}
              {...(msg.cliRunId ? { runId: msg.cliRunId } : {})}
            />
          </div>
        </div>
      </CardRowFrame>
    )
  }

  if (msg.error) {
    const showRetry = !!onRetry && isLast
    return (
      <CardRowFrame {...frame}>
        <div className="flex items-start gap-2">
          <div
            className="shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-semibold bg-[color-mix(in_srgb,var(--accent-primary)_14%,transparent)] text-(--text-primary) border border-(--border-subtle)"
            aria-hidden
          >
            AI
          </div>
          <div className="flex-1 max-w-[72%] min-w-[80px]">
            <div className="rounded-md border border-(--color-red-500) bg-(--color-red-50) dark:bg-(--color-red-900)/20 px-3 py-2 text-sm text-(--color-red-700) dark:text-(--color-red-300)">
              {String(msg.error)}
            </div>
            {restartBinding ? (
              <RestartTurnButton binding={restartBinding} className="mt-1.5" />
            ) : null}
          </div>
          {showRetry ? (
            <button
              type="button"
              onClick={() => onRetry?.()}
              disabled={isThinking}
              className="inline-flex items-center justify-center w-8 h-8 rounded hover:bg-(--surface-hover)"
              aria-label="Retry the last action"
              title={isThinking ? 'Please wait…' : 'Retry the last action'}
            >
              <IconRefresh className="w-5 h-5 mt-4" />
            </button>
          ) : null}
        </div>
      </CardRowFrame>
    )
  }

  // The agent's input, as a person's message is: it runs again in place.
  if (role === 'user' && msg.backgroundResults?.length) {
    const at = messageIso(msg)
    return (
      <CardRowFrame {...frame} restartBinding={restartBinding}>
        <BackgroundResultsRow
          results={msg.backgroundResults}
          content={msg.content}
          {...(at ? { timestamp: formatFriendlyTimestamp(at) } : {})}
        />
      </CardRowFrame>
    )
  }

  const openQuestionsCard = role === 'assistant' ? msg.openQuestionsCard : undefined
  if (openQuestionsCard) {
    const at = messageIso(msg)
    return (
      <CardRowFrame {...frame}>
        <OpenQuestionsCard
          card={openQuestionsCard}
          {...(at ? { at: formatFriendlyTimestamp(at) } : {})}
        />
      </CardRowFrame>
    )
  }

  const managerCard = role === 'assistant' ? msg.managerCard : undefined
  if (managerCard && managerCard.kind !== 'brief') {
    const at = messageIso(msg)
    return (
      <CardRowFrame {...frame}>
        <ManagerCardView
          card={managerCard}
          {...(msg.processRunId ? { processRunId: msg.processRunId } : {})}
          {...(at ? { at: formatFriendlyTimestamp(at) } : {})}
          links={{ renderReference, onResourceLink }}
        >
          {msg.processRunId && renderProcessRun ? renderProcessRun(msg.processRunId) : null}
        </ManagerCardView>
      </CardRowFrame>
    )
  }

  const isSystem = role === 'system'
  const isUser = role === 'user'
  const isAssistant = role === 'assistant'
  const recordings = recordingRefsOf(msg.recordings)
  const otherFiles = filesBesideRecordings(msg.files, recordings)
  const isTool = role === 'tool' || !!msg.toolCall
  const answeredQuestion = msg.toolCall
    ? answeredQuestionOf({
        toolName: msg.toolCall.name,
        args: msg.toolCall.arguments,
        result: msg.toolResult?.result,
        ...(msg.toolResult?.type !== undefined ? { resultType: msg.toolResult.type } : {}),
        ...(decidedAsk ? { decided: decidedAsk } : {}),
      })
    : undefined
  // A user-role turn ANOTHER AGENT handed back (the verifier returning its report
  // to the developer): it sits on the right like a user message, but is styled
  // distinctly so nobody reads it as something the human typed.
  const handoffFrom = isUser ? msg.handoffFrom : undefined
  const isHandoff = !!handoffFrom
  const handoffLabel = handoffFrom
    ? `${handoffFrom.charAt(0).toUpperCase()}${handoffFrom.slice(1)}`
    : ''

  const isNewUserBubble =
    isUser && globalIndex === enhancedTotalLength - 1 && globalIndex >= prevUserMessagesLen

  const iso = messageIso(msg)
  const ts = iso ? formatFriendlyTimestamp(iso) : ''
  const rawModel = msg.usage?.model ?? msg.model
  const rawModelStr = typeof rawModel === 'string' ? rawModel : rawModel?.model
  // CLI-agent messages persist their model as `cli-agent/<cli>/<modelId>`; show
  // the CLI brand dot + the model name (matching the model chip) rather than the
  // raw tag. API messages keep the accent dot, with the model by its name too.
  const cliTag = parseCliAgentModelTag(rawModelStr)
  // Legacy tags (pre-model-id) put the auth mode in the last segment; treat
  // those as "no model" so old messages show the CLI label, not "auth-cache".
  const cliModelId =
    cliTag?.modelId && cliTag.modelId !== 'auth-cache' && cliTag.modelId !== 'api-key'
      ? cliTag.modelId
      : undefined
  const modelLabel = cliTag
    ? cliModelId
      ? modelDisplayName(cliModelId)
      : cliLabel(cliTag.cli)
    : rawModelStr && modelDisplayName(rawModelStr)
  const modelDotColor = cliTag ? cliDotColor(cliTag.cli) : undefined
  const usageSource = messageUsageSourceLabel(msg.usage, msg.model)

  return (
    <div
      data-msg-idx={globalIndex}
      data-msg-role={role}
      data-msg-iso={iso || ''}
      data-delete-preview={deletePreview || undefined}
      ref={isLast ? setLastMessageRef : undefined}
      // Hovering "delete" shows exactly what goes. `outline` and a background
      // tint ONLY: anything that changes the box (margin, padding, border)
      // reflows the row under the cursor, which moved the delete button away
      // mid-click and made a destructive action feel unresponsive.
      className={[
        deletePreview
          ? 'rounded-md bg-(--color-red-500)/8 outline outline-1 outline-(--color-red-500)/50'
          : '',
        deleting ? 'motion-safe:animate-chat-turn-leave' : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div
        className={['flex items-start gap-2', isUser ? 'flex-row-reverse' : 'flex-row'].join(' ')}
      >
        {/* `isolate` + an opaque own background keeps this column — and the
            delete control in it — clear of the row's danger tint: a wash over
            the control made it read as disabled. */}
        <div className="isolate flex flex-col items-center group/msg">
          <div
            className={[
              'shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-semibold',
              isHandoff
                ? 'bg-(--accent-soft-bg) text-(--accent-soft-fg) border border-(--accent-soft-border)'
                : isUser
                  ? 'bg-(--accent-primary) text-(--text-on-accent)'
                  : isSystem || isTool
                    ? 'bg-(--surface-overlay) text-(--text-primary) border border-(--border-subtle)'
                    : 'bg-[color-mix(in_srgb,var(--accent-primary)_14%,transparent)] text-(--text-primary) border border-(--border-subtle)',
            ].join(' ')}
            aria-hidden
          >
            {isHandoff ? (
              handoffLabel.charAt(0)
            ) : isUser ? (
              'You'
            ) : isSystem || isTool ? (
              <IconToolbox className="w-3.5 h-3.5" />
            ) : (
              'AI'
            )}
          </div>

          {deleteBinding ? <MessageDeleteButton binding={deleteBinding} className="mt-1" /> : null}
        </div>

        <div
          className={[
            'min-w-0 flex flex-col',
            isUser ? 'max-w-[85%] items-end' : 'w-full items-start',
          ].join(' ')}
        >
          {isAssistant ? (
            <div className="w-full flex justify-between items-baseline gap-2 mb-1.5">
              <div className="inline-flex items-center gap-1 min-w-0">
                {msg.showModel && modelLabel ? (
                  <div className="text-[11px] text-(--text-secondary) inline-flex items-center gap-1 border border-(--border-subtle) bg-(--surface-overlay) rounded-full px-2 py-[2px] min-w-0">
                    <span
                      className={`inline-block w-1.5 h-1.5 rounded-full${modelDotColor ? '' : ' bg-(--accent-primary)'}`}
                      style={modelDotColor ? { backgroundColor: modelDotColor } : undefined}
                    />
                    <span className="truncate">{modelLabel}</span>
                  </div>
                ) : null}
                {msg.showModel && modelLabel && !usageSource ? (
                  <span className="text-[10px] leading-tight font-semibold tracking-wide rounded-full px-1.5 py-[2px] border border-(--border-subtle) bg-(--surface-overlay) text-(--text-secondary) shrink-0">
                    {cliTag ? 'CLI' : 'API'}
                  </span>
                ) : null}
                {msg.usage ? <UsageChip message={msg} /> : null}
                {msg.featureRequestId ? (
                  <span
                    className="text-[10px] leading-tight font-medium rounded-full px-1.5 py-[2px] border border-(--border-subtle) bg-(--surface-overlay) text-(--text-secondary) shrink-0"
                    title="Resumed after a cross-project feature request completed"
                  >
                    ↩ Resumed by request
                  </span>
                ) : null}
              </div>
              {ts || thinkingLabel ? (
                <div className="text-[10px] leading-4 text-(--text-secondary) opacity-80 select-none flex items-baseline gap-1 whitespace-nowrap">
                  {thinkingLabel ? <span>{`+${thinkingLabel}`}</span> : null}
                  {thinkingLabel && ts ? <span>·</span> : null}
                  {ts ? <span>{ts}</span> : null}
                </div>
              ) : null}
            </div>
          ) : isHandoff ? (
            <div className="mb-1 flex items-baseline gap-1 self-end text-[10px] leading-4 text-(--accent-soft-fg) select-none">
              <span className="font-semibold">↩ {handoffLabel} handed this back</span>
              {ts ? <span className="opacity-80">· {ts}</span> : null}
            </div>
          ) : !isTool && ts ? (
            <div className="text-[10px] leading-4 text-(--text-secondary) opacity-80 select-none mb-1">
              {ts}
            </div>
          ) : null}

          {/* For a CLI agent message the run transcript renders ABOVE the prose:
              the tool steps are the work, and the assistant's reply is the
              conclusion at the end of the agent-run view. */}
          {isAssistant && msg.cliRunId && renderCliRunArtifact ? (
            <div className="w-full">{renderCliRunArtifact(msg.cliRunId)}</div>
          ) : null}

          {msg.content && !isTool ? (
            <div
              className={[
                isUser ? 'overflow-x-auto max-w-full' : 'w-full overflow-x-auto max-w-full',
                'px-3 py-1.5 rounded-2xl whitespace-pre-wrap break-words shadow',
                isHandoff
                  ? 'bg-(--accent-soft-bg) text-(--accent-soft-fg) border border-(--accent-soft-border) rounded-br-md'
                  : isUser
                    ? 'bg-(--accent-primary) text-(--text-on-accent) rounded-br-md'
                    : isSystem
                      ? 'border bg-(--surface-overlay) text-(--text-primary) border-(--border-subtle)'
                      : 'bg-(--surface-raised) text-(--text-primary) border border-(--border-subtle) rounded-bl-md',
                msg.isFirstInGroup ? '' : isUser ? 'rounded-tr-md' : 'rounded-tl-md',
                isNewUserBubble ? 'animate-fade-in' : '',
                msg.cliRunId ? 'mt-2' : '',
              ].join(' ')}
            >
              {isUser && !isHandoff ? (
                <CollapsibleContent maxHeight={600}>
                  <RichText
                    text={msg.content}
                    onResolveFile={onResolveFile}
                    renderReference={renderReference}
                    typedReferences
                  />
                </CollapsibleContent>
              ) : (
                <CollapsibleContent maxHeight={600}>
                  <Markdown
                    text={msg.content}
                    onResourceLink={onResourceLink}
                    renderReference={renderReference}
                    typedReferences
                  />
                </CollapsibleContent>
              )}
            </div>
          ) : null}

          {/* Directly under the announcement it belongs to, so "the work
              started" and what the work is now DOING read as one thing. */}
          {isAssistant && msg.processRunId && msg.processRunParkedAt !== undefined ? (
            <div className="mt-1.5 flex w-full">
              <RunParkClosure runId={msg.processRunId} parkedAt={msg.processRunParkedAt} />
            </div>
          ) : null}
          {isAssistant && msg.processRunId && renderProcessRun ? (
            <div className="mt-1.5 w-full">{renderProcessRun(msg.processRunId)}</div>
          ) : isAssistant && msg.processGroupRunId && renderProcessGroupRun ? (
            <div className="mt-1.5 w-full">{renderProcessGroupRun(msg.processGroupRunId)}</div>
          ) : null}

          {isTool && msg.toolCall && answeredQuestion ? (
            <div className="w-full">
              <AnsweredQuestionBubble view={answeredQuestion} />
            </div>
          ) : isTool && msg.toolCall ? (
            <div className="w-full" id={backgroundJobAnchorOf(msg.toolResult?.result)}>
              <ToolCallCard
                toolCall={msg.toolCall}
                result={msg.toolResult?.result}
                resultType={msg.toolResult?.type ?? (msg.error ? 'errored' : undefined)}
                durationMs={msg.toolResult?.durationMs ?? msg.durationMs}
                {...(msg.startedAt !== undefined ? { startedAt: msg.startedAt } : {})}
                renderResult={renderToolResult}
                headerPath={getToolHeaderPath?.(msg.toolCall)}
                previewResult={toolPreview}
                selectable={toolSelectable}
                selected={toolSelected}
                onToggleSelect={onToggleToolSelect}
                {...(toolAlwaysAllowScopes ? { alwaysAllowScopes: toolAlwaysAllowScopes } : {})}
                {...(toolGrantCovers ? { grantCovers: toolGrantCovers } : {})}
                {...(toolAlwaysAllowScope ? { alwaysAllowScope: toolAlwaysAllowScope } : {})}
                onAlwaysAllow={onAlwaysAllowTool}
                {...(toolAsk ? { ask: toolAsk } : {})}
                {...(onResourceLink ? { onResourceLink } : {})}
                {...(chatTitle ? { sourceChatTitle: chatTitle } : {})}
              />
              {msg.subagentMessages?.length ? (
                <SubagentSteps
                  messages={msg.subagentMessages}
                  renderResult={renderToolResult}
                  getToolHeaderPath={getToolHeaderPath}
                  renderReference={renderReference}
                  onResourceLink={onResourceLink}
                  {...(chatTitle ? { chatTitle } : {})}
                />
              ) : null}
            </div>
          ) : null}

          {isUser && recordings.length ? (
            <SentRecordings
              recordings={recordings}
              {...(videoAttachments ? { videoAttachments } : {})}
            />
          ) : null}

          {(isUser || isAssistant) && otherFiles.length ? (
            <MessageFiles
              paths={otherFiles}
              align={isUser ? 'end' : 'start'}
              keyPrefix={String(globalIndex)}
              {...(getAttachmentPreviewUrl ? { getPreviewUrl: getAttachmentPreviewUrl } : {})}
              {...(videoAttachments ? { videoAttachments } : {})}
              {...(isAssistant && fileSaving ? { saving: fileSaving } : {})}
            />
          ) : null}

          {(isUser || isAssistant) && msg.appNotes?.length ? (
            <SentAppNotes
              notes={msg.appNotes}
              align={isUser ? 'end' : 'start'}
              {...(getAttachmentPreviewUrl ? { getPictureUrl: getAttachmentPreviewUrl } : {})}
              {...(fileViewing?.onOpenNote
                ? {
                    onOpenNote: (noteId: string) => fileViewing.onOpenNote?.(msg, noteId),
                  }
                : {})}
              {...(fileViewing?.openNoteId ? { openNoteId: fileViewing.openNoteId } : {})}
            />
          ) : null}

          {restartBinding ? (
            <RestartTurnButton binding={restartBinding} className="mt-1.5" />
          ) : null}
        </div>
      </div>
    </div>
  )
}

export default memo(MessageRow)
