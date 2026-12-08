import type { ChatContextBoundary, ReferenceTarget } from 'thefactory-tools/types'
import { isCompletionErrorNotice } from 'thefactory-tools/utils'
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type UIEventHandler,
} from 'react'
import { displayToolMessagesOf } from '../../../headless/utils/toolCatalogueUtils'
import SystemPromptBubble from './SystemPromptBubble'
import ThinkingRow from './ThinkingRow'
import MessageRow from './MessageRow'
import CliRunMessages from './CliRunMessages'
import ToolApprovalFooter from './ToolApprovalFooter'
import AgentExchangeBlock from './AgentExchangeBlock'
import ToolStepsFold from './ToolStepsFold'
import { CardRowFrame } from './MessageRowControls'
import { useAppSettings } from '../../../headless/contexts/AppSettingsContext'
import {
  agentExchangeLayout,
  agentExchangeStartOf,
  agentExchangeRowEnd,
} from '../../../headless/utils/agentExchanges'
import {
  foldedRowWindowStart,
  toolStepFoldKey,
  toolStepLayout,
  toolStepRowEnd,
  toolStepStartOf,
} from '../../../headless/utils/toolStepGroups'
import type { UikitFileMeta } from '../files/FileDisplay'
import type { ResourceLink } from 'thefactory-tools/types'
import type { ToolCall, ToolResultType } from './ToolCall'
import type { ChatMessageLike, PendingToolGrant } from '../../../headless/utils/chatTypes'
import type { ChatVideoAttachments } from '../../../headless/utils/videoAttachmentTypes'
import type { ChatFileSaving } from '../../../headless/utils/chatFileSaveTypes'
import { describeLastMessageDelete } from '../../../headless/utils/chatMessageDelete'
import { chatShownMessages } from '../../../headless/utils/chatShownMessages'
import {
  contextBoundaryIndex,
  rowHoldsMessage,
  shownContextCutoff,
} from '../../../headless/utils/chatContextFill'
import { CHAT_CONTEXT_BOUNDARY_COPY } from '../../../headless/utils/chatContextFillConstants'
import { firstUnreadMessageIndex } from '../../../headless/utils/chatUnread'
import { useToolApprovalPreviews } from '../../../headless/hooks/useToolApprovalPreviews'
import type { ToolPreviewResult } from '../../../headless/api/sdkTypes'
import { AGENT_RUN_TRANSCRIPT_EMPTY } from '../../../headless/utils/agentRunTranscriptConstants'
import type { CliDecidedAsk, CliPendingAsk } from '../../../headless/utils/cliRunActivityTypes'
import { cliRowAsks, withAsksAwaitingOutcome } from '../../../headless/utils/pendingToolGrants'
import { askDecisionSentHere } from '../../../headless/hooks/chatAsksCache'
import { useInlineApprovals } from '../../../headless/hooks/useInlineApprovals'
import {
  CHAT_OPEN_ANCHOR_CONTEXT_MESSAGES,
  CHAT_OPEN_ANCHOR_HEADROOM,
  CHAT_OPEN_SETTLE_MAX_MS,
} from '../../../headless/utils/chatUnreadConstants'
import { isInDeleteRange, lastMessageDeleteFromIndex } from '../../../headless/utils/chatTurnDelete'
import { describeLastUserMessageRestart } from '../../../headless/utils/chatMessageRestart'
import type { CliRunBlockedOn } from '../../../headless/utils/cliRunActivityTypes'
import {
  cliLabel,
  messageModelTag,
  parseCliAgentModelTag,
  storedChatAskIds,
  storedChatAskRows,
} from '../../../headless/utils/cliRunner'

function isToolMessage(msg: ChatMessageLike): boolean {
  return msg.role === 'tool' || !!msg.toolCall
}

function isEmptyAssistantMessage(msg: ChatMessageLike): boolean {
  if (msg.role !== 'assistant') return false
  if (!msg.content) return true
  return msg.content.trim().length === 0
}

function messageIso(m: ChatMessageLike | undefined): string | undefined {
  if (!m) return undefined
  return m.completedAt ?? m.startedAt
}

function lastMessageIso(messages: ChatMessageLike[]): string | undefined {
  if (messages.length === 0) return undefined
  return messageIso(messages[messages.length - 1])
}

function formatDurationMs(ms: number): string {
  if (!Number.isFinite(ms) || ms <= 0) return ''
  if (ms < 1000) return `${Math.round(ms)}ms`
  const seconds = ms / 1000
  if (seconds < 60) return `${seconds.toFixed(1)}s`
  const minutes = Math.floor(seconds / 60)
  const remSec = Math.round(seconds % 60)
  return `${minutes}m ${remSec}s`
}

