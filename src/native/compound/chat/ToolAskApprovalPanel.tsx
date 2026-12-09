import { useState, type ReactNode } from 'react'
import type { WorkLaunchMode } from 'thefactory-tools/types'
import { Text, View } from 'react-native'

import { Textarea } from '../../primitives/Textarea'
import RichText from '../files/RichText'
import ToolAskCard, { ToolAskScopeChoice } from './ToolAskCard'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { nativeRadii } from '../../../tokens/native'
import { useStories } from '../../../headless/contexts/StoriesContext'
import { useProjectsOptional } from '../../../headless/contexts/ProjectsContext'
import { projectRefView } from '../../../headless/utils/ownerTools'
import { grantDecideErrorMessage } from '../../../headless/utils/pendingToolGrants'
import {
  acceptRequestDecisionMetadata,
  featureQuestionAnswerMetadata,
  featureQuestionAnswerProblem,
  toolAskCardView,
  toolAskDecidedLine,
  toolAskScopeOptions,
} from '../../../headless/utils/toolAskCard'
import {
  ACCEPT_REQUEST_ASK,
  CHAT_REVIEW_ASK,
  FEATURE_QUESTION_ASK,
  TOOL_ASK_COPY,
  TOOL_ASK_PREVIEW_LINES,
} from '../../../headless/utils/toolAskCardConstants'
import type { ToolAskBody, ToolAskDecidedLine } from '../../../headless/utils/toolAskCardTypes'
import type { PendingToolGrant, PendingToolGrantDecision } from '../../../headless/utils/chatTypes'
import type { ResourceLink } from 'thefactory-tools/types'
import DesignAskBox from '../design/DesignAskBox'
import EvaluationLaunchAskBody from './EvaluationLaunchAskBody'
import MessageAskBody from './MessageAskBody'
import ChatMessagingSetting from '../settings/ChatMessagingSetting'
import { TicketStatusMoveConnected } from './TicketStatusMoveCard'
import { TicketStoryProposalConnected } from './TicketStoryProposalCard'
import DecisionNoteAskBody from './DecisionNoteAskBody'
import { decisionNoteSupersedesMetadata } from '../../../headless/utils/decisionNotes'
import { ticketMoveCallArgs } from '../../../headless/utils/ticketStatusMove'
import WorkLaunchChooser from '../WorkLaunchChooser'
import { useFeatureRequestRecord } from '../../../headless/hooks/useCrossProjectRequests'
import { featureRequestSummary } from '../../../headless/utils/featureRequestView'
import { workLaunchOptions } from '../../../headless/utils/workLaunchView'

export type ToolAskApprovalPanelProps = {
  grant: PendingToolGrant
  onDecideLater: () => void
  onDecided?: (line: ToolAskDecidedLine) => void
  /** The chat this dock is in — labels the sender on a sendChatMessage ask. */
  chatTitle?: string
  /** Route an in-app `overseer://…` link on a sendChatMessage ask. */
  onResourceLink?: (link: ResourceLink) => void
}

const MONO = { fontFamily: 'Menlo' }

function Boxed({ children, danger }: { children: ReactNode; danger?: boolean }) {
  const { theme, status } = useNativeTheme()
  return (
    <View
      style={{
        gap: 6,
        padding: 12,
        borderWidth: 1,
        borderRadius: nativeRadii[2],
        borderColor: danger ? status.blocked.softBorder : theme.border.subtle,
        backgroundColor: danger ? status.blocked.softBg : theme.surface.base,
      }}
    >
      {children}
    </View>
  )
}

function DeleteStoryBox({ storyId, featureId }: { storyId: string; featureId?: string }) {
  const { theme, status } = useNativeTheme()
  const { getStory, storyDisplayIndex, featureDisplayIndex } = useStories()
  const story = getStory(storyId)
  const feature = featureId ? story?.features.find((f) => f.id === featureId) : undefined
  const index = storyDisplayIndex(storyId)
  const number = featureId
    ? `#${index ?? '?'}.${featureDisplayIndex(storyId, featureId) ?? '?'}`
    : `#${index ?? '?'}`
  const title = featureId ? (feature?.title ?? featureId) : (story?.title ?? storyId)
  return (
    <Boxed danger>
      <Text style={{ fontSize: 14, fontWeight: '600', color: theme.text.primary }}>
        {`${number} · ${title}`}
      </Text>
      {!featureId && story ? (
        <Text style={{ fontSize: 12.5, color: theme.text.secondary }}>
          {`${story.features.length} ${story.features.length === 1 ? 'feature' : 'features'}`}
        </Text>
      ) : null}
      <Text style={{ fontSize: 12.5, fontWeight: '600', color: status.blocked.softFg }}>
        {featureId ? TOOL_ASK_COPY.featureGoes : TOOL_ASK_COPY.storyGoes}
      </Text>
    </Boxed>
  )
}

