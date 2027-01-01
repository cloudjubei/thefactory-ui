import { useState, type ReactNode } from 'react'
import {
  ActivityIndicator,
  Linking,
  Pressable,
  Text,
  useWindowDimensions,
  View,
} from 'react-native'

import {
  GROUP_REVIEW_HANDOFF_TEXT,
  GROUP_SIGN_OFF_COMPLETE_TEXT,
  GROUP_SIGN_OFF_DEFAULT_LAYOUT,
  GROUP_SIGN_OFF_LAYOUT_LABELS,
  GROUP_SIGN_OFF_LAYOUTS,
  type GroupReviewHandoffAction,
  GROUP_SIGN_OFF_SUBMITTED_DEFAULT_LAYOUT,
  GROUP_SIGN_OFF_TEXT,
  PROCESS_INTEGRATION_BRING_IN,
  groupSignOffAnswers,
  withDeployThen,
  type GroupSignOffDeploymentView,
  type GroupSignOffDeployTick,
  groupSignOffPending,
  groupSignOffRepoRowsPlace,
  requestProofChoices,
  signoffDetailsView,
  type GroupSignOffDecision,
  type GroupSignOffLayout,
  type GroupSignOffRepoRow,
  type GroupSignOffScreen,
  type GroupSignOffSubmittedLayout,
  type ParkAnswerView,
  type SignOffOutputActions,
  type SignOffOutputChipView,
  type SignOffOutputLayout,
  handoffOutputSection,
  StopDrafts,
  useStopDraftSent,
  useStopState,
} from '../../../../headless'
import { nativeRadii, nativeSpace } from '../../../../tokens/native'
import { useNativeTheme } from '../../../hooks/useNativeTheme'
import { IconCheck, IconChevronDown, IconChevronRight } from '../../../icons'
import Alert from '../../../primitives/Alert'
import { Button } from '../../../primitives/Button'
import SegmentedControl from '../../../primitives/SegmentedControl'
import TicketChip from '../../chips/TicketChip'
import ToneBadge from '../../chips/ToneBadge'
import AnswerPendingLine from '../AnswerPendingLine'
import ParkAnswers from '../ParkAnswers'
import UnsentStopWords from '../UnsentStopWords'
import ParkNoteComposer from '../ParkNoteComposer'
import RunNeedsYouCard from '../RunNeedsYouCard'
import type { StorySignoffExtraChip } from '../StorySignoffReview'
import GroupRecordingPanel, { type GroupRecordingControls } from './GroupRecordingPanel'
import type { SignOffAttachmentUpload } from '../SignOffAttachmentAdd'
import GroupMergeMyself from './GroupMergeMyself'
import GroupReviewHandoff from './GroupReviewHandoff'
import SignOffBaseNote from './SignOffBaseNote'
import SignOffOutputPanel from './SignOffOutputPanel'
import TicketPostNote from './TicketPostNote'
import SignoffDetails from './SignoffDetails'

/** What the hand-off's Add can file from the device, and whether it starts open. */
export type GroupHandoffAdd = {
  upload?: SignOffAttachmentUpload
  open?: boolean
}

