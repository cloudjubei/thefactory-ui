import { type ReactNode } from 'react'
import Code from '../../Code'
import { FeatureCard } from '../../FeatureCard'
import TrainerSuggestionLaunch from './TrainerSuggestionLaunch'
import RecommendProgressPreview from './RecommendProgressPreview'
import {
  RECOMMEND_PREVIEW_TOOLS,
  recommendPreviewHandle,
} from '../../../../headless/hooks/recommendProgress'
import { trainerRecommendationLaunchNote } from '../../../../headless/utils/trainerRecommendationLaunch'
import type { ToolCall, ToolResultType } from './../ToolCall'
import {
  InlineOldNew,
  NewContentOnly,
  PreLimited,
  ReorderList,
  Row,
  SectionTitle,
} from './components'
import { PatchPreview, SmallBadge } from './FieldDiff'
import { WriteMultiToolsPreview } from './WriteMultiToolsPreview'
import { WriteToolsPreview, type ToolPreview } from './WriteToolsPreview'
import {
  canonicalToolPreviewName,
  extract,
  grepQuerySummary,
  grepQueryView,
  lineRangeLabel,
  plainFeatureCard,
  readRangeChars,
  reorderedFeatureId,
  reorderedFeatures,
  safePreviewString,
  searchResultLines,
  storyAfterPatch,
  storyWriteAnswer,
  shellToolPreview,
  tryString,
  writtenFeature,
  writtenStory,
} from '../../../../headless/utils/toolPreview'
import { toolResultResourceLinks } from '../../../../headless/utils/toolResultLinks'
import { runProposalView } from '../../../../headless/utils/runProposalView'
import { RUN_PROPOSAL_TOOL_NAMES } from '../../../../headless/utils/runProposalViewConstants'
import {
  isSendChatMessageTool,
  sendChatMessageView,
} from '../../../../headless/utils/sendChatMessageView'
import SendChatMessageCard from '../SendChatMessageCard'
import {
  isTicketStatusMoveTool,
  ticketStatusMoveProvider,
} from '../../../../headless/utils/ticketStatusMove'
import { TICKET_STATUS_MOVE_TOOLS } from '../../../../headless/utils/ticketStatusMoveConstants'
import { TicketStatusMoveConnected } from '../TicketStatusMoveCard'
import { isTicketStoryProposalTool } from '../../../../headless/utils/ticketStoryProposal'
import { TICKET_STORY_PROPOSAL_TOOL } from '../../../../headless/utils/ticketStoryProposalConstants'
import { TicketStoryProposalConnected } from '../TicketStoryProposalCard'
import { featureRequestBriefOfToolArgs } from '../../../../headless/utils/featureRequestView'
import FeatureRequestBriefCard from '../../FeatureRequestBriefCard'
import { FILE_GREP_DEFAULT_PATH } from 'thefactory-tools/constants'
import { isDesignProposalTool } from '../../../../headless/utils/chatMadeLinks'
import { DESIGN_PROPOSAL_TOOLS } from '../../../../headless/utils/chatMadeLinksConstants'
import DesignProposalToolPreview from './DesignProposalToolPreview'
import { parseResourceLink } from 'thefactory-tools/utils'
import type { ResourceLink } from 'thefactory-tools/types'

export type StoryShape = {
  id: string
  title?: string
  description?: string
  status?: string
  features?: FeatureShape[]
}
export type FeatureShape = {
  id: string
  title?: string
  description?: string
  status?: string
}

export type ToolPreviewHooks = {
  /** Lookup a story by id — used by `updateStory` / `addStory` previews. */
  getStory?: (id: string) => StoryShape | undefined
  /** Lookup a feature by (storyId, featureId) — used by `updateFeature`. */
  getFeature?: (storyId: string, featureId: string) => FeatureShape | undefined
  /** Render the rich `StoryCard` for a completed `addStory` / `updateStory`.
   * Host owns the styling — the registry just hands off the story object. */
  renderStoryCard?: (story: StoryShape) => ReactNode
  /** Render the rich `FeatureCard` for a completed `addFeature` /
   * `updateFeature`. */
  renderFeatureCard?: (story: StoryShape, feature: FeatureShape) => ReactNode
  /**
   * Render a filed review-evidence image as a thumbnail that opens the
   * full-screen zoom viewer. The host owns it: fetching the bytes is an
   * authenticated API call the preview registry cannot make.
   */
  renderEvidenceImage?: (args: { evidenceId: string; label?: string }) => ReactNode
  /**
   * Render a link + LIVE status for the agent run `startFeatureWork` launched
   * (progress, whether it is waiting on the user). The host owns this because
   * the status is live data the preview registry cannot reach.
   */
  renderAgentRunLink?: (args: {
    storyId?: string
    agentRunId?: string
    runId?: string
  }) => ReactNode
  /**
   * Render the LIVE state of the process run `startFeatureWork` launched, and
   * the way into its pipeline.
   *
   * The card reports; it never decides. It shows running / a decision pending /
   * finished, and its only action is to open the run — every choice is made
   * where its context is, which is the pipeline. A second door to the same
   * decision is how two surfaces drift apart.
   */
  renderProcessRunLink?: (args: { processRunId: string }) => ReactNode
  /** Render the LIVE state of the group run `startGroupWork` launched, and the way into it. */
  renderProcessGroupRunLink?: (args: { groupRunId: string }) => ReactNode
  /** Render a story-and-feature callout (used for `completeAssignment` /
   * `blockFeature`). Host wires its own component. */
  renderStoryAndFeatureCallout?: (args: { storyId?: string; featureId?: string }) => ReactNode
  /** Render a dependency bullet for `listStories` / inline `#` refs.
   * Receives the story id. */
  renderStoryBullet?: (storyId: string) => ReactNode
  /** Pre-applied diff preview for `require_confirmation` write tools.
   * Host typically caches these per toolCallId (see desktop's
   * `toolPreviewById` map). */
  getToolPreview?: (toolCallId: string) => ToolPreview | undefined
  /** Render the live cross-project feature-request card for a `requestProjectFeature` result.
   * The host looks the LIVE record up by `requestId` (via `useCrossProjectRequests`) and owns
   * accept/reject + navigation; `status`/`cycleDetected` from the frozen tool result are a
   * fallback for the window before the store has seen the record. */
  renderFeatureRequestWidget?: (args: {
    requestId: string
    status?: string
    cycleDetected?: boolean
  }) => ReactNode
  /** Route an in-app `overseer://…` resource link the user clicked in a tool result (F.3). Host wires
   * its `navigateToResource`; omitted ⇒ result links render as inert labels. */
  onResourceLink?: (link: ResourceLink) => void
}

export type RenderToolPreviewArgs = {
  toolCall: ToolCall
  result?: unknown
  resultType?: ToolResultType
  sideBySide?: boolean
  /** Host-supplied hooks for story/feature/preview rendering. Falls back
   * gracefully when omitted. */
  hooks?: ToolPreviewHooks
}

const STORY_FIELDS = [
  'title',
  'description',
  'status',
  'blockers',
  'rejection',
  'proofPlan',
  'completedAt',
] as const
const FEATURE_FIELDS = [
  'title',
  'description',
  'status',
  'context',
  'plan',
  'acceptance',
  'proofPlan',
  'blockers',
  'rejection',
  'completedAt',
  'files',
] as const

function changedKeys(patch: Record<string, unknown>, allowed: readonly string[]): string[] {
  return Object.keys(patch).filter((key) => allowed.includes(key))
}

/**
 * The shared tool-call hover-preview dispatcher. Mirrors
 * `overseer-local`'s `ToolCallHoverCard` body 1:1, with host-specific
 * pieces (story/feature cards, story bullets) injected via `hooks` so
 * both web and desktop render identical previews against their own data.
 *
 * Consumers wire this as `<ChatBody renderToolResult={({toolCall, result,
 * resultType}) => renderToolPreview({toolCall, result, resultType,
 * hooks})}>`. Tool-call hover cards then show the rich body.
 */
/**
 * Tool names that {@link renderToolPreview} renders with a dedicated drawer
 * (everything else falls through to the raw-JSON fallback). Kept in sync with
 * the `name === '…'` branches below — callers (e.g. the CLI run transcript) use
 * {@link hasToolPreview} to decide whether to delegate here or render their own
 * generic drawer instead of the JSON fallback.
 */