function NewFilePreview({ body }: { body: Extract<ToolAskBody, { kind: 'write' }> }) {
  const { theme, status } = useNativeTheme()
  const lines = body.content.split('\n')
  const shown = lines.slice(0, TOOL_ASK_PREVIEW_LINES)
  return (
    <View style={{ gap: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <Text style={[{ fontSize: 12.5, color: theme.text.primary }, MONO]}>{body.path}</Text>
        <Text style={{ fontSize: 12.5, fontWeight: '600', color: status.done.softFg }}>
          {TOOL_ASK_COPY.lines(body.lines)}
        </Text>
        <Text style={{ fontSize: 12.5, color: theme.text.muted }}>{TOOL_ASK_COPY.newFile}</Text>
      </View>
      <Boxed>
        <Text style={[{ fontSize: 12, color: status.done.softFg }, MONO]}>
          {shown.map((line) => `+ ${line}`).join('\n')}
          {lines.length > shown.length
            ? `\n${TOOL_ASK_COPY.more(lines.length - shown.length)}`
            : ''}
        </Text>
      </Boxed>
    </View>
  )
}

/** A decision on the chat's open changes — or closing them as already on their base: the branch, where it goes or how it stands, and its files. */
function ReviewBox({ body }: { body: Extract<ToolAskBody, { kind: 'review' }> }) {
  const { theme } = useNativeTheme()
  const more = body.fileCount - body.files.length
  const chip = [
    {
      fontSize: 12.5,
      color: theme.text.primary,
      borderWidth: 1,
      borderColor: theme.border.default,
      borderRadius: nativeRadii[1],
      paddingHorizontal: 6,
      paddingVertical: 2,
    },
    MONO,
  ]
  return (
    <Boxed>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <Text style={chip}>{body.branch}</Text>
        {body.target ? (
          <>
            <Text style={{ fontSize: 12.5, color: theme.text.muted }}>{CHAT_REVIEW_ASK.into}</Text>
            <Text style={chip}>{body.target}</Text>
          </>
        ) : null}
        <Text style={{ fontSize: 12.5, color: theme.text.secondary }}>
          {CHAT_REVIEW_ASK.files(body.fileCount)}
        </Text>
      </View>
      {body.note ? (
        <Text style={{ fontSize: 12.5, color: theme.text.primary }}>{body.note}</Text>
      ) : null}
      {body.files.map((file) => (
        <Text
          key={file}
          numberOfLines={1}
          style={[{ fontSize: 12, color: theme.text.secondary }, MONO]}
        >
          {file}
        </Text>
      ))}
      {more > 0 ? (
        <Text style={{ fontSize: 12, color: theme.text.muted }}>
          {CHAT_REVIEW_ASK.moreFiles(more)}
        </Text>
      ) : null}
    </Boxed>
  )
}

/** An answer to a feature's question: the question as the run asked it, and the answer to send. */
function QuestionBox({
  body,
  answer,
  onAnswer,
  disabled,
}: {
  body: Extract<ToolAskBody, { kind: 'question' }>
  answer: string
  onAnswer: (next: string) => void
  disabled: boolean
}) {
  const { theme } = useNativeTheme()
  return (
    <View style={{ gap: 8 }}>
      <Boxed>
        <RichText text={body.question} textColor={theme.text.primary} />
        {body.featureTitle ? (
          <Text style={{ fontSize: 12, color: theme.text.secondary }}>
            {FEATURE_QUESTION_ASK.on(body.featureTitle)}
          </Text>
        ) : null}
      </Boxed>
      <Text style={{ fontSize: 12, fontWeight: '500', color: theme.text.secondary }}>
        {FEATURE_QUESTION_ASK.answer}
      </Text>
      <Textarea
        rows={3}
        value={answer}
        disabled={disabled}
        onChangeText={onAnswer}
        accessibilityLabel={FEATURE_QUESTION_ASK.answer}
      />
    </View>
  )
}

/** Native peer of web's `AcceptRequestBox`: the request, and the way its work starts. */
function AcceptRequestBox({
  requestId,
  mode,
  onMode,
  disabled,
}: {
  requestId: string
  mode: WorkLaunchMode
  onMode: (next: WorkLaunchMode) => void
  disabled: boolean
}) {
  const { theme } = useNativeTheme()
  const request = useFeatureRequestRecord(requestId)
  const summary = request ? featureRequestSummary(request) : ''
  const allProjects = useProjectsOptional()?.allProjects
  const fromName = (projectId: string) => {
    const ref = projectRefView(projectId, allProjects)
    return ref.tools ? ref.label : projectId
  }
  return (
    <View style={{ gap: 8 }}>
      <Boxed>
        <Text style={{ fontSize: 13.5, fontWeight: '600', color: theme.text.primary }}>
          {request?.title ?? requestId}
        </Text>
        {request?.requestedBy.fromProjectId ? (
          <Text style={{ fontSize: 12, color: theme.text.secondary }}>
            {`From ${fromName(request.requestedBy.fromProjectId)}`}
          </Text>
        ) : null}
        {summary ? (
          <Text style={{ fontSize: 12.5, color: theme.text.secondary }}>{summary}</Text>
        ) : null}
      </Boxed>
      <Text style={{ fontSize: 12, fontWeight: '500', color: theme.text.secondary }}>
        {ACCEPT_REQUEST_ASK.how}
      </Text>
      <WorkLaunchChooser
        options={workLaunchOptions({ workLaunchMode: mode })}
        onChoose={onMode}
        busy={disabled}
      />
    </View>
  )
}

/**
 * Native peer of
 * [web's `ToolAskApprovalPanel`](../../../web/compound/chat/ToolAskApprovalPanel.tsx).
 */
export default function ToolAskApprovalPanel({
  grant,
  onDecideLater,
  onDecided,
  chatTitle,
  onResourceLink,
}: ToolAskApprovalPanelProps) {
  const { theme, status } = useNativeTheme()
  const view = toolAskCardView(grant)
  const scopes = toolAskScopeOptions(
    grant.alwaysAllowScopes ?? [],
    grant.label,
    grant.grantCovers ?? 'exact-call',
    grant.trustableSite,
  )
  const [scope, setScope] = useState<PendingToolGrantDecision>('once')
  const startAwait = view.body.kind === 'message' ? view.body.awaitReply : false
  const [awaitReply, setAwaitReply] = useState(startAwait)
  const [answer, setAnswer] = useState(view.body.kind === 'question' ? view.body.answer : '')
  const [acceptMode, setAcceptMode] = useState<WorkLaunchMode>(
    view.body.kind === 'accept-request' ? (view.body.mode ?? 'process') : 'process',
  )
  const [kept, setKept] = useState<ReadonlySet<string>>(
    () => new Set(view.body.kind === 'decision-note' ? view.body.supersedes : []),
  )
  const toggleKept = (target: string) =>
    setKept((prev) => {
      const next = new Set(prev)
      if (next.has(target)) next.delete(target)
      else next.add(target)
      return next
    })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const decide = (decision: PendingToolGrantDecision) => {
    setBusy(true)
    setError(null)
    const metadata =
      decision === 'deny'
        ? undefined
        : view.body.kind === 'message' && awaitReply !== startAwait
          ? { args: { awaitReply } }
          : view.body.kind === 'question'
            ? featureQuestionAnswerMetadata(view.body, answer)
            : view.body.kind === 'accept-request'
              ? acceptRequestDecisionMetadata(acceptMode)
              : view.body.kind === 'decision-note'
                ? decisionNoteSupersedesMetadata(view.body.supersedes, kept)
                : undefined
    grant
      .decide(decision, metadata)
      .then(() => onDecided?.(toolAskDecidedLine(view, decision)))
      .catch((err: unknown) => {
        setBusy(false)
        setError(grantDecideErrorMessage(err))
      })
  }

  const body = view.body
  const problem = body.kind === 'question' ? featureQuestionAnswerProblem(answer) : undefined
  return (
    <View style={{ margin: 12 }}>
      <ToolAskCard
        view={view}
        busy={busy}
        error={error}
        {...(problem ? { problem } : {})}
        onApprove={() => decide(scope)}
        onDeny={() => decide('deny')}
        onLater={onDecideLater}
      >
        {body.kind === 'package' ? (
          <Boxed>
            <Text style={{ fontSize: 11, fontWeight: '700', color: status.stuck.softFg }}>
              {body.ecosystem}
            </Text>
            <Text style={[{ fontSize: 13.5, fontWeight: '600', color: theme.text.primary }, MONO]}>
              {`${body.name}${body.version ? `@${body.version}` : ''}`}
            </Text>
          </Boxed>
        ) : body.kind === 'network' || body.kind === 'fetch' ? (
          <Boxed>
            <Text style={[{ fontSize: 13, color: theme.text.primary }, MONO]}>
              {body.kind === 'network' ? body.host : body.url}
            </Text>
          </Boxed>
        ) : body.kind === 'message' ? (
          <View style={{ gap: 12 }}>
            <MessageAskBody
              body={body}
              {...(chatTitle ? { sourceChatTitle: chatTitle } : {})}
              awaitReply={awaitReply}
              onAwaitReply={setAwaitReply}
              busy={busy}
              {...(onResourceLink ? { onResourceLink } : {})}
            />
            <ChatMessagingSetting disabled={busy} />
          </View>
        ) : body.kind === 'write' ? (
          <NewFilePreview body={body} />
        ) : body.kind === 'delete-story' ? (
          <DeleteStoryBox
            storyId={body.storyId}
            {...(body.featureId ? { featureId: body.featureId } : {})}
          />
        ) : body.kind === 'delete' ? (
          <Boxed danger>
            <Text style={{ fontSize: 13, fontWeight: '600', color: status.blocked.softFg }}>
              {body.what}
            </Text>
            {(body.items ?? []).map((item) => (
              <Text
                key={item}
                style={[{ marginTop: 4, fontSize: 12, color: status.blocked.softFg }, MONO]}
              >
                {item}
              </Text>
            ))}
          </Boxed>
        ) : body.kind === 'review' ? (
          <ReviewBox body={body} />
        ) : body.kind === 'question' ? (
          <QuestionBox body={body} answer={answer} onAnswer={setAnswer} disabled={busy} />
        ) : body.kind === 'accept-request' ? (
          <AcceptRequestBox
            requestId={body.requestId}
            mode={acceptMode}
            onMode={setAcceptMode}
            disabled={busy}
          />
        ) : body.kind === 'design' ? (
          <DesignAskBox
            {...(body.projectId ? { projectId: body.projectId } : {})}
            entries={body.entries}
            newScreens={body.newScreens}
            {...(body.cases ? { cases: body.cases } : {})}
          />
        ) : body.kind === 'evaluation-launch' ? (
          <EvaluationLaunchAskBody body={body} />
        ) : body.kind === 'ticket-move' ? (
          <Boxed>
            <TicketStatusMoveConnected
              provider={body.provider}
              args={ticketMoveCallArgs(body.provider, {
                key: body.ticketKey,
                ...(body.target ? { target: body.target } : {}),
                ...(body.comment ? { comment: body.comment } : {}),
              })}
              resultType="require_confirmation"
              actionId={grant.id}
            />
          </Boxed>
        ) : body.kind === 'decision-note' ? (
          <DecisionNoteAskBody body={body} kept={kept} onToggle={toggleKept} disabled={busy} />
        ) : body.kind === 'ticket-story' ? (
          <Boxed>
            <TicketStoryProposalConnected args={body.proposal} resultType="require_confirmation" />
          </Boxed>
        ) : body.kind === 'references' ? (
          <Boxed>
            <RichText text={body.text} textColor={theme.text.secondary} fontSize={13} />
          </Boxed>
        ) : body.kind === 'host-check-consent' ? (
          <View style={{ gap: 8 }}>
            <Text style={{ fontSize: 13, color: theme.text.secondary }}>{body.lead}</Text>
            <Boxed>
              {body.commands.map((command) => (
                <Text
                  key={command}
                  selectable
                  style={[{ fontSize: 12, color: theme.text.primary }, MONO]}
                >
                  {command}
                </Text>
              ))}
            </Boxed>
          </View>
        ) : body.kind === 'details' && body.text ? (
          <Boxed>
            <Text selectable style={[{ fontSize: 12, color: theme.text.secondary }, MONO]}>
              {body.text}
            </Text>
          </Boxed>
        ) : null}
        <ToolAskScopeChoice options={scopes} value={scope} onChange={setScope} disabled={busy} />
      </ToolAskCard>
    </View>
  )
}