export type MessageListProps = {
  /** Stable identifier — when it changes, the list resets scroll/visibility. */
  chatId?: string
  messages: ChatMessageLike[]
  isThinking?: boolean
  /** Stub for a streaming-pending assistant turn rendered as the last bubble. */
  pending?: { role: 'user' | 'assistant'; content: string } | null
  /** Active CLI run id while it streams: renders the live run as a trailing
   * assistant message (model chip + transcript + final reply) in place of the
   * raw-text pending bubble. */
  pendingCliRunId?: string
  /** Model tag for the live CLI run — drives the live message's model chip. */
  pendingCliModel?: string
  /** ISO start time of the live CLI run — the live message's timestamp. */
  pendingCliStartedAt?: string
  /**
   * What the chat's ACTIVE CLI run is waiting on the human for. Applied only to
   * the run named by {@link pendingCliRunId} — a persisted row from an earlier
   * turn must never claim to be blocked on today's approval.
   */
  cliBlockedOn?: readonly CliRunBlockedOn[]
  /** The chat's undecided asks — an API turn's and a CLI run's alike; the ordinary tool asks are decided on the rows that show them. */
  cliAsks?: readonly PendingToolGrant[]
  /** The chat's decided asks — what a row that once waited on one shows now. */
  decidedAsks?: readonly CliDecidedAsk[]
  /** Reported by each CLI turn: the asks its rows show — see `CliRunMessages.onClaimAsks`. */
  onClaimAsks?: (runId: string, askIds: string[], settled?: boolean) => void
  /** When the last user message exceeds this offset from the top, the list
   * shows a "Context cut-off" divider — matches desktop's
   * `numberMessagesToSend` setting. */
  numberMessagesToSend?: number
  /** Where the chat's compacted history ends: a line says what is above it is no longer sent. */
  contextBoundary?: ChatContextBoundary

  /** Most-recent ISO timestamp seen by the user. Used to position scroll on
   * first open of a chat with unread messages and to highlight the first
   * unread bubble. */
  lastReadIso?: string
  onAtBottomChange?: (atBottom: boolean) => void
  onReadLatest?: (iso?: string) => void
  /** Bump this number to force the list to scroll to the bottom (used right
   * after the user sends a message). */
  scrollToBottomSignal?: number

  onDeleteLastMessage?: () => void
  onRetry?: () => void
  /** True when the chat's history is closed and kept: delete controls render LOCKED. */
  historyLocked?: boolean
  /** Re-run the chat's trailing user message. Absent ⇒ no row offers a restart. */
  onRestartTurn?: () => void

  renderToolResult?: (args: {
    toolCall: ToolCall
    result?: unknown
    resultType?: ToolResultType
    sideBySide?: boolean
  }) => ReactNode
  getToolHeaderPath?: (toolCall: ToolCall) => string | undefined
  /** Resolve an `@<path>` inline file mention to file metadata. Forwarded
   * to each MessageRow's RichText so user bubbles render file chips. */
  onResolveFile?: (token: string) => UikitFileMeta | null
  /** Render an inline `#<id>` reference (story / feature). Forwarded to
   * MessageRow's RichText. */
  renderReference?: (target: ReferenceTarget) => ReactNode | undefined
  /** Route an in-app `overseer://…` resource link. Forwarded to MessageRow's Markdown (F.2). */
  onResourceLink?: (link: ResourceLink) => void
  /** This chat's display name — the sender of a message an agent sends from it. Forwarded to MessageRow. */
  chatTitle?: string
  /** Renders what a CLI-agent reply changed — `ChatBody` passes the turn's changes marker. Forwarded to MessageRow. */
  renderCliRunArtifact?: (runId: string) => ReactNode
  /** Forwarded to each row: the live process run an announcement message launched. */
  renderProcessRun?: (processRunId: string) => ReactNode
  /** Forwarded to each row: the live group run an announcement launched. */
  renderProcessGroupRun?: (groupRunId: string) => ReactNode

  /**
   * A viewable URL for a file sent with a message, so a sent image shows as a
   * thumbnail that opens full size. Omit where files cannot be read back.
   */
  getAttachmentPreviewUrl?: (path: string) => Promise<string | null>
  videoAttachments?: ChatVideoAttachments
  /** Where the files an agent's reply showed are saved: the chat's project. */
  fileSaving?: ChatFileSaving
  /** Host-supplied tool-preview fetcher — called for each call waiting on
   * an ask decided on its row, so the user sees the proposed diff/patch inside
   * the hover card before approving. Result is cached internally per
   * `toolCallId`. Omit to disable preview fetching. */
  previewTool?: (toolCallId: string, toolName: string, args: unknown) => Promise<ToolPreviewResult>
  /** True while a send this session made is in flight. */
  isSending?: boolean
  /** A delete is still landing on the server — blocks a second one. */
  isDeleting?: boolean
  /**
   * Whether a turn is running according to the SERVER, not just this session.
   * Without it a second client renders the restart control enabled over someone
   * else's in-flight turn, and pressing it aborts that turn to start a competing
   * one.
   */
  isBusy?: boolean

  /** Caller-rendered empty-state. When omitted the list shows the default
   * "Start chatting" hint matching desktop — or, for {@link transcript}, says
   * there is no transcript yet. */
  emptyStateContent?: ReactNode
  /**
   * The chat is an agent run's transcript, not a conversation a person starts:
   * with no messages and no turn running it says "No transcript yet" instead of
   * inviting a chat.
   */
  transcript?: boolean

  /** Caller-rendered opening of the conversation — above every message, never
   * scrolled away by paging, and standing in for the empty state (e.g. the card
   * of the request a request chat was opened for). */
  leadingContent?: ReactNode

  /** Caller-rendered close of the conversation — below every message, scrolled with it (asks already decided or set aside with "Not now"). */
  tailContent?: ReactNode
}

const DEFAULT_VISIBLE = 50
const BATCH_SIZE = 50
const NEAR_BOTTOM_PX = 80