export const RECOGNIZED_TOOL_PREVIEW_NAMES: ReadonlySet<string> = new Set([
  'writeExactReplaces',
  'writeFile',
  'updateStory',
  'startFeatureWork',
  'startProcessRun',
  'startGroupWork',
  'mobileTestDoctor',
  'mobileTestBuildApp',
  'mobileTestBootDevice',
  'mobileTestOpenSession',
  'mobileTestCloseSession',
  'mobileTestSnapshot',
  'mobileTestTap',
  'mobileTestScreenshot',
  'recordReviewEvidence',
  'updateFeature',
  'addStory',
  'addFeature',
  'getStory',
  'readPaths',
  'readFile',
  'readFileRanges',
  'grepFiles',
  'grepFile',
  'renamePaths',
  'deletePaths',
  'listStories',
  'reorderFeature',
  'completeAssignment',
  'blockFeature',
  'searchFilesByExact',
  'searchFilesByKeywords',
  'searchFiles',
  'searchFilePaths',
  'searchFilesAndRead',
  'compileCheck',
  'gitResetFiles',
  'gitDiff',
  'gitFetch',
  'gitPull',
  'gitPush',
  'gitCommit',
  'gitCreateBranch',
  'gitCheckoutBranch',
  'gitDeleteBranch',
  'gitListBranches',
  'gitCreateMergePlan',
  'gitApplyMerge',
  'gitListStashes',
  'gitAddStash',
  'gitApplyStash',
  'gitRemoveStash',
  'webReadURLs',
  'astGetOutline',
  'getCode',
  'listContents',
  'webSearch',
  'runTests',
  'runAllTests',
  'runTestsCoverage',
  'bash',
  'runShellCommand',
  'shell',
  'runProjectScript',
  'requestProjectFeature',
  'acceptProjectFeatureRequest',
  'rejectProjectFeatureRequest',
  'restartProjectFeatureRequest',
  'recommendTrainingExperiments',
  ...RECOMMEND_PREVIEW_TOOLS,
  'queryProjectData',
  'updateProjectRecord',
  'sendChatMessage',
  ...Object.values(TICKET_STATUS_MOVE_TOOLS),
  TICKET_STORY_PROPOSAL_TOOL,
  ...RUN_PROPOSAL_TOOL_NAMES,
  ...DESIGN_PROPOSAL_TOOLS,
])

/** Compact one-line summary of a training experiment spec ({sweep?, fixed?, seeds?, environments?,
 * datasets?}) for the recommendTrainingExperiments preview — no manifest needed, just the shape. */
function summarizeExperimentSpec(spec: unknown): string {
  const parts: string[] = []
  const sweep = extract(spec, ['sweep']) as Record<string, unknown> | undefined
  if (sweep && typeof sweep === 'object' && !Array.isArray(sweep)) {
    const keys = Object.entries(sweep).map(
      ([k, v]) =>
        `${k} (${Array.isArray(v) ? v.length : 1} value${Array.isArray(v) && v.length !== 1 ? 's' : ''})`,
    )
    if (keys.length) parts.push(`sweep ${keys.join(', ')}`)
  }
  const fixed = extract(spec, ['fixed']) as Record<string, unknown> | undefined
  if (fixed && typeof fixed === 'object' && !Array.isArray(fixed)) {
    const keys = Object.entries(fixed).map(([k, v]) => `${k}=${String(v)}`)
    if (keys.length) parts.push(`fixed ${keys.join(', ')}`)
  }
  const seeds = extract(spec, ['seeds'])
  if (Array.isArray(seeds) && seeds.length)
    parts.push(`${seeds.length} seed${seeds.length === 1 ? '' : 's'}`)
  const envs = extract(spec, ['environments'])
  if (Array.isArray(envs) && envs.length)
    parts.push(`${envs.length} env${envs.length === 1 ? '' : 's'}`)
  const datasets = extract(spec, ['datasets'])
  if (Array.isArray(datasets) && datasets.length)
    parts.push(`${datasets.length} dataset${datasets.length === 1 ? '' : 's'}`)
  return parts.join(' · ') || 'default config'
}

/** True when {@link renderToolPreview} has a dedicated drawer for `name`. */
export function hasToolPreview(name: string): boolean {
  return RECOGNIZED_TOOL_PREVIEW_NAMES.has(canonicalToolPreviewName(name))
}