export type GroupSignOffProps = {
  screen: GroupSignOffScreen
  outputs: readonly SignOffOutputChipView[]
  outputActions: SignOffOutputActions
  /** Where a file from the device is filed for the hand-off's Add, and Add open, for a showcase scene. */
  handoffAdd?: GroupHandoffAdd
  acting?: string | undefined
  actionError?: string | null
  onDecide: (decision: GroupSignOffDecision) => Promise<boolean>
  onDeliverHandoff?:
    | ((action: GroupReviewHandoffAction, link?: string) => Promise<boolean>)
    | undefined
  /** Complete, when the sign-off leads with it: merges every pull request and moves the ticket. */
  onComplete?: (deployLegIds?: readonly string[]) => Promise<boolean>
  /** Open the group's Deployments; without it the Deployment under the pull requests has no link. */
  onOpenDeployments?: () => void
  /** Hold the final steps of a Complete under way. */
  onHoldComplete?: () => Promise<boolean>
  /** Resume a held Complete. */
  onResumeComplete?: () => Promise<boolean>
  onRetry: () => Promise<boolean>
  /** Bring in what someone else pushed to a repo's branch, then try again what failed. */
  onBringInPushed?: (legId?: string) => Promise<boolean>
  /** Bring one repo's base in, by leg id; no button without it. */
  onResolveBase?: (legId: string) => Promise<boolean>
  /** The app's clipboard; without it the text stays selectable. */
  onCopy?: (text: string) => unknown
  /** Open a repo's own run. */
  onOpenRun: (runId: string, projectId: string) => void
  /** A repo's proof, with the output chips set beside its own. */
  renderEvidence: (repo: GroupSignOffRepoRow, chips: readonly StorySignoffExtraChip[]) => ReactNode
  /** Save and upload on the ticket recording. `pickVideo` is the section's picker. */
  recording?: GroupRecordingControls
  /** The demo for the recording, right below it; shown only when the sign-off asks for a recording. */
  demo?: ReactNode
  layout?: GroupSignOffLayout
  outputLayout?: SignOffOutputLayout
  submittedLayout?: GroupSignOffSubmittedLayout
  /** The ticket's update to post once every repo's pull request is open. */
  ticketUpdate?: ReactNode
  /** Under the pull requests once the run is finished: whether its tickets moved, with Retry. */
  ticketMove?: ReactNode
}

function Heading({ children }: { children: string }) {
  const { theme } = useNativeTheme()
  return (
    <Text
      style={{
        fontSize: 11,
        fontWeight: '600',
        letterSpacing: 0.6,
        textTransform: 'uppercase',
        color: theme.text.muted,
      }}
    >
      {children}
    </Text>
  )
}

/** The tick by Approve: deploy the latest build of the repos with a saved deployment, once merged. */
function DeployTick({
  tick,
  ticked,
  disabled,
  onChange,
}: {
  tick: GroupSignOffDeployTick
  ticked: boolean
  disabled: boolean
  onChange: (ticked: boolean) => void
}) {
  const { theme } = useNativeTheme()
  return (
    <View style={{ gap: 6 }}>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: ticked, disabled }}
        accessibilityLabel={tick.label}
        disabled={disabled}
        onPress={() => onChange(!ticked)}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 }}
      >
        <View
          style={{
            width: 20,
            height: 20,
            borderRadius: 4,
            borderWidth: 1.5,
            borderColor: ticked ? theme.accent.primary : theme.border.strong,
            backgroundColor: ticked ? theme.accent.primary : 'transparent',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {ticked ? <IconCheck size={14} color={theme.text.inverted} /> : null}
        </View>
        <Text style={{ fontSize: 14, fontWeight: '500', color: theme.text.primary }}>
          {tick.label}
        </Text>
      </Pressable>
      {ticked ? (
        <Text style={{ paddingLeft: 30, fontSize: 12, color: theme.text.secondary }}>
          {tick.line}
        </Text>
      ) : null}
    </View>
  )
}