export default function MessageList({
  chatId,
  messages: madeMessages,
  isThinking = false,
  pending = null,
  pendingCliRunId,
  pendingCliModel,
  cliBlockedOn,
  cliAsks,
  decidedAsks,
  onClaimAsks,
  numberMessagesToSend,
  contextBoundary,
  lastReadIso,
  onAtBottomChange,
  onReadLatest,
  scrollToBottomSignal,
  onDeleteLastMessage,
  historyLocked,
  onRetry,
  onRestartTurn,
  renderToolResult,
  getToolHeaderPath,
  onResolveFile,
  renderReference,
  onResourceLink,
  chatTitle,
  renderCliRunArtifact,
  renderProcessRun,
  renderProcessGroupRun,
  previewTool,
  getAttachmentPreviewUrl,
  videoAttachments,
  fileSaving,
  isSending = false,
  isDeleting = false,
  isBusy,
  emptyStateContent,
  transcript = false,
  leadingContent,
  tailContent,
}: MessageListProps) {
  const messages = useMemo(() => displayToolMessagesOf(madeMessages), [madeMessages])
  const messageListRef = useRef<HTMLDivElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const lastMessageRef = useRef<HTMLDivElement | null>(null)
  const setLastMessageRef = useCallback((el: HTMLDivElement | null) => {
    lastMessageRef.current = el
  }, [])

  // An API turn's stored rows show their asks exactly as a CLI turn's do. An
  // ask leaves the pending list the moment it is decided here, before its
  // decision arrives — held as under way meanwhile (see withAsksAwaitingOutcome).
  const rowAsks = useMemo(() => cliRowAsks(cliAsks), [cliAsks])
  const decidedIds = useMemo(() => new Set((decidedAsks ?? []).map((a) => a.id)), [decidedAsks])
  const decidedById = useMemo(
    () => new Map((decidedAsks ?? []).map((a) => [a.id, a])),
    [decidedAsks],
  )
  const shownAsksRef = useRef<CliPendingAsk[]>([])
  const pendingRowAsks = useMemo(
    () => withAsksAwaitingOutcome(rowAsks, shownAsksRef.current, decidedIds, askDecisionSentHere),
    [rowAsks, decidedIds],
  )
  shownAsksRef.current = pendingRowAsks
  // Only what is drawn: a message drawn as nothing must not be the last one,
  // or the row the person sees last offers no delete, retry or restart.
  const askedMessages = useMemo(
    () => chatShownMessages(storedChatAskRows(messages, pendingRowAsks, decidedAsks ?? [])),
    [messages, pendingRowAsks, decidedAsks],
  )
  // A CLI turn's call whose ask the chat stores a row for is shown by that row alone.
  const storedAskIds = useMemo(() => storedChatAskIds(messages), [messages])

  const enhancedMessages = useMemo(() => {
    type Enhanced = ChatMessageLike & { showModel?: boolean; isFirstInGroup?: boolean }
    const out: Enhanced[] = []
    let lastAssistantModel: unknown
    let lastRole: string | undefined
    for (const m of askedMessages) {
      const role = m.role
      let showModel = false
      const rawModel = m.usage?.model ?? m.model
      if (role === 'assistant' && rawModel) {
        showModel = !lastAssistantModel || lastAssistantModel !== rawModel
        lastAssistantModel = rawModel
      }
      const isFirstInGroup = !lastRole || lastRole !== role || role === 'system' || role === 'tool'
      lastRole = role
      out.push({ ...m, showModel, isFirstInGroup })
    }
    return out
  }, [askedMessages])

  // A leading synthetic `system` message is the interpolated system-prompt
  // preview (real chat history never starts with a system role). It's always
  // sliced off the displayed list; the collapsible SystemPromptBubble only
  // renders while the chat has no other messages (see the render below).
  const systemPromptMessage =
    enhancedMessages.length > 0 && enhancedMessages[0].role === 'system'
      ? enhancedMessages[0]
      : undefined

  const messagesToDisplay = systemPromptMessage ? enhancedMessages.slice(1) : enhancedMessages

  const [visibleCount, setVisibleCount] = useState<number>(DEFAULT_VISIBLE)
  useEffect(() => {
    setVisibleCount(DEFAULT_VISIBLE)
  }, [chatId])

  const totalMessages = messagesToDisplay.length
  // Hovering the delete control lights every row it would remove — the range is
  // derived from the SAME rule the store applies, so the preview cannot drift
  // from the effect.
  const [deletePreview, setDeletePreview] = useState(false)
  const deleteFromIndex = useMemo(
    () => lastMessageDeleteFromIndex(messagesToDisplay),
    [messagesToDisplay],
  )

  // User-bubble pop animation tracker. Tracked in display-space (the pinned
  // leading system bubble is excluded) so it stays aligned with `globalIndex`.
  const prevUserMessagesLenRef = useRef<number>(messagesToDisplay.length)
  useEffect(() => {
    prevUserMessagesLenRef.current = messagesToDisplay.length
  }, [messages])

  // Where the open is anchored while the chat SETTLES. A CLI reply renders its
  // run's transcript, which loads seconds after the chat itself, so every
  // reply above the anchor grows after the first scroll; the anchor is
  // re-applied on each growth until the user scrolls or the cap runs out.
  const openAnchorRef = useRef<{ target: 'bottom' | number } | null>(null)
  const settleTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  // At-bottom tracking.
  const isAtBottomRef = useRef(true)
  const computeIsNearBottom = useCallback((): boolean => {
    const c = messageListRef.current
    if (!c) return true
    return c.scrollTop + c.clientHeight >= c.scrollHeight - NEAR_BOTTOM_PX
  }, [])

  // Track the last iso we already reported as read so we don't fire
  // `onReadLatest` repeatedly with the same value — that callback writes to
  // localStorage and broadcasts a CustomEvent that triggers re-renders in
  // every consumer of `useBadgeCounts`, which re-renders MessageList,
  // which re-runs this check, which fires onReadLatest again → infinite
  // loop ("Maximum update depth exceeded"). The previous transition-only
  // implementation accidentally avoided this; the fix is to advance the
  // marker on every new message while still being idempotent.
  const lastFiredReadIsoRef = useRef<string | undefined>(undefined)

  const updateAtBottomState = useCallback(() => {
    // Opening on an unread reply: the page is still filling in beneath the
    // user, so "at the bottom" says nothing about what they have read.
    const anchor = openAnchorRef.current
    if (anchor && anchor.target !== 'bottom') return
    const nearBottom = computeIsNearBottom()
    if (nearBottom !== isAtBottomRef.current) {
      isAtBottomRef.current = nearBottom
      onAtBottomChange?.(nearBottom)
    }
    if (!nearBottom) return
    // Advance the last-read marker when at bottom AND the latest message
    // is actually newer than what we last reported. Streaming chats keep
    // the user pinned to the bottom (no transition fires), so this
    // catches every new message — but only once per iso.
    const latest = lastMessageIso(messages)
    if (!latest) return
    if (lastFiredReadIsoRef.current === latest) return
    lastFiredReadIsoRef.current = latest
    onReadLatest?.(latest)
  }, [computeIsNearBottom, messages, onAtBottomChange, onReadLatest])

  const scrollToBottom = useCallback((behavior: ScrollBehavior = 'auto') => {
    const c = messageListRef.current
    if (!c) return
    c.scrollTo({ top: Math.max(0, c.scrollHeight - c.clientHeight), behavior })
  }, [])

  const handleScroll: UIEventHandler<HTMLDivElement> = () => {
    updateAtBottomState()
  }

  // Cold-start signal for CLI runs: only the chat's FIRST cli run (turn 1) pays
  // the container + CLI boot; resident turns 2..N are warm. Keyed by cliRunId so
  // it survives list windowing. Drives the "Preparing …/first message slowest"
  // copy gate in CliRunMessages (warm turns show a plain "Working…" spinner).
  const firstCliRunId = useMemo(
    () => messagesToDisplay.find((m) => m.cliRunId)?.cliRunId,
    [messagesToDisplay],
  )

  // A turn this session started is still streaming. `pendingCliRunId` is NOT a
  // signal here: it stays set after a CLI run terminates so the run view keeps
  // its mounted instance, which would leave the delete control refusing forever.
  // A run started before a reload is caught inside `CliRunMessages` instead,
  // off the run record's own status.
  const turnInFlight = (isBusy ?? false) || isThinking || pending !== null || isSending
  const deleting = isDeleting

  // The agents' own exchange, drawn as the person chose: one quiet line or
  // card each, every message, or not at all. A last exchange still working —
  // or with asks waiting — is drawn in full, so nothing it asks is hidden.
  const agentMessages = useAppSettings().settings.notifications.agentMessages
  const exchangeOpenTail = turnInFlight || (cliAsks?.length ?? 0) > 0
  const exchanges = useMemo(
    () => agentExchangeLayout(messagesToDisplay, agentMessages, { openTail: exchangeOpenTail }),
    [messagesToDisplay, agentMessages, exchangeOpenTail],
  )
  const toolSteps = useMemo(() => {
    let skip: Set<number> | undefined
    if (exchanges.hidden.size > 0 || exchanges.starts.size > 0) {
      skip = new Set(exchanges.hidden)
      for (const index of exchanges.starts.keys()) skip.add(index)
    }
    return toolStepLayout(messagesToDisplay, { ...(skip ? { skip } : {}), openTail: turnInFlight })
  }, [messagesToDisplay, exchanges, turnInFlight])
  const rowHidden = useMemo(() => {
    if (toolSteps.hidden.size === 0) return exchanges.hidden
    const hidden = new Set<number>(exchanges.hidden)
    for (const index of toolSteps.hidden) hidden.add(index)
    return hidden
  }, [exchanges, toolSteps])
  const startIndex = foldedRowWindowStart(rowHidden, totalMessages, visibleCount)
  const visibleMessages = useMemo(
    () => messagesToDisplay.slice(startIndex),
    [messagesToDisplay, startIndex],
  )
  const hiddenCountAbove = startIndex

  // ---- Opening a chat where reading resumes ------------------------------
  // The last-read mark as it stood when the chat opened. It moves as soon as
  // the list reports being at the bottom, which a chat whose replies are still
  // loading always is — judged against the live mark, nothing was ever unread.
  // Taken once the messages are here, so a mark that loads with them counts.
  const openedRef = useRef<{ chatId?: string; lastReadIso?: string }>({})
  if (openedRef.current.chatId !== chatId || messagesToDisplay.length === 0)
    openedRef.current = { chatId, lastReadIso }
  const openLastReadIso = openedRef.current.lastReadIso

  // The FIRST reply the user has not read — where reading resumes — or `null`
  // to open at the bottom.
  const firstUnreadIndex = useMemo(
    () =>
      toolStepStartOf(
        toolSteps,
        agentExchangeStartOf(
          exchanges,
          firstUnreadMessageIndex(messagesToDisplay, openLastReadIso),
        ),
      ),
    [toolSteps, exchanges, messagesToDisplay, openLastReadIso],
  )

  const applyOpenAnchor = useCallback(() => {
    const anchor = openAnchorRef.current
    const c = messageListRef.current
    if (!anchor || !c) return
    if (anchor.target === 'bottom') {
      scrollToBottom('auto')
      return
    }
    const el = c.querySelector(`[data-msg-anchor='${anchor.target}']`) as HTMLElement | null
    if (!el) return
    const headroom = Math.floor(c.clientHeight * CHAT_OPEN_ANCHOR_HEADROOM)
    const top = c.scrollTop + el.getBoundingClientRect().top - c.getBoundingClientRect().top
    c.scrollTo({ top: Math.max(0, top - headroom), behavior: 'auto' })
  }, [scrollToBottom])

  const endOpenSettle = useCallback(() => {
    if (!openAnchorRef.current) return
    openAnchorRef.current = null
    if (settleTimerRef.current) clearTimeout(settleTimerRef.current)
    settleTimerRef.current = undefined
    updateAtBottomState()
  }, [updateAtBottomState])
  useEffect(() => () => clearTimeout(settleTimerRef.current), [])

  const positionedChatIdRef = useRef<string | undefined>(undefined)
  useLayoutEffect(() => {
    const container = messageListRef.current
    if (!container) return
    if (chatId && positionedChatIdRef.current === chatId) return
    // Wait for the chat's messages. Positioning an empty list spent the one
    // chance this chat gets, and when the messages arrived the list stayed at
    // the top — every chat opened at its first message.
    if (!messagesToDisplay.length) return
    positionedChatIdRef.current = chatId

    const target = firstUnreadIndex ?? 'bottom'
    // An unread reply above the loaded window: widen the window to reach it.
    if (target !== 'bottom' && target < startIndex) {
      setVisibleCount(messagesToDisplay.length - target + CHAT_OPEN_ANCHOR_CONTEXT_MESSAGES)
    }
    openAnchorRef.current = { target }
    applyOpenAnchor()
    if (settleTimerRef.current) clearTimeout(settleTimerRef.current)
    settleTimerRef.current = setTimeout(endOpenSettle, CHAT_OPEN_SETTLE_MAX_MS)
    if (target === 'bottom') updateAtBottomState()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chatId, messagesToDisplay.length > 0])

  // Auto-scroll only when near bottom (matches desktop's behavior).
  const prevLenForScrollRef = useRef<number>(messages.length)
  useEffect(() => {
    const prev = prevLenForScrollRef.current
    const increased = messages.length > prev
    prevLenForScrollRef.current = messages.length
    if (!increased) return

    if (!computeIsNearBottom()) {
      updateAtBottomState()
      return
    }
    if (isThinking) {
      requestAnimationFrame(() => {
        scrollToBottom('auto')
        updateAtBottomState()
      })
      return
    }
    const lastNow = messages[messages.length - 1]
    if (lastNow && lastNow.role === 'user') {
      requestAnimationFrame(() => {
        scrollToBottom('smooth')
        updateAtBottomState()
      })
      return
    }
    requestAnimationFrame(() => {
      const c = messageListRef.current
      if (!c) return
      if (!computeIsNearBottom()) {
        updateAtBottomState()
        return
      }
      const revealPadding = 24
      const lastEl = lastMessageRef.current
      let targetTop = c.scrollHeight - c.clientHeight - revealPadding
      if (lastEl) targetTop = lastEl.offsetTop - (c.clientHeight - revealPadding)
      if (targetTop < 0) targetTop = 0
      c.scrollTo({ top: targetTop, behavior: 'smooth' })
      updateAtBottomState()
    })
  }, [messages, isThinking, scrollToBottom, computeIsNearBottom, updateAtBottomState])

  // Explicit scroll-to-bottom signal (used after the user hits send).
  const prevSignalRef = useRef<number | undefined>(undefined)
  useEffect(() => {
    if (typeof scrollToBottomSignal === 'undefined') return
    if (prevSignalRef.current === undefined) {
      prevSignalRef.current = scrollToBottomSignal
      return
    }
    if (scrollToBottomSignal !== prevSignalRef.current) {
      prevSignalRef.current = scrollToBottomSignal
      if (!computeIsNearBottom()) {
        updateAtBottomState()
        return
      }
      requestAnimationFrame(() => {
        scrollToBottom('smooth')
        updateAtBottomState()
      })
    }
  }, [scrollToBottomSignal, scrollToBottom, computeIsNearBottom, updateAtBottomState])

  // Content-resize → re-anchor to bottom when near-bottom.
  useEffect(() => {
    const container = messageListRef.current
    const content = contentRef.current
    if (!container || !content) return
    const ro = new ResizeObserver(() => {
      if (openAnchorRef.current) {
        applyOpenAnchor()
        return
      }
      if (!computeIsNearBottom()) return
      scrollToBottom('auto')
      updateAtBottomState()
    })
    ro.observe(content)
    return () => ro.disconnect()
  }, [computeIsNearBottom, scrollToBottom, updateAtBottomState, applyOpenAnchor])

  // Limit system bubble to ~half the viewport so it never floods the canvas.
  const [systemMaxHeight, setSystemMaxHeight] = useState<number | undefined>(undefined)
  useEffect(() => {
    const container = messageListRef.current
    if (!container) return
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const h = entry.contentRect.height
        setSystemMaxHeight(Math.max(0, Math.floor(h * 0.5)))
      }
    })
    ro.observe(container)
    return () => ro.disconnect()
  }, [])

  // Cutoff index for the context divider.
  const cutoffIndex = useMemo(() => {
    if (!numberMessagesToSend || numberMessagesToSend < 1) return null
    if (totalMessages <= numberMessagesToSend) return null
    let totalCount = 0
    let logicalCount = 0
    let isInGroup = false
    for (let i = totalMessages - 1; i > 0; i--) {
      const m = messagesToDisplay[i]
      if (!(isToolMessage(m) || isEmptyAssistantMessage(m))) {
        if (logicalCount >= numberMessagesToSend) break
        isInGroup = false
        logicalCount++
      } else {
        if (!isInGroup) {
          if (logicalCount >= numberMessagesToSend) break
          logicalCount++
        }
        isInGroup = true
      }
      totalCount++
    }
    return totalMessages - totalCount
  }, [messagesToDisplay, numberMessagesToSend, totalMessages])
  const boundaryIndex = useMemo(
    () => contextBoundaryIndex(messages, contextBoundary),
    [messages, contextBoundary],
  )
  const shownCutoffIndex = shownContextCutoff(cutoffIndex, boundaryIndex)

  // Asks decided on their rows — the same toggles, "Always allow" and Resume a
  // CLI turn's rows carry; the panel leaves the asks shown here out.
  const approvals = useInlineApprovals(
    `chat:${chatId ?? ''}`,
    messagesToDisplay,
    cliAsks,
    onClaimAsks,
  )

  // Pre-applied preview cache for calls waiting on an ask decided on their row.
  const toolPreviewById = useToolApprovalPreviews(chatId, messagesToDisplay, previewTool)

  return (
    <div
      ref={messageListRef}
      className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden p-4"
      onScroll={handleScroll}
      onWheel={endOpenSettle}
      onTouchStart={endOpenSettle}
      onPointerDown={endOpenSettle}
      onKeyDown={endOpenSettle}
    >
      {/* The system-prompt preview is for an IDLE, empty chat. During a run it
          was pure noise: a CLI run streams through CliRunMessages, not the chat
          message list, so `messagesToDisplay` stays empty for the WHOLE run and
          the bubble sat on top of the run's own booting spinner and never left.
          Suppress it whenever a turn is in flight (`turnInFlight` includes the
          server-truth `isBusy`, so it covers a run this session did not start) —
          the run panel / spinner below owns the "what's happening" view. */}
      {systemPromptMessage && messagesToDisplay.length === 0 && !turnInFlight ? (
        <SystemPromptBubble
          content={systemPromptMessage.content}
          timestamp={systemPromptMessage.startedAt}
          maxHeight={systemMaxHeight}
        />
      ) : null}

      {leadingContent ? <div className="mb-3 flex justify-center">{leadingContent}</div> : null}

      {messagesToDisplay.length === 0 && !isThinking && !leadingContent
        ? (emptyStateContent ??
          (transcript ? (
            turnInFlight || pendingCliRunId ? null : (
              <TranscriptEmpty />
            )
          ) : (
            <ChatStartHint />
          )))
        : null}

      <div ref={contentRef} className="w-full space-y-3">
        {hiddenCountAbove > 0 && (
          // Single tappable chip — both the label and the load action live
          // on the same element so the row reads as one affordance instead
          // of "label + separate button". Mirrored on mobile.
          <div className="relative my-2 flex items-center justify-center">
            <button
              type="button"
              onClick={() => setVisibleCount((c) => Math.min(totalMessages, c + BATCH_SIZE))}
              className="text-xs text-(--text-secondary) hover:text-(--text-primary) bg-(--surface-overlay) hover:bg-(--surface-raised) border border-(--border-subtle) rounded-full px-3 py-1 shadow transition-colors"
            >
              {hiddenCountAbove} older message{hiddenCountAbove === 1 ? '' : 's'} hidden — click to
              load
            </button>
          </div>
        )}

        {visibleMessages.map((msg, index) => {
          const globalIndex = startIndex + index
          if (exchanges.hidden.has(globalIndex) || toolSteps.hidden.has(globalIndex)) return null
          const exchange = exchanges.starts.get(globalIndex)
          const steps = toolSteps.starts.get(globalIndex)
          const rowEnd = exchange
            ? agentExchangeRowEnd(exchanges, globalIndex)
            : toolStepRowEnd(toolSteps, globalIndex)
          const lineOf = (line: number | null | undefined) =>
            rowHoldsMessage({
              line,
              rowStart: steps?.start ?? globalIndex,
              ...(steps ? { rowEnd: steps.end } : {}),
              windowStart: startIndex,
            })
          const lines = (
            <>
              {lineOf(boundaryIndex) ? <ContextBoundary /> : null}
              {lineOf(shownCutoffIndex) ? (
                <ContextCutoff numberMessagesToSend={numberMessagesToSend} />
              ) : null}
            </>
          )
          const lastOfRow = messagesToDisplay[rowEnd - 1] ?? msg
          const isLast = rowEnd === messagesToDisplay.length
          const deleteControl = describeLastMessageDelete({
            hasDeleteAction: !!onDeleteLastMessage,
            isLast,
            // NOT `|| deleting`: a live agent HIDES the control, but our own
            // delete landing must keep it on screen to show the spinner. The
            // second press is refused by the control's own `deleting` flag.
            turnInFlight,
            runId: lastOfRow.cliRunId,
            historyLocked,
          })
          if (exchange) {
            return (
              <div key={`exchange-${globalIndex}`} data-msg-anchor={globalIndex}>
                <CardRowFrame
                  index={globalIndex}
                  rowRef={isLast ? setLastMessageRef : undefined}
                  deleteBinding={
                    onDeleteLastMessage && deleteControl
                      ? {
                          control: deleteControl,
                          onDelete: onDeleteLastMessage,
                          preview: isInDeleteRange(rowEnd - 1, deleteFromIndex, deletePreview),
                          onPreviewChange: setDeletePreview,
                          deleting,
                        }
                      : undefined
                  }
                >
                  <AgentExchangeBlock
                    exchange={exchange}
                    links={{ renderReference, onResourceLink }}
                    renderProcessRun={renderProcessRun}
                  />
                </CardRowFrame>
              </div>
            )
          }
          if (steps) {
            const folded = messagesToDisplay.slice(steps.start, steps.end)
            return (
              <div key={toolStepFoldKey(chatId, globalIndex)} data-msg-anchor={globalIndex}>
                {lines}
                <CardRowFrame
                  index={globalIndex}
                  rowRef={isLast ? setLastMessageRef : undefined}
                  deleteBinding={
                    onDeleteLastMessage && deleteControl
                      ? {
                          control: deleteControl,
                          onDelete: onDeleteLastMessage,
                          preview: isInDeleteRange(rowEnd - 1, deleteFromIndex, deletePreview),
                          onPreviewChange: setDeletePreview,
                          deleting,
                        }
                      : undefined
                  }
                >
                  <ToolStepsFold count={folded.length}>
                    {folded.map((step, offset) => {
                      const stepIndex = steps.start + offset
                      return (
                        <MessageRow
                          key={step.toolCall?.toolCallId ?? `step-${stepIndex}`}
                          {...approvals.rowProps(step)}
                          msg={step}
                          globalIndex={stepIndex}
                          totalMessages={totalMessages}
                          isThinking={isThinking}
                          isLast={false}
                          prevUserMessagesLen={prevUserMessagesLenRef.current}
                          enhancedTotalLength={messagesToDisplay.length}
                          renderToolResult={renderToolResult}
                          getToolHeaderPath={getToolHeaderPath}
                          onResolveFile={onResolveFile}
                          renderReference={renderReference}
                          onResourceLink={onResourceLink}
                          {...(chatTitle ? { chatTitle } : {})}
                          renderProcessRun={renderProcessRun}
                          renderProcessGroupRun={renderProcessGroupRun}
                          getAttachmentPreviewUrl={getAttachmentPreviewUrl}
                          videoAttachments={videoAttachments}
                          fileSaving={fileSaving}
                          toolPreview={
                            step.role === 'tool' && step.toolCall?.toolCallId
                              ? toolPreviewById[String(step.toolCall.toolCallId)]
                              : undefined
                          }
                          {...(step.role === 'tool' && step.toolResult?.actionId !== undefined
                            ? { decidedAsk: decidedById.get(step.toolResult.actionId) }
                            : {})}
                        />
                      )
                    })}
                  </ToolStepsFold>
                </CardRowFrame>
              </div>
            )
          }
          const restartControl = describeLastUserMessageRestart({
            hasRestartAction: !!onRestartTurn,
            isLast,
            role: msg.role,
            isErrorNotice: isCompletionErrorNotice(msg),
            ...(globalIndex > 0 ? { previousRole: messagesToDisplay[globalIndex - 1]!.role } : {}),
            turnInFlight,
          })

          const prevIso =
            globalIndex > 0 ? messageIso(messagesToDisplay[globalIndex - 1]) : undefined
          const curIso = messageIso(msg)
          const thinkingLabel =
            msg.role === 'assistant' && prevIso && curIso
              ? formatDurationMs(new Date(curIso).getTime() - new Date(prevIso).getTime())
              : undefined

          return (
            // A CLI-run message keys on its runId (not the position) so the
            // live (trailing) block and the persisted (inline) block share ONE
            // key — React moves the mounted CliRunMessages in place across the
            // live→persisted handoff instead of unmounting it (no finish flash).
            <div
              key={msg.cliRunId ? `cli-${msg.cliRunId}` : globalIndex}
              data-msg-anchor={globalIndex}
            >
              {lines}

              {msg.cliRunId ? (
                // A CLI agent reply: render the whole run as normal chat messages
                // (assistant + tool cards) plus the diff/apply panel — identical
                // to an API run, no bespoke transcript view.
                <CliRunMessages
                  runId={msg.cliRunId}
                  onResourceLink={onResourceLink}
                  {...(chatTitle ? { chatTitle } : {})}
                  model={messageModelTag(msg.model)}
                  baseIndex={globalIndex}
                  renderToolResult={renderToolResult}
                  getToolHeaderPath={getToolHeaderPath}
                  onResolveFile={onResolveFile}
                  renderReference={renderReference}
                  renderCliRunArtifact={renderCliRunArtifact}
                  renderProcessRun={renderProcessRun}
                  renderProcessGroupRun={renderProcessGroupRun}
                  coldStart={msg.cliRunId === firstCliRunId}
                  storedReply={msg.content}
                  {...(msg.files?.length ? { storedFiles: msg.files } : {})}
                  getAttachmentPreviewUrl={getAttachmentPreviewUrl}
                  videoAttachments={videoAttachments}
                  fileSaving={fileSaving}
                  {...(msg.stopNotice ? { stopNotice: msg.stopNotice } : {})}
                  {...(cliBlockedOn && msg.cliRunId === pendingCliRunId
                    ? { blockedOn: cliBlockedOn }
                    : {})}
                  cliAsks={cliAsks}
                  decidedAsks={decidedAsks}
                  storedAskIds={storedAskIds}
                  onClaimAsks={onClaimAsks}
                  onDeleteTurn={onDeleteLastMessage}
                  deleteControl={deleteControl}
                  deletePreview={isInDeleteRange(globalIndex, deleteFromIndex, deletePreview)}
                  onDeletePreviewChange={setDeletePreview}
                  deleting={deleting}
                />
              ) : (
                <MessageRow
                  {...approvals.rowProps(msg)}
                  msg={msg}
                  globalIndex={globalIndex}
                  totalMessages={totalMessages}
                  isThinking={isThinking}
                  isLast={isLast}
                  prevUserMessagesLen={prevUserMessagesLenRef.current}
                  enhancedTotalLength={messagesToDisplay.length}
                  onDeleteLastMessage={onDeleteLastMessage}
                  deleteControl={deleteControl}
                  deletePreview={isInDeleteRange(globalIndex, deleteFromIndex, deletePreview)}
                  onDeletePreviewChange={setDeletePreview}
                  onRetry={onRetry}
                  onRestartTurn={onRestartTurn}
                  restartControl={restartControl}
                  renderToolResult={renderToolResult}
                  getToolHeaderPath={getToolHeaderPath}
                  onResolveFile={onResolveFile}
                  renderReference={renderReference}
                  onResourceLink={onResourceLink}
                  {...(chatTitle ? { chatTitle } : {})}
                  renderCliRunArtifact={renderCliRunArtifact}
                  renderProcessRun={renderProcessRun}
                  renderProcessGroupRun={renderProcessGroupRun}
                  getAttachmentPreviewUrl={getAttachmentPreviewUrl}
                  videoAttachments={videoAttachments}
                  fileSaving={fileSaving}
                  toolPreview={
                    msg.role === 'tool' && msg.toolCall?.toolCallId
                      ? toolPreviewById[String(msg.toolCall.toolCallId)]
                      : undefined
                  }
                  thinkingLabel={thinkingLabel}
                  setLastMessageRef={setLastMessageRef}
                  {...(msg.role === 'tool' && msg.toolResult?.actionId !== undefined
                    ? { decidedAsk: decidedById.get(msg.toolResult.actionId) }
                    : {})}
                />
              )}
            </div>
          )
        })}

        {approvals.askIds.length > 0 ? (
          <ToolApprovalFooter
            total={approvals.askIds.length}
            selectedCount={approvals.selectedCount}
            allSelected={approvals.allSelected}
            onToggleAll={approvals.toggleAll}
            onResume={() => void approvals.resume()}
            resuming={approvals.resuming}
          />
        ) : null}

        {/* Live CLI run: stream it AS normal chat messages (assistant + tool
            cards) exactly like an API run — no bespoke transcript view. Skipped
            once a persisted message carries this runId (the inline block owns it
            then) so the run is never mounted twice; the shared `cli-${runId}` key
            lets React move the instance across the handoff with no flash. */}
        {pendingCliRunId && !messagesToDisplay.some((m) => m.cliRunId === pendingCliRunId) ? (
          <div key={`cli-${pendingCliRunId}`}>
            <CliRunMessages
              runId={pendingCliRunId}
              onResourceLink={onResourceLink}
              {...(chatTitle ? { chatTitle } : {})}
              model={pendingCliModel}
              baseIndex={messagesToDisplay.length}
              renderToolResult={renderToolResult}
              getToolHeaderPath={getToolHeaderPath}
              onResolveFile={onResolveFile}
              renderReference={renderReference}
              renderCliRunArtifact={renderCliRunArtifact}
              renderProcessRun={renderProcessRun}
              renderProcessGroupRun={renderProcessGroupRun}
              coldStart={firstCliRunId === undefined || firstCliRunId === pendingCliRunId}
              {...(cliBlockedOn ? { blockedOn: cliBlockedOn } : {})}
              cliAsks={cliAsks}
              decidedAsks={decidedAsks}
              storedAskIds={storedAskIds}
              onClaimAsks={onClaimAsks}
            />
          </div>
        ) : pending?.role === 'assistant' ? (
          <MessageRow
            msg={{ role: 'assistant', content: pending.content }}
            globalIndex={messagesToDisplay.length}
            totalMessages={totalMessages + 1}
            isThinking={isThinking}
            isLast
            prevUserMessagesLen={prevUserMessagesLenRef.current}
            enhancedTotalLength={messagesToDisplay.length + 1}
            renderToolResult={renderToolResult}
            getToolHeaderPath={getToolHeaderPath}
            onResolveFile={onResolveFile}
            renderReference={renderReference}
            onResourceLink={onResourceLink}
            {...(chatTitle ? { chatTitle } : {})}
          />
        ) : null}
        {turnInFlight && !pending && !pendingCliRunId ? (
          // A CLI turn boots its container before the first transcript byte
          // arrives (and before the run-update sets pendingCliRunId). Show
          // "Preparing <agent>" for that whole window — driven by the model tag
          // set synchronously on send — rather than a bare spinner. `turnInFlight`
          // (not just `isThinking`) so a run this session did NOT start — one
          // launched elsewhere or resumed after a reload, where `isBusy` is the
          // only signal — still shows a spinner instead of a blank/system prompt.
          <ThinkingRow
            {...(pendingCliModel
              ? firstCliRunId === undefined
                ? {
                    spinnerLabel: `Preparing ${
                      parseCliAgentModelTag(pendingCliModel)?.cli
                        ? cliLabel(parseCliAgentModelTag(pendingCliModel)!.cli)
                        : 'the agent'
                    }…`,
                    spinnerSubLabel: 'The first message is slowest while the sandbox starts up.',
                  }
                : { spinnerLabel: 'Working…' }
              : { spinnerLabel: 'Working…' })}
          />
        ) : null}
        {tailContent}
      </div>
    </div>
  )
}