export function renderToolPreview({
  toolCall,
  result,
  resultType,
  sideBySide = false,
  hooks,
}: RenderToolPreviewArgs): ReactNode {
  const name = canonicalToolPreviewName(String(toolCall?.name ?? 'tool'))
  const args = (toolCall?.arguments as Record<string, unknown>) ?? {}
  const isInFlight =
    resultType === 'pending' || resultType === 'running' || resultType === 'require_confirmation'

  // ---- a message into another chat: its own card, outcome included ----
  if (isSendChatMessageTool(toolCall?.name)) {
    return renderSendChatMessagePreview(toolCall, result, resultType, hooks)
  }

  // ---- a ticket's status move: its own card, a failure included ----
  if (isTicketStatusMoveTool(toolCall?.name)) {
    return (
      <TicketStatusMoveConnected
        provider={ticketStatusMoveProvider(toolCall?.name)}
        args={toolCall?.arguments}
        result={result}
        {...(resultType !== undefined ? { resultType } : {})}
      />
    )
  }

  // ---- the group story proposed for a ticket: its own card, a refusal included ----
  if (isTicketStoryProposalTool(toolCall?.name)) {
    return (
      <TicketStoryProposalConnected
        args={toolCall?.arguments}
        result={result}
        {...(resultType !== undefined ? { resultType } : {})}
      />
    )
  }

  // ---- a design proposal made, decided or looked at: what it proposes, then a chip to it ----
  if (isDesignProposalTool(toolCall?.name) && resultType !== 'errored') {
    return (
      <DesignProposalToolPreview
        name={name}
        args={args}
        result={result}
        resultType={resultType}
        {...(hooks?.onResourceLink ? { onResourceLink: hooks.onResourceLink } : {})}
      />
    )
  }

  const recommendHandle = recommendPreviewHandle(args, result)
  if (
    RECOMMEND_PREVIEW_TOOLS.some((tool) => tool === name) &&
    recommendHandle &&
    (name !== 'getActivity' ||
      ['build-catalog', 'recommend-catalog', 'find-more-products'].includes(
        String(extract(result, ['activityType'])),
      ))
  ) {
    return <RecommendProgressPreview {...recommendHandle} />
  }

  if (resultType === 'errored') {
    const msg = tryString(
      extract(result, ['message']) || extract(result, ['error']) || extract(result, ['result']),
    )
    return <NewContentOnly text={msg} label={msg ? 'Error' : 'Error (no details)'} />
  }

  // ---- write tools ----
  if (name === 'writeExactReplaces') {
    const toolCallId = String((toolCall as { toolCallId?: string }).toolCallId ?? '')
    const previewFromHost = hooks?.getToolPreview?.(toolCallId)
    return (
      <WriteMultiToolsPreview
        toolCall={toolCall}
        result={previewFromHost ?? result}
        resultType={resultType}
      />
    )
  }
  if (name === 'writeFile') {
    const toolCallId = String((toolCall as { toolCallId?: string }).toolCallId ?? '')
    const previewFromHost = hooks?.getToolPreview?.(toolCallId)
    return (
      <WriteToolsPreview
        toolCall={toolCall}
        result={previewFromHost ?? result}
        resultType={resultType}
        sideBySide={sideBySide}
      />
    )
  }

  // ---- story / feature update tools ----
  if (name === 'updateStory') {
    const storyId = tryString(extract(args, ['storyId'])) ?? storyWriteAnswer(result)?.storyId
    const patch = (extract(args, ['patch']) || {}) as Record<string, unknown>
    const story = storyId ? hooks?.getStory?.(storyId) : undefined
    const resultObject =
      typeof (result as { patch?: string })?.patch === 'string'
        ? safeParseJson((result as { patch: string }).patch)
        : result
    const nextStory: StoryShape | undefined = storyAfterPatch(story, patch, resultObject)
    const isComplete = !isInFlight
    const completedCard =
      isComplete && hooks?.renderStoryCard && nextStory
        ? hooks.renderStoryCard(nextStory)
        : undefined
    if (!story && !nextStory) {
      return <div className="text-[11px] text-(--text-secondary)">No story data</div>
    }
    return (
      <PatchPreview
        headerBadge="story"
        headerId={story?.id || nextStory?.id}
        patchKeys={changedKeys(patch, STORY_FIELDS)}
        before={story as Record<string, unknown> | undefined}
        after={nextStory as Record<string, unknown> | undefined}
        sideBySide={sideBySide}
        completedCard={completedCard}
      />
    )
  }
  if (name === 'updateFeature') {
    const answer = storyWriteAnswer(result)
    const storyId = tryString(extract(args, ['storyId'])) ?? answer?.storyId
    const featureId = tryString(extract(args, ['featureId'])) ?? answer?.feature?.id
    const patch = (extract(args, ['patch']) || {}) as Record<string, unknown>
    const storyOf = (id: string) => hooks?.getStory?.(id)
    const known = storyId ? storyOf(storyId) : undefined
    const feature = storyId && featureId ? hooks?.getFeature?.(storyId, featureId) : undefined
    const resultStory: StoryShape | undefined = writtenStory(result, storyOf)
    const older: FeatureShape | undefined = answer
      ? undefined
      : writtenFeature(result, featureId, storyOf)
    const base: FeatureShape | undefined = feature ?? answer?.feature
    const nextFeature: FeatureShape | undefined =
      older ?? (base ? { ...base, ...patch } : undefined)
    const story = known ?? resultStory
    const isComplete = !isInFlight
    const completedCard =
      isComplete && story && nextFeature
        ? (hooks?.renderFeatureCard?.(story, nextFeature) ??
          (resultType === 'success' ? (
            <FeatureCard
              feature={plainFeatureCard(nextFeature)}
              headerLeft={hooks?.renderStoryBullet?.(story.id)}
            />
          ) : undefined))
        : undefined
    if (!feature && !nextFeature) {
      return <div className="text-[11px] text-(--text-secondary)">No feature data</div>
    }
    return (
      <PatchPreview
        headerBadge="feature"
        headerId={feature?.id || nextFeature?.id}
        headerSub={
          story?.id || resultStory?.id ? (
            <div className="text-[11px] text-(--text-secondary)">
              Story: <span className="font-mono">{story?.id || resultStory?.id}</span>
            </div>
          ) : undefined
        }
        patchKeys={changedKeys(patch, FEATURE_FIELDS)}
        before={feature as Record<string, unknown> | undefined}
        after={nextFeature as Record<string, unknown> | undefined}
        sideBySide={sideBySide}
        completedCard={completedCard}
      />
    )
  }
  if (name === 'addStory') {
    const storyInput = (extract(args, ['input']) || {}) as StoryShape
    const added: StoryShape | undefined = isInFlight
      ? undefined
      : writtenStory(result, (id) => hooks?.getStory?.(id))
    const card = added && hooks?.renderStoryCard ? hooks.renderStoryCard(added) : undefined
    if (card) return <>{card}</>
    return (
      <PatchPreview
        headerBadge="story · new"
        headerId={storyInput.id}
        patchKeys={Object.keys(storyInput).filter((k) =>
          (STORY_FIELDS as readonly string[]).includes(k),
        )}
        before={undefined}
        after={storyInput as unknown as Record<string, unknown>}
        sideBySide={sideBySide}
      />
    )
  }
  if (name === 'addFeature') {
    const storyOf = (id: string) => hooks?.getStory?.(id)
    const storyId = tryString(extract(args, ['storyId'])) ?? storyWriteAnswer(result)?.storyId
    const featureInput = (extract(args, ['featureInput']) || {}) as FeatureShape
    const story = storyId ? storyOf(storyId) : undefined
    const resultStory: StoryShape | undefined = isInFlight
      ? undefined
      : writtenStory(result, storyOf)
    const completedFeature: FeatureShape | undefined = resultStory
      ? writtenFeature(result, undefined, storyOf)
      : undefined
    const card =
      resultStory && completedFeature
        ? (hooks?.renderFeatureCard?.(resultStory, completedFeature) ?? (
            <FeatureCard
              feature={plainFeatureCard(completedFeature)}
              headerLeft={hooks?.renderStoryBullet?.(resultStory.id)}
            />
          ))
        : undefined
    if (card) return <>{card}</>
    return (
      <PatchPreview
        headerBadge="feature · new"
        headerId={featureInput.id}
        headerSub={
          story?.id ? (
            <div className="text-[11px] text-(--text-secondary)">
              Story: <span className="font-mono">{story.id}</span>
            </div>
          ) : undefined
        }
        patchKeys={Object.keys(featureInput).filter((k) =>
          (FEATURE_FIELDS as readonly string[]).includes(k),
        )}
        before={undefined}
        after={featureInput as unknown as Record<string, unknown>}
        sideBySide={sideBySide}
      />
    )
  }

  // ---- device automation + evidence ----
  if (name === 'mobileTestDoctor') {
    const checks = (extract(result, ['checks']) as unknown[] | undefined) ?? []
    const devices = (extract(result, ['devices']) as unknown[] | undefined) ?? []
    const ready = extract(result, ['platformReady']) as Record<string, unknown> | undefined
    return (
      <div className="text-xs space-y-2">
        <div className="flex flex-wrap gap-1">
          {ready
            ? Object.entries(ready).map(([platform, ok]) => (
                <SmallBadge
                  key={platform}
                >{`${platform} ${ok ? 'ready' : 'not ready'}`}</SmallBadge>
              ))
            : null}
        </div>
        {checks.length > 0 ? (
          <div>
            <SectionTitle>Toolchain</SectionTitle>
            <PreLimited
              lines={checks.map((c) => {
                const r = c as { name?: string; available?: boolean; version?: string }
                return `${r.available ? '✓' : '✗'} ${r.name ?? '?'}${r.version ? ` — ${r.version}` : ''}`
              })}
              maxLines={8}
            />
          </div>
        ) : null}
        {devices.length > 0 ? (
          <div>
            <SectionTitle>Devices</SectionTitle>
            <PreLimited
              lines={devices.map((d) => {
                const r = d as { id?: string; platform?: string; state?: string; name?: string }
                return `${r.id ?? '?'} · ${r.platform ?? '?'}${r.state ? ` · ${r.state}` : ''}${r.name ? ` · ${r.name}` : ''}`
              })}
              maxLines={8}
            />
          </div>
        ) : (
          <div className="text-[11px] text-(--text-secondary)">No device is booted.</div>
        )}
      </div>
    )
  }

  if (name === 'mobileTestBuildApp' || name === 'mobileTestBootDevice') {
    const appPath = tryString(extract(result, ['appPath']))
    const task = tryString(extract(result, ['task']))
    const ref = tryString(extract(result, ['ref'])) ?? tryString(extract(args, ['ref']))
    const flavor = tryString(extract(args, ['flavor']))
    const deviceId = tryString(extract(result, ['deviceId']))
    const errorText = tryString(extract(result, ['error']))
    return (
      <div className="text-xs space-y-2">
        <div className="flex flex-wrap gap-1">
          {flavor ? <SmallBadge>{flavor}</SmallBadge> : null}
          {/* A `ref` build is the BASE half of a before/after — say so plainly. */}
          {ref ? <SmallBadge>{`base @ ${ref.slice(0, 8)}`}</SmallBadge> : null}
          {deviceId ? <SmallBadge>{deviceId}</SmallBadge> : null}
        </div>
        {task ? (
          <Row>
            <span className="font-mono text-[11px]">{task}</span>
          </Row>
        ) : null}
        {appPath ? (
          <div>
            <SectionTitle>APK</SectionTitle>
            <div className="font-mono text-[11px] break-all text-(--text-secondary)">{appPath}</div>
          </div>
        ) : null}
        {errorText ? <div className="text-[11px] text-red-500">{errorText}</div> : null}
      </div>
    )
  }

  if (name === 'mobileTestOpenSession' || name === 'mobileTestCloseSession') {
    const sessionId =
      tryString(extract(result, ['sessionId'])) ?? tryString(extract(args, ['sessionId']))
    const platform = tryString(extract(result, ['platform']))
    const deviceId = tryString(extract(result, ['deviceId']))
    const appId = tryString(extract(result, ['appId']))
    return (
      <div className="text-xs space-y-2">
        <div className="flex flex-wrap gap-1">
          {platform ? <SmallBadge>{platform}</SmallBadge> : null}
          {deviceId ? <SmallBadge>{deviceId}</SmallBadge> : null}
          {appId ? <SmallBadge>{appId}</SmallBadge> : null}
          <SmallBadge>{name === 'mobileTestCloseSession' ? 'closed' : 'open'}</SmallBadge>
        </div>
        {sessionId ? (
          <div className="font-mono text-[10px] break-all text-(--text-secondary)">{sessionId}</div>
        ) : null}
      </div>
    )
  }

  if (name === 'mobileTestSnapshot') {
    const snapshot = tryString(extract(result, ['snapshot'])) ?? ''
    const refsCount = extract(result, ['refsCount'])
    return (
      <div className="text-xs space-y-2">
        {typeof refsCount === 'number' ? <SmallBadge>{`${refsCount} elements`}</SmallBadge> : null}
        {snapshot ? (
          <div>
            <SectionTitle>Screen</SectionTitle>
            <PreLimited lines={snapshot.split(/\r?\n/)} maxLines={16} />
          </div>
        ) : null}
      </div>
    )
  }

  if (name === 'mobileTestTap') {
    const ref = tryString(extract(args, ['ref']))
    const x = extract(args, ['x'])
    const y = extract(args, ['y'])
    const ok = extract(result, ['ok'])
    return (
      <div className="text-xs flex flex-wrap items-center gap-1">
        {ref ? <SmallBadge>{`ref ${ref}`}</SmallBadge> : null}
        {typeof x === 'number' && typeof y === 'number' ? (
          <SmallBadge>{`(${x}, ${y})`}</SmallBadge>
        ) : null}
        <SmallBadge>{ok === false ? 'failed' : 'tapped'}</SmallBadge>
      </div>
    )
  }

  if (name === 'mobileTestScreenshot') {
    const path = tryString(extract(result, ['path']))
    const ok = extract(result, ['ok'])
    const errorText = tryString(extract(result, ['error']))
    return (
      <div className="text-xs space-y-2">
        <SmallBadge>{ok === false ? 'no image captured' : 'captured'}</SmallBadge>
        {path ? (
          <div className="font-mono text-[11px] break-all text-(--text-secondary)">{path}</div>
        ) : null}
        {errorText ? <div className="text-[11px] text-red-500">{errorText}</div> : null}
        <div className="text-[11px] text-(--text-secondary)">
          A captured shot becomes viewable once it is filed with recordReviewEvidence.
        </div>
      </div>
    )
  }

  if (name === 'recordReviewEvidence') {
    const evidenceId = tryString(extract(result, ['id']))
    const kind = tryString(extract(result, ['kind'])) ?? tryString(extract(args, ['kind']))
    const label = tryString(extract(result, ['label'])) ?? tryString(extract(args, ['label']))
    const phase = tryString(extract(result, ['phase'])) ?? tryString(extract(args, ['phase']))
    const subject = tryString(extract(result, ['subject'])) ?? tryString(extract(args, ['subject']))
    const errorText = tryString(extract(result, ['error']))
    const isImage = (tryString(extract(result, ['mediaType'])) ?? '').startsWith('image/')
    return (
      <div className="text-xs space-y-2">
        <div className="flex flex-wrap gap-1">
          {kind ? <SmallBadge>{kind}</SmallBadge> : null}
          {phase ? <SmallBadge>{phase}</SmallBadge> : null}
          {subject ? <SmallBadge>{subject}</SmallBadge> : null}
        </div>
        {label ? <div className="text-[11px] text-(--text-secondary)">{label}</div> : null}
        {evidenceId && isImage && hooks?.renderEvidenceImage
          ? hooks.renderEvidenceImage({ evidenceId, ...(label ? { label } : {}) })
          : null}
        {errorText ? <div className="text-[11px] text-red-500">{errorText}</div> : null}
      </div>
    )
  }

  // ---- delegated feature work (story + proof + live run link) ----
  if (name === 'startFeatureWork') {
    const storyId = tryString(extract(args, ['storyId']))
    const note = tryString(extract(args, ['note']))
    // The tool defaults proof to TRUE; only an explicit `false` turns it off.
    const proofRequired = extract(args, ['proofRequired']) !== false
    const runner = tryString(extract(args, ['runner'])) ?? tryString(extract(result, ['runner']))
    const cli = tryString(extract(result, ['cli']))
    const processRunId = tryString(extract(result, ['processRunId']))
    const processName = tryString(extract(result, ['processName']))
    const steps = extract(result, ['steps'])
    const stepNames = Array.isArray(steps)
      ? steps.map((s) => tryString(extract(s, ['name']))).filter((n): n is string => Boolean(n))
      : []
    const errorText = tryString(extract(result, ['error']))
    const story = storyId ? hooks?.getStory?.(storyId) : undefined
    return (
      <div className="text-xs space-y-2">
        {story && hooks?.renderStoryCard ? (
          hooks.renderStoryCard(story)
        ) : storyId ? (
          <SmallBadge>{`story ${storyId}`}</SmallBadge>
        ) : null}
        <div className="flex flex-wrap items-center gap-1">
          {processName ? <SmallBadge>{processName}</SmallBadge> : null}
          <SmallBadge>{proofRequired ? 'proof required' : 'no proof'}</SmallBadge>
          {cli ? <SmallBadge>{cli}</SmallBadge> : runner ? <SmallBadge>{runner}</SmallBadge> : null}
        </div>
        {stepNames.length > 0 ? (
          <div>
            <SectionTitle>What it will do</SectionTitle>
            <div className="text-[11px] text-(--text-secondary)">{stepNames.join(' → ')}</div>
          </div>
        ) : null}
        {note ? (
          <div>
            <SectionTitle>Note to the agent</SectionTitle>
            <div className="whitespace-pre-wrap break-words text-[11px] text-(--text-secondary)">
              {note}
            </div>
          </div>
        ) : null}
        {errorText ? <div className="text-[11px] text-red-500">{errorText}</div> : null}
        {hooks?.renderProcessRunLink && processRunId
          ? hooks.renderProcessRunLink({ processRunId })
          : null}
      </div>
    )
  }

  // ---- a process started from its form, and the live run ----
  if (name === 'startProcessRun') {
    const processRunId = tryString(extract(result, ['processRunId']))
    const errorText = tryString(extract(result, ['error']))
    return (
      <div className="text-xs space-y-2">
        {errorText ? <div className="text-[11px] text-red-500">{errorText}</div> : null}
        {hooks?.renderProcessRunLink && processRunId
          ? hooks.renderProcessRunLink({ processRunId })
          : null}
      </div>
    )
  }

  // ---- a run chat's proposals, each approved on its own card ----
  const proposal = runProposalView(name, args)
  if (proposal) {
    const message = tryString(extract(result, ['message']))
    const errorText = tryString(extract(result, ['error']))
    return (
      <div className="text-xs space-y-2">
        <div>
          <SectionTitle>{proposal.kindLabel}</SectionTitle>
          <div className="text-[11px] text-(--text-secondary)">{proposal.title}</div>
        </div>
        {proposal.sections.map((section) => (
          <div key={section.key}>
            <SectionTitle>{section.label}</SectionTitle>
            <div className="truncate text-[11px] text-(--text-secondary)">{section.summary}</div>
          </div>
        ))}
        {errorText ? (
          <div className="text-[11px] text-(--status-stuck-soft-fg)">{errorText}</div>
        ) : message ? (
          <div className="text-[11px] text-(--text-secondary)">{message}</div>
        ) : null}
      </div>
    )
  }

  // ---- work across a group's projects (each project's story + live group run) ----
  if (name === 'startGroupWork') {
    const legs = extract(args, ['legs'])
    const legLines = Array.isArray(legs)
      ? legs.flatMap((leg) => {
          const projectId = tryString(extract(leg, ['projectId']))
          if (!projectId) return []
          const deps = extract(leg, ['dependsOn'])
          const after = Array.isArray(deps)
            ? deps.filter((d): d is string => typeof d === 'string')
            : []
          return [after.length > 0 ? `${projectId} (after ${after.join(', ')})` : projectId]
        })
      : []
    const note = tryString(extract(args, ['note']))
    const groupRunId = tryString(extract(result, ['processGroupRunId']))
    const errorText = tryString(extract(result, ['error']))
    return (
      <div className="text-xs space-y-2">
        {legLines.length > 0 ? (
          <div>
            <SectionTitle>Projects</SectionTitle>
            <div className="text-[11px] text-(--text-secondary)">{legLines.join(' · ')}</div>
          </div>
        ) : null}
        {note ? (
          <div>
            <SectionTitle>Note to the agents</SectionTitle>
            <div className="whitespace-pre-wrap break-words text-[11px] text-(--text-secondary)">
              {note}
            </div>
          </div>
        ) : null}
        {errorText ? <div className="text-[11px] text-red-500">{errorText}</div> : null}
        {hooks?.renderProcessGroupRunLink && groupRunId
          ? hooks.renderProcessGroupRunLink({ groupRunId })
          : null}
      </div>
    )
  }

  // ---- cross-project feature request (live status card) ----
  if (name === 'requestProjectFeature') {
    const requestId = tryString(extract(result, ['requestId']))
    if (requestId && hooks?.renderFeatureRequestWidget) {
      const cycle = extract(result, ['cycleFlag']) as { detected?: unknown } | undefined
      return (
        <>
          {hooks.renderFeatureRequestWidget({
            requestId,
            status: tryString(extract(result, ['status'])),
            cycleDetected: cycle?.detected === true,
          })}
        </>
      )
    }
    const brief = featureRequestBriefOfToolArgs(args)
    if (brief) {
      const target = tryString(args.targetProjectId) || 'another project'
      return (
        <FeatureRequestBriefCard
          brief={brief}
          fromLabel="this project"
          provenance={
            <div className="text-[11px] font-semibold uppercase tracking-wide text-(--text-secondary)">
              Request to {target}
            </div>
          }
        />
      )
    }
  }

  // ---- deciding a request sent to this project (its live card) ----
  if (
    name === 'acceptProjectFeatureRequest' ||
    name === 'rejectProjectFeatureRequest' ||
    name === 'restartProjectFeatureRequest'
  ) {
    const requestId = tryString(args.id)
    if (requestId && hooks?.renderFeatureRequestWidget) {
      const reason = name === 'rejectProjectFeatureRequest' ? tryString(args.reason) : ''
      return (
        <div className="flex flex-col gap-1.5">
          {hooks.renderFeatureRequestWidget({ requestId })}
          {reason ? (
            <div className="text-[12px] text-(--text-secondary)">
              Reason: <span className="italic">“{reason}”</span>
            </div>
          ) : null}
        </div>
      )
    }
  }

  // ---- generic project-data reads/writes (F.1) → clickable resource-link chips (F.3) ----
  if (name === 'queryProjectData' || name === 'updateProjectRecord') {
    const links = toolResultResourceLinks(result)
    if (links.length > 0) {
      const total = extract(result, ['total'])
      const onLink = hooks?.onResourceLink
      const openLink = (raw: string) => {
        const parsed = parseResourceLink(raw)
        if (parsed && onLink) onLink(parsed)
      }
      return (
        <div className="flex flex-col gap-2">
          <SectionTitle>
            {typeof total === 'number'
              ? `${total} record${total === 1 ? '' : 's'}`
              : `${links.length} record${links.length === 1 ? '' : 's'}`}
          </SectionTitle>
          <div className="flex flex-wrap gap-2">
            {links.map((l) => (
              <button
                key={l.link}
                type="button"
                disabled={!onLink}
                onClick={() => openLink(l.link)}
                className="rounded-full border border-(--border-subtle) px-3 py-1 text-sm text-(--accent-primary) hover:bg-(--surface-muted) disabled:cursor-default disabled:text-(--text-secondary) disabled:hover:bg-transparent"
                title={l.link}
              >
                {l.label}
              </button>
            ))}
          </div>
        </div>
      )
    }
    // No resource links (e.g. a manifest-less type or an error result) — fall through to the fallback.
  }

  if (name === 'getStory') {
    const storyId = tryString(extract(args, ['storyId'])) || '(unknown)'
    const title = tryString(extract(result, ['title']))
    const status = tryString(extract(result, ['status']))
    return (
      <Row className="flex items-center gap-1.5 flex-wrap text-xs">
        <span className="font-mono text-[11px]">{storyId}</span>
        {title ? <span className="text-[11px] text-(--text-primary)">{title}</span> : null}
        {status ? <SmallBadge>{status}</SmallBadge> : null}
      </Row>
    )
  }
  // ---- file / shell tools ----
  if (name === 'readFile') {
    const path = tryString(extract(args, ['path'])) || '(unknown)'
    const content = typeof result === 'string' ? result : safePreviewString(result).text
    return (
      <div className="text-xs space-y-1">
        <Row className="flex items-center gap-1.5">
          <span className="font-mono text-[11px]">{path}</span>
        </Row>
        {resultType === 'success' && content ? (
          <PreLimited lines={content.split('\n')} maxLines={12} />
        ) : null}
      </div>
    )
  }
  if (name === 'grepFile') {
    const path = tryString(extract(args, ['path'])) || '(unknown)'
    const pattern = tryString(extract(args, ['pattern'])) || ''
    const matches = typeof result === 'string' ? result : safePreviewString(result).text
    return (
      <div className="text-xs space-y-1">
        <Row className="flex items-center gap-1.5 flex-wrap">
          {pattern ? <span className="font-mono text-[11px]">/{pattern}/</span> : null}
          <span className="font-mono text-[11px] text-(--text-secondary)">{path}</span>
        </Row>
        {resultType === 'success' && matches ? (
          <PreLimited lines={matches.split('\n')} maxLines={12} />
        ) : null}
      </div>
    )
  }
  if (name === 'readPaths') {
    const files: string[] = Array.isArray(extract(args, ['paths']))
      ? (extract(args, ['paths']) as string[])
      : []
    const resultMap =
      result && typeof result === 'object' && !Array.isArray(result)
        ? (result as Record<string, string>)
        : {}
    if (files.length === 0) {
      return <div className="text-[11px] text-(--text-secondary)">No paths</div>
    }
    return (
      <div className="text-xs space-y-1">
        {files.map((file, idx) => {
          const content = typeof resultMap[file] === 'string' ? resultMap[file] : undefined
          const suffix =
            resultType === 'success' && typeof content === 'string'
              ? `: ${content.length} chars`
              : ''
          return (
            <Row key={file || idx} className="flex items-center gap-1.5 flex-wrap">
              <span className="font-mono text-[11px]">{file || '(unknown)'}</span>
              {suffix ? (
                <span className="font-mono text-[11px] text-(--text-secondary)">{suffix}</span>
              ) : null}
            </Row>
          )
        })}
      </div>
    )
  }
  if (name === 'readFileRanges') {
    const queries = extract(args, ['queries']) as Array<Record<string, unknown>> | undefined
    const safe = Array.isArray(queries) ? queries : []
    return (
      <div className="text-xs space-y-1">
        {safe.length > 0 ? (
          safe.map((q, idx) => {
            const path = tryString(extract(q, ['path'])) || '(unknown)'
            const startLine = extract(q, ['startLine'])
            const endLine = extract(q, ['endLine'])
            const chars = resultType === 'success' ? readRangeChars(result, idx) : undefined
            const suffix = chars === undefined ? '' : `: ${chars} chars`
            return (
              <Row key={`${path}-${idx}`} className="flex items-center gap-1.5 flex-wrap">
                <span className="font-mono text-[11px]">
                  {lineRangeLabel(startLine, endLine)} {path}
                </span>
                {suffix ? (
                  <span className="font-mono text-[11px] text-(--text-secondary)">{suffix}</span>
                ) : null}
              </Row>
            )
          })
        ) : (
          <div className="text-[11px] text-(--text-secondary)">No queries</div>
        )}
      </div>
    )
  }
  if (name === 'grepFiles') {
    const queries = extract(args, ['queries']) as Array<Record<string, unknown>> | undefined
    const safe = Array.isArray(queries) ? queries : []
    return (
      <div className="text-xs space-y-2">
        {safe.length > 0 ? (
          safe.map((q, idx) => {
            const path = tryString(extract(q, ['path'])) || FILE_GREP_DEFAULT_PATH
            const pattern = tryString(extract(q, ['pattern'])) || ''
            const view = resultType === 'success' ? grepQueryView(result, idx) : undefined
            return (
              <div key={`${path}-${idx}`} className="space-y-1">
                <Row>
                  <span className="font-mono text-[11px] break-words">
                    {pattern || '(no pattern)'}
                  </span>
                </Row>
                <Row className="flex items-center gap-1.5 flex-wrap">
                  <span className="font-mono text-[11px]">{path}</span>
                  {view ? (
                    <span className="font-mono text-[11px] text-(--text-secondary)">
                      : {grepQuerySummary(view)}
                    </span>
                  ) : null}
                </Row>
                {view?.kind === 'found'
                  ? view.files.map((file) => (
                      <div key={file.path} className="pl-2">
                        {file.path !== path ? (
                          <div className="font-mono text-[11px] text-(--text-secondary) break-words">
                            {file.path}
                          </div>
                        ) : null}
                        <PreLimited
                          lines={file.lines}
                          maxLines={6}
                          renderTruncationMessage={(omitted) => <>+ {omitted} more</>}
                        />
                      </div>
                    ))
                  : null}
                {view?.kind === 'found'
                  ? view.notes.map((note, n) => (
                      <div key={n} className="pl-2 text-[11px] text-(--text-secondary) break-words">
                        {note}
                      </div>
                    ))
                  : null}
              </div>
            )
          })
        ) : (
          <div className="text-[11px] text-(--text-secondary)">No queries</div>
        )}
      </div>
    )
  }
  if (name === 'renamePaths') {
    const moves = Array.isArray(extract(args, ['moves']))
      ? (extract(args, ['moves']) as Array<Record<string, unknown>>)
      : []
    if (moves.length === 0) {
      return <div className="text-[11px] text-(--text-secondary)">No renames</div>
    }
    return (
      <div className="space-y-1">
        {moves.map((move, i) => (
          <InlineOldNew
            key={`${tryString(move.src) ?? i}`}
            oldVal={tryString(move.src)}
            newVal={tryString(move.dst)}
          />
        ))}
      </div>
    )
  }
  if (name === 'deletePaths') {
    const paths = Array.isArray(extract(args, ['paths']))
      ? (extract(args, ['paths']) as unknown[])
      : []
    if (paths.length === 0) {
      return <div className="text-[11px] text-(--text-secondary)">No paths</div>
    }
    return (
      <div className="space-y-1">
        {paths.map((path, i) => (
          <InlineOldNew
            key={`${tryString(path) ?? i}`}
            oldVal={tryString(path)}
            newVal="(deleted)"
          />
        ))}
      </div>
    )
  }

  // ---- listStories / reorderFeature / callouts ----
  if (name === 'listStories') {
    const stories = coerceStoriesList(result)
    if (stories.length === 0) {
      return <div className="text-[11px] text-(--text-secondary)">No stories</div>
    }
    if (hooks?.renderStoryBullet) {
      return (
        <div className="grid grid-cols-4 gap-2 items-start">
          {stories.map((story) => (
            <div key={story.id} className="min-w-0">
              {hooks.renderStoryBullet!(story.id)}
            </div>
          ))}
        </div>
      )
    }
    return (
      <div className="text-xs space-y-1">
        {stories.map((s) => (
          <Row key={s.id} className="flex items-center gap-1.5 flex-wrap">
            <SmallBadge>story</SmallBadge>
            <span className="font-mono text-[11px]">{s.id}</span>
            {s.title ? <span className="truncate">— {s.title}</span> : null}
          </Row>
        ))}
      </div>
    )
  }
  if (name === 'reorderFeature') {
    const order = reorderedFeatures(result, (id) => hooks?.getStory?.(id))
    if (order) return <ReorderList items={order} movedId={reorderedFeatureId(args, order)} />
    return <div className="text-[11px] text-(--text-secondary)">No reorder data</div>
  }
  if (name === 'completeAssignment' || name === 'blockFeature') {
    const storyId = tryString(extract(args, ['storyId']))
    const featureId = tryString(extract(args, ['featureId']))
    if (hooks?.renderStoryAndFeatureCallout) {
      return <div className="p-2">{hooks.renderStoryAndFeatureCallout({ storyId, featureId })}</div>
    }
    return (
      <div className="text-xs">
        <SectionTitle>{name === 'completeAssignment' ? 'Finished' : 'Blocked'}</SectionTitle>
        <Row>
          story <span className="font-mono">{storyId}</span> / feature{' '}
          <span className="font-mono">{featureId}</span>
        </Row>
      </div>
    )
  }

  // ---- search variants ----
  if (name === 'searchFilesByExact' || name === 'searchFilesByKeywords') {
    // Args carry an array of needles / keywords.
    const rawQ = extract(args, ['needles']) ?? extract(args, ['keywords'])
    const qLines: string[] = Array.isArray(rawQ)
      ? rawQ.filter((l): l is string => typeof l === 'string')
      : typeof rawQ === 'string'
        ? [rawQ]
        : ['']
    const resultLines: string[] = Array.isArray(result)
      ? (result as unknown[]).filter((l): l is string => typeof l === 'string')
      : []
    return (
      <div className="text-xs space-y-1">
        <SectionTitle>Query:</SectionTitle>
        <PreLimited lines={qLines} maxLines={10} />
        {resultType === 'success' ? (
          resultLines.length > 0 ? (
            <div>
              <SectionTitle>Results</SectionTitle>
              <PreLimited
                lines={resultLines}
                maxLines={10}
                renderTruncationMessage={(omitted) => <>+ {omitted} more</>}
              />
            </div>
          ) : (
            <div className="text-[11px] text-(--text-secondary)">No matches</div>
          )
        ) : null}
      </div>
    )
  }
  if (name === 'searchFiles' || name === 'searchFilePaths' || name === 'searchFilesAndRead') {
    // Args carry a single `query` string (multi-line ok).
    const query = tryString(extract(args, ['query']) ?? extract(result, ['query'])) ?? ''
    const qLines = query ? query.split(/\r?\n/) : ['']
    const resultLines = searchResultLines(result)
    return (
      <div className="text-xs space-y-1">
        <SectionTitle>Query:</SectionTitle>
        <PreLimited lines={qLines} maxLines={2} />
        {resultType === 'success' ? (
          resultLines.length > 0 ? (
            <div>
              <SectionTitle>Results</SectionTitle>
              <PreLimited
                lines={resultLines}
                maxLines={10}
                renderTruncationMessage={(omitted) => <>+ {omitted} more</>}
              />
            </div>
          ) : (
            <div className="text-[11px] text-(--text-secondary)">No matches</div>
          )
        ) : null}
      </div>
    )
  }

  // ---- compileCheck ----
  if (name === 'compileCheck') {
    const paths = (extract(args, ['paths']) ?? []) as Array<string | undefined>
    const safePaths = paths.filter((p): p is string => typeof p === 'string')
    const strict = extract(args, ['strict'])

    const failingPathsRaw =
      extract(result, ['failingPaths']) ??
      extract(result, ['failedPaths']) ??
      extract(result, ['errorsByFile']) ??
      extract(result, ['failuresByPath']) ??
      extract(result, ['files'])
    const failingPaths: string[] = Array.isArray(failingPathsRaw)
      ? (failingPathsRaw as unknown[]).filter((p): p is string => typeof p === 'string')
      : failingPathsRaw && typeof failingPathsRaw === 'object'
        ? Object.keys(failingPathsRaw as Record<string, unknown>)
        : []
    const shownPaths = resultType === 'success' ? failingPaths : safePaths

    return (
      <div className="text-xs space-y-1">
        <Row className="flex items-center gap-1.5 flex-wrap">
          <span className="text-(--text-secondary)">strict:</span>
          <span className="font-mono text-[11px]">{String(!!strict)}</span>
        </Row>

        {shownPaths.length > 0 ? (
          <div>
            <SectionTitle>{resultType === 'success' ? 'Failing paths' : 'Paths'}</SectionTitle>
            <PreLimited lines={shownPaths} maxLines={10} />
          </div>
        ) : resultType === 'success' ? (
          <div className="text-[11px] text-(--text-secondary)">No failing paths</div>
        ) : (
          <div className="text-[11px] text-(--text-secondary)">No paths</div>
        )}
      </div>
    )
  }

  // ---- gitResetFiles ----
  if (name === 'gitResetFiles') {
    const paths = (extract(args, ['paths']) ?? []) as Array<string | undefined>
    const safePaths = paths.filter((p): p is string => typeof p === 'string')
    return (
      <div className="text-xs space-y-1">
        {safePaths.length > 0 ? (
          safePaths.map((file, idx) => (
            <Row key={`${file}-${idx}`}>
              <span className="font-mono text-[11px]">{file}</span>
            </Row>
          ))
        ) : (
          <div className="text-[11px] text-(--text-secondary)">No paths</div>
        )}
      </div>
    )
  }

  // ---- gitDiff ----
  if (name === 'gitDiff') {
    const options = (extract(args, ['options']) ?? {}) as Record<string, unknown>
    const paths = (extract(options, ['paths']) ?? []) as Array<string | undefined>
    const safePaths = paths.filter((p): p is string => typeof p === 'string')
    const staged = extract(options, ['staged'])
    const includePatch = extract(options, ['includePatch'])
    const includeStructured = extract(options, ['includeStructured'])

    const filesRaw =
      extract(result, ['files']) ?? extract(result, ['diffs']) ?? extract(result, ['entries']) ?? []
    const files = Array.isArray(filesRaw) ? (filesRaw as Array<Record<string, unknown>>) : []

    return (
      <div className="text-xs space-y-1">
        <Row className="flex items-center gap-1.5 flex-wrap">
          <span className="text-(--text-secondary)">mode:</span>
          <span className="font-mono text-[11px]">{staged ? 'staged' : 'unstaged'}</span>
          {includePatch ? (
            <span className="text-[10px] font-medium text-(--text-secondary)">patch</span>
          ) : null}
          {includeStructured ? (
            <span className="text-[10px] font-medium text-(--text-secondary)">structured</span>
          ) : null}
        </Row>

        {safePaths.length > 0 ? (
          <div>
            <SectionTitle>Paths</SectionTitle>
            <PreLimited lines={safePaths} maxLines={10} />
          </div>
        ) : null}

        {resultType === 'success' ? (
          files.length > 0 ? (
            <div>
              <SectionTitle>Results</SectionTitle>
              <div className="space-y-1">
                {files.map((file, idx) => {
                  const path =
                    tryString(extract(file, ['path'])) ??
                    tryString(extract(file, ['newPath'])) ??
                    tryString(extract(file, ['oldPath'])) ??
                    `(entry ${idx + 1})`
                  const added = extract(file, ['addedLines']) ?? extract(file, ['additions'])
                  const removed = extract(file, ['removedLines']) ?? extract(file, ['deletions'])
                  const truncated = !!extract(file, ['patchTruncated'])
                  return (
                    <Row key={`${path}-${idx}`} className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-mono text-[11px]">{path}</span>
                      {typeof added === 'number' ? (
                        <span className="font-mono text-[11px] text-(--text-secondary)">
                          +{added}
                        </span>
                      ) : null}
                      {typeof removed === 'number' ? (
                        <span className="font-mono text-[11px] text-(--text-secondary)">
                          -{removed}
                        </span>
                      ) : null}
                      {truncated ? (
                        <span className="text-[10px] font-medium text-(--text-secondary)">
                          patch truncated
                        </span>
                      ) : null}
                    </Row>
                  )
                })}
              </div>
            </div>
          ) : (
            <div className="text-[11px] text-(--text-secondary)">No diff results</div>
          )
        ) : null}
      </div>
    )
  }

  // ---- gitFetch / gitPull / gitPush (remote sync) ----
  if (name === 'gitFetch' || name === 'gitPull' || name === 'gitPush') {
    const remote = tryString(extract(args, ['remote'])) ?? 'origin'
    const branch = tryString(extract(args, ['branch']))
    const ok = resultType === 'success' && (result as { ok?: boolean } | undefined)?.ok !== false
    const errMsg =
      resultType === 'success' && (result as { ok?: boolean } | undefined)?.ok === false
        ? (tryString(extract(result, ['error'])) ?? 'failed')
        : undefined
    const action = name === 'gitFetch' ? 'fetched' : name === 'gitPull' ? 'pulled' : 'pushed'
    return (
      <div className="text-xs space-y-1">
        <Row className="flex items-center gap-1.5 flex-wrap">
          <span className="text-(--text-secondary)">remote:</span>
          <span className="font-mono text-[11px]">{remote}</span>
          {branch ? (
            <>
              <span className="text-(--text-secondary)">branch:</span>
              <span className="font-mono text-[11px]">{branch}</span>
            </>
          ) : null}
          {resultType === 'success' ? <SmallBadge>{ok ? action : 'failed'}</SmallBadge> : null}
        </Row>
        {errMsg ? <div className="text-[11px] text-(--text-secondary)">{errMsg}</div> : null}
      </div>
    )
  }

  // ---- gitCommit ----
  if (name === 'gitCommit') {
    const input = (extract(args, ['input']) ?? {}) as Record<string, unknown>
    const message = tryString(extract(input, ['message']))
    const amend = !!extract(input, ['amend'])
    const pushToOrigin = !!extract(input, ['pushToOrigin'])
    const ok = resultType === 'success' && (result as { ok?: boolean } | undefined)?.ok !== false
    return (
      <div className="text-xs space-y-1">
        {message ? (
          <div>
            <SectionTitle>Message</SectionTitle>
            <PreLimited lines={message.split(/\r?\n/)} maxLines={5} />
          </div>
        ) : (
          <div className="text-[11px] text-(--text-secondary)">No message</div>
        )}
        <Row className="flex items-center gap-1.5 flex-wrap">
          {amend ? <SmallBadge>amend</SmallBadge> : null}
          {pushToOrigin ? <SmallBadge>push to origin</SmallBadge> : null}
          {resultType === 'success' ? <SmallBadge>{ok ? 'committed' : 'failed'}</SmallBadge> : null}
        </Row>
      </div>
    )
  }

  // ---- gitCreateBranch / gitCheckoutBranch / gitDeleteBranch ----
  if (name === 'gitCreateBranch' || name === 'gitCheckoutBranch' || name === 'gitDeleteBranch') {
    const branchName = tryString(extract(args, ['name']))
    const checkoutAfter = !!extract(args, ['checkoutAfter'])
    const create = !!extract(args, ['create'])
    const ok = resultType === 'success' && (result as { ok?: boolean } | undefined)?.ok !== false
    const action =
      name === 'gitCreateBranch'
        ? 'created'
        : name === 'gitCheckoutBranch'
          ? 'checked out'
          : 'deleted'
    return (
      <div className="text-xs space-y-1">
        <Row className="flex items-center gap-1.5 flex-wrap">
          <span className="text-(--text-secondary)">branch:</span>
          <span className="font-mono text-[11px]">{branchName || '(unknown)'}</span>
          {name === 'gitCreateBranch' && checkoutAfter ? <SmallBadge>+checkout</SmallBadge> : null}
          {name === 'gitCheckoutBranch' && create ? (
            <SmallBadge>create if missing</SmallBadge>
          ) : null}
          {resultType === 'success' ? <SmallBadge>{ok ? action : 'failed'}</SmallBadge> : null}
        </Row>
      </div>
    )
  }

  // ---- gitListBranches ----
  if (name === 'gitListBranches') {
    const scope = tryString(extract(args, ['scope'])) ?? 'local'
    const branchesRaw = extract(result, ['branches'])
    const branches = Array.isArray(branchesRaw)
      ? (branchesRaw as Array<Record<string, unknown>>)
      : []
    return (
      <div className="text-xs space-y-1">
        <Row className="flex items-center gap-1.5 flex-wrap">
          <span className="text-(--text-secondary)">scope:</span>
          <span className="font-mono text-[11px]">{scope}</span>
        </Row>
        {resultType === 'success' ? (
          branches.length > 0 ? (
            <div>
              <SectionTitle>Branches</SectionTitle>
              <PreLimited
                lines={branches.map((b) => {
                  const bn = tryString(extract(b, ['name'])) ?? '(unknown)'
                  const current = !!extract(b, ['current'])
                  return `${current ? '* ' : '  '}${bn}`
                })}
                maxLines={15}
              />
            </div>
          ) : (
            <div className="text-[11px] text-(--text-secondary)">No branches</div>
          )
        ) : null}
      </div>
    )
  }

  // ---- gitCreateMergePlan / gitApplyMerge ----
  if (name === 'gitCreateMergePlan' || name === 'gitApplyMerge') {
    const options = (extract(args, ['options']) ?? {}) as Record<string, unknown>
    const baseRef = tryString(extract(options, ['baseRef']))
    const sourcesRaw = extract(options, ['sources'])
    const sources: string[] = Array.isArray(sourcesRaw)
      ? (sourcesRaw as unknown[]).filter((s): s is string => typeof s === 'string')
      : []
    const conflictsRaw = extract(result, ['conflicts']) ?? extract(result, ['conflictFiles'])
    const conflicts: string[] = Array.isArray(conflictsRaw)
      ? (conflictsRaw as unknown[]).filter((s): s is string => typeof s === 'string')
      : []
    const ok = resultType === 'success' && (result as { ok?: boolean } | undefined)?.ok !== false
    return (
      <div className="text-xs space-y-1">
        <Row className="flex items-center gap-1.5 flex-wrap">
          {baseRef ? (
            <>
              <span className="text-(--text-secondary)">base:</span>
              <span className="font-mono text-[11px]">{baseRef}</span>
            </>
          ) : null}
          {sources.length > 0 ? (
            <>
              <span className="text-(--text-secondary)">sources:</span>
              <span className="font-mono text-[11px]">{sources.join(', ')}</span>
            </>
          ) : null}
          {resultType === 'success' ? (
            <SmallBadge>
              {ok ? (name === 'gitCreateMergePlan' ? 'planned' : 'merged') : 'failed'}
            </SmallBadge>
          ) : null}
        </Row>
        {conflicts.length > 0 ? (
          <div>
            <SectionTitle>Conflicts</SectionTitle>
            <PreLimited lines={conflicts} maxLines={10} />
          </div>
        ) : null}
      </div>
    )
  }

  // ---- gitListStashes / gitAddStash / gitApplyStash / gitRemoveStash ----
  if (name === 'gitListStashes') {
    const stashesRaw = extract(result, ['stashes'])
    const stashes = Array.isArray(stashesRaw) ? (stashesRaw as Array<Record<string, unknown>>) : []
    return (
      <div className="text-xs space-y-1">
        {resultType === 'success' ? (
          stashes.length > 0 ? (
            <div>
              <SectionTitle>Stashes</SectionTitle>
              <PreLimited
                lines={stashes.map((s) => {
                  const ref = tryString(extract(s, ['ref'])) ?? '?'
                  const msg =
                    tryString(extract(s, ['name'])) ?? tryString(extract(s, ['message'])) ?? ''
                  return `${ref}  ${msg}`
                })}
                maxLines={10}
              />
            </div>
          ) : (
            <div className="text-[11px] text-(--text-secondary)">No stashes</div>
          )
        ) : null}
      </div>
    )
  }
  if (name === 'gitAddStash' || name === 'gitApplyStash' || name === 'gitRemoveStash') {
    const options = (extract(args, ['options']) ?? {}) as Record<string, unknown>
    const stashRef = tryString(extract(options, ['stashRef']))
    const stashName = tryString(extract(options, ['name']))
    const keepStaged = !!extract(options, ['keepStagedChanges'])
    const includeUntracked = !!extract(options, ['includeUntracked'])
    const deleteAfterApply = !!extract(options, ['deleteAfterApply'])
    const ok = resultType === 'success' && (result as { ok?: boolean } | undefined)?.ok !== false
    const action =
      name === 'gitAddStash' ? 'stashed' : name === 'gitApplyStash' ? 'applied' : 'removed'
    return (
      <div className="text-xs space-y-1">
        <Row className="flex items-center gap-1.5 flex-wrap">
          {stashName ? (
            <>
              <span className="text-(--text-secondary)">name:</span>
              <span className="font-mono text-[11px]">{stashName}</span>
            </>
          ) : null}
          {stashRef ? (
            <>
              <span className="text-(--text-secondary)">ref:</span>
              <span className="font-mono text-[11px]">{stashRef}</span>
            </>
          ) : null}
          {name === 'gitAddStash' && keepStaged ? <SmallBadge>keep staged</SmallBadge> : null}
          {name === 'gitAddStash' && includeUntracked ? <SmallBadge>+untracked</SmallBadge> : null}
          {name === 'gitApplyStash' && deleteAfterApply ? <SmallBadge>+drop</SmallBadge> : null}
          {resultType === 'success' ? <SmallBadge>{ok ? action : 'failed'}</SmallBadge> : null}
        </Row>
      </div>
    )
  }

  // ---- webReadURLs ----
  if (name === 'webReadURLs') {
    const urls = (extract(args, ['urls']) ?? []) as Array<string | undefined>
    const safeUrls = urls.filter((u): u is string => typeof u === 'string')
    return (
      <div className="text-xs space-y-1">
        {safeUrls.length > 0 ? (
          safeUrls.map((url, idx) => (
            <Row key={url || idx}>
              <span className="font-mono text-[11px]">{url || '(unknown)'}</span>
            </Row>
          ))
        ) : (
          <div className="text-[11px] text-(--text-secondary)">No URLs</div>
        )}
      </div>
    )
  }

  // ---- AST outline / code intel ----
  if (name === 'astGetOutline') {
    const raw = extract(result, ['result']) ?? extract(result, ['nodes']) ?? result
    const items: Array<Record<string, unknown>> = Array.isArray(raw)
      ? (raw as Array<Record<string, unknown>>)
      : []
    return (
      <div className="text-xs space-y-1">
        {items.length > 0 ? (
          <div>
            <SectionTitle>AST Outline</SectionTitle>
            <PreLimited
              lines={items.map(
                (it) =>
                  `${String(it.kind ?? '').padEnd(25)} ${String(it.name ?? '')} (L${String(it.startLine ?? '?')}-L${String(it.endLine ?? '?')})`,
              )}
              maxLines={15}
              renderTruncationMessage={(omitted) => <>+ {omitted} more nodes</>}
            />
          </div>
        ) : resultType === 'success' ? (
          <div className="text-[11px] text-(--text-secondary)">No nodes</div>
        ) : null}
      </div>
    )
  }
  if (name === 'getCode') {
    const requestedNamesRaw = extract(args, ['names'])
    const requestedNames: string[] = Array.isArray(requestedNamesRaw)
      ? (requestedNamesRaw as unknown[]).filter((it): it is string => typeof it === 'string')
      : []
    const rawResults =
      extract(result, ['result']) ??
      extract(result, ['results']) ??
      extract(result, ['items']) ??
      result
    const resultCount = Array.isArray(rawResults)
      ? rawResults.length
      : rawResults && typeof rawResults === 'object'
        ? Object.keys(rawResults as Record<string, unknown>).length
        : 0
    return (
      <div className="text-xs space-y-1">
        <SectionTitle>Names</SectionTitle>
        {requestedNames.length > 0 ? (
          <PreLimited lines={requestedNames} maxLines={10} />
        ) : (
          <div className="text-[11px] text-(--text-secondary)">No names</div>
        )}
        {resultType === 'success' ? (
          <div>
            <SectionTitle>Results</SectionTitle>
            <div className="text-[11px] text-(--text-secondary)">
              {resultCount} result{resultCount === 1 ? '' : 's'}
            </div>
          </div>
        ) : null}
      </div>
    )
  }
  if (name === 'listContents') {
    const raw =
      extract(result, ['result']) ??
      extract(result, ['results']) ??
      extract(result, ['items']) ??
      extract(result, ['files']) ??
      extract(result, ['paths']) ??
      result
    const items: string[] = Array.isArray(raw)
      ? (raw as unknown[])
          .flatMap((it) => {
            if (typeof it === 'string') return [it]
            const p = tryString(extract(it, ['path', 'name', 'id', 'key', 'title']))
            if (p) return [p]
            const s = tryString(it)
            return s ? [s] : []
          })
          .filter((l): l is string => typeof l === 'string')
      : typeof raw === 'string'
        ? raw.split(/\r?\n/).filter((l) => l.length > 0)
        : []
    return (
      <div className="text-xs space-y-1">
        {items.length > 0 ? (
          items.map((line, idx) => (
            <Row key={`${line}-${idx}`}>
              <span className="font-mono text-[11px]">{line}</span>
            </Row>
          ))
        ) : (
          <div className="text-[11px] text-(--text-secondary)">No results</div>
        )}
      </div>
    )
  }
  if (name === 'webSearch') {
    const query = tryString(extract(args, ['query'])) || ''
    const qLines = query.split(/\r?\n/)
    const rawItems =
      (extract(result, ['items']) as unknown[] | undefined) ||
      (extract(result, ['results']) as unknown[] | undefined)
    const titles: string[] = Array.isArray(rawItems)
      ? rawItems
          .flatMap((it: unknown) => {
            const t =
              tryString(extract(it, ['title'])) ||
              tryString(extract(it, ['name'])) ||
              tryString((it as { title?: string } | undefined)?.title)
            return t ? [t] : []
          })
          .filter((t): t is string => !!t)
      : []
    return (
      <div className="text-xs space-y-1">
        <Row>
          <span className="text-(--text-secondary)">Query:</span>
        </Row>
        <PreLimited lines={qLines} maxLines={2} />
        {resultType === 'success' ? (
          titles.length > 0 ? (
            <div>
              <SectionTitle>Results</SectionTitle>
              <PreLimited
                lines={titles}
                maxLines={10}
                renderTruncationMessage={(omitted) => <>+ {omitted} more</>}
              />
            </div>
          ) : (
            <div className="text-[11px] text-(--text-secondary)">No results</div>
          )
        ) : null}
      </div>
    )
  }
  if (name === 'runTests' || name === 'runAllTests' || name === 'runTestsCoverage') {
    const stats = (extract(result, ['summary']) as Record<string, unknown>) || {}
    const passed = (extract(stats, ['passed']) as number | undefined) ?? 0
    const failed = (extract(stats, ['failed']) as number | undefined) ?? 0
    const skipped = (extract(stats, ['skipped']) as number | undefined) ?? 0
    const total = (extract(stats, ['total']) as number | undefined) ?? 0
    const duration = (extract(stats, ['durationMs']) as number | undefined) ?? 0
    const testFiles = (extract(args, ['paths']) as Array<string | undefined> | undefined) ?? []
    const safeTestFiles = testFiles.filter((p): p is string => typeof p === 'string')
    return (
      <div className="text-xs space-y-1">
        <Row>
          <span className="text-(--text-secondary)">Summary:</span>
        </Row>
        <Row>
          <span className="font-mono text-[11px]">passed={passed}</span>
          <span className="mx-1">·</span>
          <span className="font-mono text-[11px]">failed={failed}</span>
          <span className="mx-1">·</span>
          <span className="font-mono text-[11px]">skipped={skipped}</span>
          <span className="mx-1">·</span>
          <span className="font-mono text-[11px]">total={total}</span>
        </Row>
        <Row>
          <span className="font-mono text-[11px]">durationMs={duration}</span>
        </Row>
        {safeTestFiles.length > 0 ? (
          <div>
            <SectionTitle>Files</SectionTitle>
            <PreLimited lines={safeTestFiles} maxLines={10} />
          </div>
        ) : null}
      </div>
    )
  }
  const shell = shellToolPreview(name, args, result)
  if (shell) {
    const { command: cmd, stdout, stderr } = shell
    return (
      <div className="text-xs space-y-2">
        <div>
          <SectionTitle>Command</SectionTitle>
          <pre className="text-[11px] font-mono whitespace-pre-wrap break-words">{cmd}</pre>
        </div>
        {stdout ? (
          <div>
            <SectionTitle>stdout</SectionTitle>
            <PreLimited lines={stdout.split(/\r?\n/)} maxLines={20} />
          </div>
        ) : null}
        {stderr ? (
          <div>
            <SectionTitle>stderr</SectionTitle>
            <PreLimited lines={stderr.split(/\r?\n/)} maxLines={20} />
          </div>
        ) : null}
      </div>
    )
  }

  if (name === 'recommendTrainingExperiments') {
    // The tool's own return, whether stored raw or wrapped one level under `result`.
    const payload =
      extract(result, ['suggestions']) !== undefined || extract(result, ['accepted']) !== undefined
        ? result
        : (extract(result, ['result']) ?? result)
    const suggestions = (extract(payload, ['suggestions']) as unknown[] | undefined) ?? []
    const accepted = (extract(payload, ['accepted']) as number | undefined) ?? suggestions.length
    const skipped = (extract(payload, ['skippedExisting']) as number | undefined) ?? 0
    const rejected = (extract(payload, ['rejected']) as unknown[] | undefined) ?? []
    const viewLink = tryString(extract(payload, ['viewLink']))
    const launchNote = trainerRecommendationLaunchNote(payload, args)
    const onLink = hooks?.onResourceLink
    const openViewLink = () => {
      const parsed = viewLink ? parseResourceLink(viewLink) : undefined
      if (parsed && onLink) onLink(parsed)
    }
    if (isInFlight && !suggestions.length) {
      return <div className="text-[11px] text-(--text-secondary)">Preparing experiments…</div>
    }
    return (
      <div className="text-xs space-y-2">
        <Row>
          <span className="font-mono text-[11px]">{accepted} accepted</span>
          {skipped ? (
            <>
              <span className="mx-1">·</span>
              <span className="font-mono text-[11px]">{skipped} already known</span>
            </>
          ) : null}
          {rejected.length ? (
            <>
              <span className="mx-1">·</span>
              <span className="font-mono text-[11px]">{rejected.length} rejected</span>
            </>
          ) : null}
        </Row>
        {launchNote ? <div role="status">{launchNote}</div> : null}
        {suggestions.length ? (
          <div className="space-y-1.5">
            {suggestions.slice(0, 12).map((s, i) => {
              const title = tryString(extract(s, ['title'])) || `experiment ${i + 1}`
              const rationale = tryString(extract(s, ['rationale'])) || ''
              const suggestionId = tryString(extract(s, ['id']))
              const target = viewLink ? parseResourceLink(viewLink) : undefined
              return (
                <div key={i} className="rounded border border-(--border) px-2 py-1.5">
                  <div className="font-medium">{title}</div>
                  {rationale ? <div className="text-(--text-secondary)">{rationale}</div> : null}
                  <div className="font-mono text-[11px] text-(--text-secondary)">
                    {summarizeExperimentSpec(extract(s, ['spec']))}
                  </div>
                  {suggestionId && !launchNote ? (
                    <TrainerSuggestionLaunch
                      suggestionId={suggestionId}
                      project={
                        tryString(extract(payload, ['recordType'])) ||
                        tryString(args.project) ||
                        undefined
                      }
                      projectId={target && 'projectId' in target ? target.projectId : undefined}
                    />
                  ) : null}
                </div>
              )
            })}
            {suggestions.length > 12 ? (
              <div className="text-[11px] text-(--text-secondary)">
                + {suggestions.length - 12} more
              </div>
            ) : null}
          </div>
        ) : null}
        {rejected.length ? (
          <div>
            <SectionTitle>Not queued</SectionTitle>
            <PreLimited
              lines={rejected.map(
                (r) =>
                  `${tryString(extract(r, ['title'])) || '—'}: ${tryString(extract(r, ['reason'])) || 'rejected'}`,
              )}
              maxLines={6}
            />
          </div>
        ) : null}
        {suggestions.length && viewLink && onLink ? (
          <button
            type="button"
            onClick={openViewLink}
            className="rounded-full border border-(--border-subtle) px-3 py-1 text-sm text-(--accent-primary) hover:bg-(--surface-muted)"
            title={viewLink}
          >
            Open in xAI → Suggested to launch
          </button>
        ) : suggestions.length ? (
          <div className="text-[11px] text-(--text-secondary)">
            Queued as ✦ AI suggestions in this project’s xAI (model-insights) tab → Suggested, where
            you can launch them.
          </div>
        ) : null}
        {!suggestions.length && !rejected.length && skipped > 0 ? (
          <div className="text-[11px] text-(--text-secondary)">
            No new experiments to queue — all {skipped} proposal{skipped === 1 ? '' : 's'} already
            exist in this project.
          </div>
        ) : null}
      </div>
    )
  }

  // Fallback: dump result (or arguments) as JSON, capped so a huge unrecognised result can't freeze the UI.
  const str = result != null ? safePreviewString(result).text : safePreviewString(args).text
  return <Code language="json" code={str} />
}

function renderSendChatMessagePreview(
  toolCall: ToolCall,
  result: unknown,
  resultType: ToolResultType | undefined,
  hooks: ToolPreviewHooks | undefined,
): ReactNode {
  const view = sendChatMessageView({
    args: toolCall?.arguments,
    result,
    ...(resultType !== undefined ? { resultType } : {}),
  })
  return (
    <SendChatMessageCard
      view={view}
      {...(hooks?.onResourceLink ? { onResourceLink: hooks.onResourceLink } : {})}
    />
  )
}

function coerceStoriesList(raw: unknown): StoryShape[] {
  const candidate =
    (extract(raw, ['stories']) as unknown[] | undefined) ||
    (extract(raw, ['items']) as unknown[] | undefined) ||
    (extract(raw, ['results']) as unknown[] | undefined) ||
    (extract(raw, ['data.stories']) as unknown[] | undefined) ||
    raw
  if (!Array.isArray(candidate)) return []
  return candidate.filter(
    (item): item is StoryShape =>
      !!item && typeof item === 'object' && typeof (item as { id?: unknown }).id === 'string',
  )
}

function safeParseJson(s: string): unknown {
  try {
    return JSON.parse(s)
  } catch {
    return undefined
  }
}