/** The deploys an approval asked for, under the pull requests, with a way to the Deployments. */
function Deployment({ view, onOpen }: { view: GroupSignOffDeploymentView; onOpen?: () => void }) {
  const { theme } = useNativeTheme()
  return (
    <View accessibilityLabel={view.heading} style={{ gap: 6, marginTop: 4 }}>
      <Heading>{view.heading}</Heading>
      {view.rows.map((row) => (
        <View key={row.key} style={{ gap: 2 }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
            <ToneBadge tone={row.badge.tone} label={row.badge.label} />
            <Text style={{ flexShrink: 1, fontSize: 13, color: theme.text.primary }}>
              {row.line}
            </Text>
          </View>
          {row.reason ? (
            <Text style={{ fontSize: 13, color: theme.text.secondary }}>{row.reason}</Text>
          ) : null}
        </View>
      ))}
      {onOpen ? (
        <View style={{ alignItems: 'flex-start', minHeight: 44, justifyContent: 'center' }}>
          <Button size="sm" variant="link" onPress={onOpen}>
            {view.open}
          </Button>
        </View>
      ) : null}
    </View>
  )
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  const { theme } = useNativeTheme()
  return (
    <View
      accessibilityLabel={title}
      style={{
        gap: 10,
        padding: nativeSpace[4],
        borderWidth: 1,
        borderColor: theme.border.subtle,
        borderRadius: nativeRadii[3],
        backgroundColor: theme.surface.raised,
      }}
    >
      <Heading>{title}</Heading>
      {children}
    </View>
  )
}

function OpenLink({ label, url }: { label: string; url: string }) {
  const { theme } = useNativeTheme()
  return (
    <Pressable accessibilityRole="link" onPress={() => void Linking.openURL(url)}>
      <Text style={{ fontSize: 13, fontWeight: '500', color: theme.accent.primary }}>{label}</Text>
    </Pressable>
  )
}

function RepoFacts({
  repo,
  plain = false,
  onResolveBase,
  onBringInPushed,
}: {
  repo: GroupSignOffRepoRow
  plain?: boolean
  onResolveBase?: GroupSignOffProps['onResolveBase']
  onBringInPushed?: GroupSignOffProps['onBringInPushed']
}) {
  const { theme } = useNativeTheme()
  const facts = [repo.filesLine, repo.branchLine].filter(Boolean).join(' · ')
  return (
    <View style={{ gap: 2 }}>
      {repo.prTitle ? (
        <Text style={{ fontSize: 13, fontWeight: '500', color: theme.text.primary }}>
          {repo.prTitle}
        </Text>
      ) : null}
      {repo.line ? (
        <Text style={{ fontSize: 12.5, color: theme.text.secondary }}>{repo.line}</Text>
      ) : null}
      {repo.waitLine ? (
        <Text style={{ fontSize: 12.5, color: theme.text.secondary }}>{repo.waitLine}</Text>
      ) : null}
      {repo.unpublishedLine ? (
        <Text style={{ fontSize: 12.5, color: theme.text.secondary }}>{repo.unpublishedLine}</Text>
      ) : null}
      {facts ? <Text style={{ fontSize: 12, color: theme.text.muted }}>{facts}</Text> : null}
      {repo.link && !plain ? <OpenLink label={repo.link.label} url={repo.link.url} /> : null}
      {repo.error && !plain ? <Alert variant="error">{repo.error}</Alert> : null}
      {repo.base && !plain ? (
        <SignOffBaseNote
          view={repo.base}
          {...(onResolveBase ? { onBringIn: () => void onResolveBase(repo.legId) } : {})}
          {...(onBringInPushed ? { onBringInPushed: () => void onBringInPushed(repo.legId) } : {})}
        />
      ) : null}
    </View>
  )
}

function RepoHead({ repo }: { repo: GroupSignOffRepoRow }) {
  const { theme } = useNativeTheme()
  return (
    <View
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: nativeSpace[2],
        flexShrink: 1,
      }}
    >
      <Text
        numberOfLines={1}
        style={{ fontSize: 13.5, fontWeight: '600', color: theme.text.primary }}
      >
        {repo.name}
      </Text>
      <ToneBadge tone={repo.badge.tone} label={repo.badge.label} />
      {repo.busy ? <ActivityIndicator size="small" /> : null}
    </View>
  )
}

function RepoRows({
  repos,
  onOpenRun,
  onResolveBase,
  onBringInPushed,
}: {
  repos: readonly GroupSignOffRepoRow[]
  onOpenRun: GroupSignOffProps['onOpenRun']
  onResolveBase?: GroupSignOffProps['onResolveBase']
  onBringInPushed?: GroupSignOffProps['onBringInPushed']
}) {
  const { theme } = useNativeTheme()
  return (
    <View
      style={{
        borderWidth: 1,
        borderColor: theme.border.subtle,
        borderRadius: nativeRadii[2],
        backgroundColor: theme.surface.base,
      }}
    >
      {repos.map((repo, i) => (
        <View
          key={repo.legId}
          style={{
            gap: 4,
            padding: 10,
            borderTopWidth: i === 0 ? 0 : 1,
            borderTopColor: theme.border.subtle,
          }}
        >
          <RepoHead repo={repo} />
          <RepoFacts
            repo={repo}
            {...(onResolveBase ? { onResolveBase } : {})}
            {...(onBringInPushed ? { onBringInPushed } : {})}
          />
          {repo.ticketPost ? <TicketPostNote view={repo.ticketPost} /> : null}
          {repo.runId ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => onOpenRun(repo.runId!, repo.projectId)}
              style={{ minHeight: 32, justifyContent: 'center' }}
            >
              <Text style={{ fontSize: 13, fontWeight: '500', color: theme.text.secondary }}>
                {GROUP_SIGN_OFF_TEXT.openRun}
              </Text>
            </Pressable>
          ) : null}
        </View>
      ))}
    </View>
  )
}