function ContextBoundary() {
  return (
    <div
      className="my-4 flex items-center gap-3 text-xs text-(--text-secondary)"
      title={CHAT_CONTEXT_BOUNDARY_COPY.detail}
    >
      <hr className="min-w-4 flex-1 border-(--border-default)" />
      <span className="min-w-0 text-center">{CHAT_CONTEXT_BOUNDARY_COPY.label}</span>
      <hr className="min-w-4 flex-1 border-(--border-default)" />
    </div>
  )
}

function ContextCutoff({ numberMessagesToSend }: { numberMessagesToSend?: number }) {
  return (
    <div
      className="relative text-center my-4 group"
      title={
        numberMessagesToSend
          ? `Context cut-off: messages below are included in the next request. With your settings, your new message and ${numberMessagesToSend - 1} previous messages will be sent.`
          : ''
      }
    >
      <hr className="border-dashed border-(--border-subtle)" />
      <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 px-2 bg-(--surface-base) text-xs text-(--text-secondary) whitespace-nowrap">
        Context from here on
      </span>
    </div>
  )
}

function ChatStartHint() {
  return (
    <div className="mt-10 mx-auto max-w-[720px] text-center text-(--text-secondary)">
      <div className="text-[18px] font-medium">Start chatting about the project</div>
      <div className="mt-4 inline-block rounded-lg border border-(--border-default) bg-(--surface-raised) px-4 py-3 text-[13px]">
        Attach or drop files and images to give context
        <br />
        Mention files with @<br />
        Reference stories/features with #
      </div>
    </div>
  )
}

function TranscriptEmpty() {
  return (
    <div className="mt-10 mx-auto max-w-[720px] text-center text-(--text-secondary)">
      <div className="text-[15px] font-medium">{AGENT_RUN_TRANSCRIPT_EMPTY.title}</div>
      <div className="mt-2 text-[13px]">{AGENT_RUN_TRANSCRIPT_EMPTY.body}</div>
    </div>
  )
}