function Head({ screen }: { screen: GroupSignOffScreen }) {
  const { theme } = useNativeTheme()
  return (
    <View style={{ gap: 6 }}>
      <Text style={{ fontSize: 17, fontWeight: '600', color: theme.text.primary }}>
        {screen.title}
      </Text>
      {screen.tickets.length > 0 ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {screen.tickets.map((ticket) => (
            <TicketChip key={ticket.key} view={ticket} />
          ))}
        </View>
      ) : null}
      <Text style={{ fontSize: 13, color: theme.text.secondary }}>{screen.line}</Text>
    </View>
  )
}

function GoingLive({ words }: { words: string }) {
  const { theme } = useNativeTheme()
  return (
    <View style={{ gap: 2 }}>
      <Heading>{GROUP_SIGN_OFF_TEXT.goingLive}</Heading>
      <Text style={{ fontSize: 13, color: theme.text.primary }}>{words}</Text>
    </View>
  )
}

function Decision({
  screen,
  acting,
  actionError,
  onDecide,
  onComplete,
  onDeliverHandoff,
  onCopy,
  repoRows,
  outputs,
  outputActions,
  handoffAdd,
}: Pick<
  GroupSignOffProps,
  | 'screen'
  | 'acting'
  | 'actionError'
  | 'onDecide'
  | 'onComplete'
  | 'onDeliverHandoff'
  | 'onCopy'
  | 'outputs'
  | 'outputActions'
  | 'handoffAdd'
> & {
  repoRows: ReactNode
}) {
  const { theme } = useNativeTheme()
  const [noting, setNoting] = useStopState(screen.stop, false)
  const [legId, setLegId] = useStopState(screen.stop, screen.sendBack[0]?.legId)
  const markSent = useStopDraftSent()
  const busy = acting !== undefined || screen.unsaved.length > 0
  const message = handoffOutputSection(outputs, screen.reviewHandoff?.label)
  const details = signoffDetailsView({
    outsideScope: [],
    sections: [],
    dropped: [],
    filesAndProof: false,
    ticket: screen.ticketPost?.line,
  })
  const [deployTicked, setDeployTicked] = useStopState(screen.stop, false)
  const deployLegIds = deployTicked ? screen.deployTick?.legIds : undefined
  const answers = groupSignOffAnswers(
    withDeployThen(screen.choices, deployLegIds !== undefined),
    screen.answerHolds,
  )
  const pending = groupSignOffPending(answers, acting)
  const sendBack = (request: GroupSignOffDecision) => {
    const sending = onDecide(request)
    markSent(sending)
    void sending.then((ok) => {
      if (ok) setNoting(false)
    })
  }
  const send = (answer: ParkAnswerView) => {
    if (answer.choice === 'request-changes') return setNoting(true)
    if (answer.choice === 'approve' && screen.completes && onComplete) {
      return void onComplete(deployLegIds)
    }
    void onDecide({
      choice: answer.choice as 'approve' | 'reject',
      stops: screen.stops,
      ...(answer.choice === 'approve' && deployLegIds ? { deployLegIds } : {}),
    })
  }
  return (
    <RunNeedsYouCard
      style={{ marginHorizontal: 0, marginTop: 0 }}
      tone="review"
      {...(screen.reviewHandoff?.tracking ? { label: GROUP_REVIEW_HANDOFF_TEXT.reviewStatus } : {})}
      where={<ToneBadge tone={screen.badge.tone} label={screen.badge.label} />}
    >
      <Head screen={screen} />
      {screen.reviewHandoff ? (
        <GroupReviewHandoff
          key={screen.stop}
          view={screen.reviewHandoff}
          busy={busy || noting}
          acting={acting}
          onDeliver={onDeliverHandoff}
          onCopy={onCopy}
          {...(message ? { edit: { section: message, actions: outputActions } } : {})}
          filed={screen.filed}
          {...(handoffAdd?.upload ? { upload: handoffAdd.upload } : {})}
          {...(handoffAdd?.open ? { addOpen: true } : {})}
        />
      ) : null}
      {repoRows}
      {screen.plan ? (
        <Text style={{ fontSize: 13.5, fontWeight: '500', color: theme.text.primary }}>
          {screen.plan}
        </Text>
      ) : null}
      {screen.deployTick && !noting ? (
        <DeployTick
          tick={screen.deployTick}
          ticked={deployTicked}
          disabled={busy}
          onChange={setDeployTicked}
        />
      ) : null}
      {screen.goingLive ? <GoingLive words={screen.goingLive} /> : null}
      {screen.leftForYou.clean ? (
        <Text style={{ fontSize: 13, color: theme.text.secondary }}>{screen.leftForYou.line}</Text>
      ) : (
        <Alert variant="info">{screen.leftForYou.line}</Alert>
      )}
      {screen.unsaved.length > 0 ? (
        <Alert variant="info">{GROUP_SIGN_OFF_TEXT.unsaved(screen.unsaved.join(' and '))}</Alert>
      ) : null}
      {screen.mergeMyself && onComplete ? (
        <GroupMergeMyself
          key={screen.stop}
          view={screen.mergeMyself}
          busy={busy}
          onMerge={onComplete}
        />
      ) : null}
      {screen.completeBlocked && !noting ? (
        <View style={{ gap: 8 }}>
          <Alert variant="info">{screen.completeBlocked}</Alert>
          <Button size="sm" variant="primary" disabled>
            {GROUP_SIGN_OFF_COMPLETE_TEXT.label}
          </Button>
        </View>
      ) : null}
      {pending && screen.choices.length > 0 ? <AnswerPendingLine line={pending.line} /> : null}
      {noting && screen.choices.length > 0 ? (
        <View style={{ gap: 10 }}>
          <Heading>{GROUP_SIGN_OFF_TEXT.whichRepo}</Heading>
          <SegmentedControl
            size="sm"
            ariaLabel={GROUP_SIGN_OFF_TEXT.whichRepoLabel}
            value={legId ?? ''}
            onChange={setLegId}
            options={screen.sendBack.map((r) => ({ value: r.legId, label: r.name }))}
          />
          <ParkNoteComposer
            proofChoices={requestProofChoices()}
            busy={acting === 'request-changes'}
            held={busy || !legId}
            onCancel={() => setNoting(false)}
            onSend={(note, requestedProof) => {
              if (!legId) return
              sendBack({
                choice: 'request-changes',
                stops: screen.stops,
                legId,
                ...(note ? { note } : {}),
                ...(requestedProof?.length ? { requestedProof } : {}),
              })
            }}
          />
        </View>
      ) : screen.choices.length > 0 ? (
        <ParkAnswers
          key={screen.stop}
          view={answers}
          busy={busy || Boolean(screen.reviewHandoff?.pending)}
          onSend={send}
          {...(pending?.key ? { pendingKey: pending.key } : {})}
        />
      ) : null}
      {actionError ? <Alert variant="error">{actionError}</Alert> : null}
      {details && screen.ticketPost ? (
        <SignoffDetails
          view={details}
          bodies={{ ticket: <TicketPostNote view={screen.ticketPost} /> }}
        />
      ) : null}
    </RunNeedsYouCard>
  )
}

function Submitted({
  screen,
  outputs,
  outputActions,
  acting,
  actionError,
  onRetry,
  onBringInPushed,
  onResolveBase,
  onCopy,
  onOpenRun,
  recording,
  demo,
  ticketUpdate,
  ticketMove,
  onOpenDeployments,
  submittedLayout = GROUP_SIGN_OFF_SUBMITTED_DEFAULT_LAYOUT,
}: GroupSignOffProps) {
  const { theme } = useNativeTheme()
  const bringIn = screen.canBringInPushed ? onBringInPushed : undefined
  const pullRequests = (
    <Card title={GROUP_SIGN_OFF_TEXT.pullRequests}>
      <RepoRows
        repos={screen.repos}
        onOpenRun={onOpenRun}
        {...(onResolveBase ? { onResolveBase } : {})}
        {...(onBringInPushed ? { onBringInPushed } : {})}
      />
      {screen.goingLive ? <GoingLive words={screen.goingLive} /> : null}
      {ticketMove}
      {screen.canRetry ? (
        <View style={{ gap: 6 }}>
          {bringIn ? (
            <Button
              size="sm"
              variant="primary"
              loading={acting === 'bring-in-pushed'}
              disabled={acting !== undefined}
              onPress={() => void bringIn()}
            >
              {PROCESS_INTEGRATION_BRING_IN.label}
            </Button>
          ) : null}
          <Button
            size="sm"
            variant={bringIn ? 'ghost' : 'primary'}
            loading={acting === 'retry'}
            disabled={acting !== undefined}
            onPress={() => void onRetry()}
          >
            {GROUP_SIGN_OFF_TEXT.retry}
          </Button>
          <Text style={{ fontSize: 12.5, color: theme.text.secondary }}>
            {bringIn ? PROCESS_INTEGRATION_BRING_IN.detail : GROUP_SIGN_OFF_TEXT.retryLine}
          </Text>
        </View>
      ) : null}
      {screen.deployment ? (
        <Deployment
          view={screen.deployment}
          {...(onOpenDeployments ? { onOpen: onOpenDeployments } : {})}
        />
      ) : null}
      {actionError ? <Alert variant="error">{actionError}</Alert> : null}
    </Card>
  )
  const post = outputs
    .filter((o) => !o.panel.perRepo)
    .map((output) => (
      <Card key={output.key} title={output.panel.label}>
        <SignOffOutputPanel
          view={output.panel}
          actions={outputActions}
          {...(onCopy ? { onCopy } : {})}
        />
      </Card>
    ))
  const postFirst = submittedLayout === 'post-first'
  return (
    <View style={{ gap: nativeSpace[4] }}>
      <View style={{ gap: nativeSpace[2], alignItems: 'flex-start' }}>
        <ToneBadge tone={screen.badge.tone} label={screen.badge.label} />
        <Head screen={screen} />
      </View>
      {screen.recording ? (
        <>
          <GroupRecordingPanel
            recording={screen.recording}
            {...(recording ? { controls: recording } : {})}
          />
          {demo}
        </>
      ) : null}
      {ticketUpdate}
      {postFirst ? post : pullRequests}
      {postFirst ? pullRequests : post}
    </View>
  )
}

function RepoFold({
  repo,
  open,
  onToggle,
  showsBase,
  onResolveBase,
  onBringInPushed,
  children,
}: {
  repo: GroupSignOffRepoRow
  open: boolean
  onToggle: () => void
  showsBase: boolean
  onResolveBase?: GroupSignOffProps['onResolveBase']
  onBringInPushed?: GroupSignOffProps['onBringInPushed']
  children: ReactNode
}) {
  const { theme } = useNativeTheme()
  const Chevron = open ? IconChevronDown : IconChevronRight
  return (
    <View
      style={{
        borderWidth: 1,
        borderColor: theme.border.subtle,
        borderRadius: nativeRadii[3],
        backgroundColor: theme.surface.raised,
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={onToggle}
        style={{ flexDirection: 'row', gap: nativeSpace[2], padding: nativeSpace[3] }}
      >
        <Chevron size={14} color={theme.text.muted} />
        <View style={{ flex: 1, gap: 4 }}>
          <RepoHead repo={repo} />
          <RepoFacts repo={repo} plain />
        </View>
      </Pressable>
      {repo.error ? (
        <View style={{ paddingHorizontal: nativeSpace[3], paddingBottom: nativeSpace[2] }}>
          <Alert variant="error">{repo.error}</Alert>
        </View>
      ) : null}
      {repo.base && showsBase ? (
        <View style={{ paddingHorizontal: nativeSpace[3], paddingBottom: nativeSpace[2] }}>
          <SignOffBaseNote
            view={repo.base}
            {...(onResolveBase ? { onBringIn: () => void onResolveBase(repo.legId) } : {})}
            {...(onBringInPushed
              ? { onBringInPushed: () => void onBringInPushed(repo.legId) }
              : {})}
          />
        </View>
      ) : null}
      {repo.ticketPost ? (
        <View style={{ paddingHorizontal: nativeSpace[3], paddingBottom: nativeSpace[2] }}>
          <TicketPostNote view={repo.ticketPost} />
        </View>
      ) : null}
      {open ? <View style={{ padding: nativeSpace[3], paddingTop: 0 }}>{children}</View> : null}
    </View>
  )
}

function Evidence({
  screen,
  outputs,
  outputActions,
  outputLayout,
  onCopy,
  renderEvidence,
  layout,
  showsBase,
  onResolveBase,
  onBringInPushed,
}: Pick<
  GroupSignOffProps,
  | 'screen'
  | 'outputs'
  | 'outputActions'
  | 'outputLayout'
  | 'onCopy'
  | 'renderEvidence'
  | 'onResolveBase'
  | 'onBringInPushed'
> & { layout: GroupSignOffLayout; showsBase: boolean }) {
  const { repos } = screen
  const [picked, setPicked] = useState<string | undefined>(undefined)
  const shown = repos.find((r) => r.legId === picked) ?? repos[0]
  const chips: StorySignoffExtraChip[] = outputs.map((chip) => ({
    key: chip.key,
    row: chip.row,
    content: (
      <SignOffOutputPanel
        view={chip.panel}
        actions={outputActions}
        {...(onCopy ? { onCopy } : {})}
        {...(outputLayout ? { layout: outputLayout } : {})}
      />
    ),
  }))
  if (!shown) return null
  if (layout === 'decision-first') {
    return (
      <View style={{ gap: 10 }}>
        {repos.length > 1 ? (
          <SegmentedControl
            size="sm"
            ariaLabel={GROUP_SIGN_OFF_TEXT.repos}
            value={shown.legId}
            onChange={setPicked}
            options={repos.map((r) => ({ value: r.legId, label: r.name }))}
          />
        ) : null}
        {renderEvidence(shown, chips)}
      </View>
    )
  }
  return (
    <View style={{ gap: nativeSpace[2] }}>
      {repos.map((repo) => (
        <RepoFold
          key={repo.legId}
          repo={repo}
          open={repo.legId === shown.legId}
          onToggle={() => setPicked(repo.legId)}
          showsBase={showsBase}
          {...(onResolveBase ? { onResolveBase } : {})}
          {...(onBringInPushed ? { onBringInPushed } : {})}
        >
          {repo.legId === shown.legId ? renderEvidence(repo, chips) : null}
        </RepoFold>
      ))}
    </View>
  )
}

/** Hold or Resume while a Complete is under way. */
function StandingActions({ screen, acting, onHoldComplete, onResumeComplete }: GroupSignOffProps) {
  const hold = screen.completeHold
  const onHold = hold?.action === 'resume' ? onResumeComplete : onHoldComplete
  if (hold && onHold) {
    return (
      <Button
        size="sm"
        variant="secondary"
        loading={acting === hold.action}
        disabled={acting !== undefined}
        onPress={() => void onHold()}
      >
        {hold.label}
      </Button>
    )
  }
  return null
}

/**
 * Native peer of web's `GroupSignOff`: the decision, then the ticket's recording,
 * then the shared Slack draft, then every repo's evidence. Building and ended
 * stay the short strip. Side by side is the folds on a phone.
 */
export default function GroupSignOff(props: GroupSignOffProps) {
  const { screen } = props
  return (
    <StopDrafts stop={screen.choices.length > 0 ? screen.stop : undefined}>
      <View style={{ gap: nativeSpace[3] }}>
        <UnsentStopWords />
        <GroupSignOffAt {...props} />
      </View>
    </StopDrafts>
  )
}

function GroupSignOffAt(props: GroupSignOffProps) {
  const { theme } = useNativeTheme()
  const {
    screen,
    outputs,
    outputActions,
    acting,
    actionError,
    onDecide,
    onComplete,
    onCopy,
    onOpenRun,
    renderEvidence,
    layout: fixedLayout,
    outputLayout,
    ticketUpdate,
  } = props
  const [pickedLayout, setPickedLayout] = useState(GROUP_SIGN_OFF_DEFAULT_LAYOUT)
  const layout = fixedLayout ?? pickedLayout
  const rowsPlace = groupSignOffRepoRowsPlace(screen, layout)
  const { width } = useWindowDimensions()
  const split = Boolean(screen.reviewHandoff && layout === 'side-by-side' && width >= 768)
  const evidence = (
    <View accessibilityLabel={GROUP_SIGN_OFF_TEXT.evidence} style={{ gap: nativeSpace[2] }}>
      <Heading>{GROUP_SIGN_OFF_TEXT.evidence}</Heading>
      <Evidence
        screen={screen}
        outputs={outputs}
        outputActions={outputActions}
        {...(outputLayout ? { outputLayout } : {})}
        {...(onCopy ? { onCopy } : {})}
        renderEvidence={renderEvidence}
        layout={layout}
        showsBase={rowsPlace === undefined}
        {...(props.onResolveBase ? { onResolveBase: props.onResolveBase } : {})}
        {...(props.onBringInPushed ? { onBringInPushed: props.onBringInPushed } : {})}
      />
    </View>
  )
  if (screen.phase === 'building' || screen.phase === 'completing' || screen.phase === 'ended') {
    return (
      <View
        style={{
          gap: 4,
          padding: 10,
          borderWidth: 1,
          borderColor: theme.border.subtle,
          borderRadius: nativeRadii[2],
          backgroundColor: theme.surface.raised,
        }}
      >
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          <ToneBadge tone={screen.badge.tone} label={screen.badge.label} />
          {screen.tickets.map((ticket) => (
            <TicketChip key={ticket.key} view={ticket} />
          ))}
        </View>
        <Text style={{ fontSize: 13, color: theme.text.secondary }}>{screen.line}</Text>
        <StandingActions {...props} />
        {actionError ? <Alert variant="error">{actionError}</Alert> : null}
      </View>
    )
  }
  if (screen.phase === 'submitted') {
    return (
      <View style={{ gap: nativeSpace[4] }}>
        <Submitted {...props} />
        {evidence}
      </View>
    )
  }
  const decision = (
    <Decision
      screen={screen}
      acting={acting}
      actionError={actionError ?? null}
      onDecide={onDecide}
      onDeliverHandoff={props.onDeliverHandoff}
      outputs={outputs}
      outputActions={outputActions}
      {...(props.handoffAdd ? { handoffAdd: props.handoffAdd } : {})}
      {...(onCopy ? { onCopy } : {})}
      {...(onComplete ? { onComplete } : {})}
      repoRows={
        rowsPlace === 'decision' ? (
          <RepoRows
            repos={screen.repos}
            onOpenRun={onOpenRun}
            {...(props.onResolveBase ? { onResolveBase: props.onResolveBase } : {})}
            {...(props.onBringInPushed ? { onBringInPushed: props.onBringInPushed } : {})}
          />
        ) : null
      }
    />
  )
  const repos =
    rowsPlace === 'pull-requests' ? (
      <Card title={GROUP_SIGN_OFF_TEXT.pullRequests}>
        <RepoRows
          repos={screen.repos}
          onOpenRun={onOpenRun}
          {...(props.onResolveBase ? { onResolveBase: props.onResolveBase } : {})}
          {...(props.onBringInPushed ? { onBringInPushed: props.onBringInPushed } : {})}
        />
      </Card>
    ) : null
  return (
    <View style={{ gap: nativeSpace[4] }}>
      {!fixedLayout ? (
        <SegmentedControl
          size="sm"
          ariaLabel="Board layout"
          value={layout}
          onChange={(value) => setPickedLayout(value as GroupSignOffLayout)}
          options={GROUP_SIGN_OFF_LAYOUTS.map((value) => ({
            value,
            label: GROUP_SIGN_OFF_LAYOUT_LABELS[value],
          }))}
          style={{ flexWrap: 'wrap', maxWidth: '100%' }}
        />
      ) : null}
      {split ? (
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: nativeSpace[4] }}>
          <View style={{ flex: 1, minWidth: 0 }}>{decision}</View>
          <View style={{ flex: 1, minWidth: 0 }}>{repos}</View>
        </View>
      ) : (
        <View style={{ gap: nativeSpace[4] }}>
          {decision}
          {repos}
        </View>
      )}
      {screen.recording ? (
        <GroupRecordingPanel
          recording={screen.recording}
          {...(props.recording ? { controls: props.recording } : {})}
        />
      ) : null}
      {screen.phase === 'review-handoff' ? props.demo : null}
      {ticketUpdate}
      {evidence}
    </View>
  )
}
