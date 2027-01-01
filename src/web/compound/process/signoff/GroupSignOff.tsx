import { useState, type ReactNode } from 'react'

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
  groupSignOffPending,
  withDeployThen,
  type GroupSignOffDeploymentView,
  type GroupSignOffDeployTick,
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
  type SignOffFilePlace,
  type UseSignOffFiles,
  StopDrafts,
  useStopDraftSent,
  useStopState,
} from '../../../../headless'
import { IconChevronRight } from '../../../icons'
import Alert from '../../../primitives/Alert'
import { Button } from '../../../primitives/Button'
import SegmentedControl from '../../../primitives/SegmentedControl'
import Spinner from '../../../primitives/Spinner'
import TicketChip from '../../chips/TicketChip'
import ToneBadge from '../../chips/ToneBadge'
import AnswerPendingLine from '../AnswerPendingLine'
import ParkAnswers from '../ParkAnswers'
import UnsentStopWords from '../UnsentStopWords'
import ParkNoteComposer from '../ParkNoteComposer'
import RunNeedsYouCard from '../RunNeedsYouCard'
import type { StorySignoffExtraChip } from '../StorySignoffReview'
import GroupRecordingPanel, { type GroupRecordingControls } from './GroupRecordingPanel'
import GroupMergeMyself from './GroupMergeMyself'
import GroupReviewHandoff from './GroupReviewHandoff'
import SignOffBaseNote from './SignOffBaseNote'
import SignOffOutputPanel from './SignOffOutputPanel'
import TicketPostNote, { type TicketPostNoteProps } from './TicketPostNote'
import SignoffDetails from './SignoffDetails'

/** What the hand-off's Add can file from the person's disk, and whether it starts open. */
export type GroupHandoffAdd = {
  upload?: { places: readonly SignOffFilePlace[]; files: UseSignOffFiles }
  open?: boolean
}

export type GroupSignOffProps = {
  screen: GroupSignOffScreen
  outputs: readonly SignOffOutputChipView[]
  outputActions: SignOffOutputActions
  /** Where a file from the person's disk is filed for the hand-off's Add, and Add open, for a showcase scene. */
  handoffAdd?: GroupHandoffAdd
  acting?: string | undefined
  actionError?: string | null
  onDecide: (decision: GroupSignOffDecision) => Promise<boolean>
  onDeliverHandoff?:
    | ((action: GroupReviewHandoffAction, link?: string) => Promise<boolean>)
    | undefined
  /** Complete, when the sign-off leads with it: merges every pull request and moves the ticket, then deploys `deployLegIds`. */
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
  /** Open a repo's own run. */
  onOpenRun: (runId: string, projectId: string) => void
  /** A repo's proof, with the output chips set beside its own. */
  renderEvidence: (repo: GroupSignOffRepoRow, chips: readonly StorySignoffExtraChip[]) => ReactNode
  /** Save and upload on the ticket recording. Absent, the fields still show when editable. */
  recording?: GroupRecordingControls
  /** The demo for the recording, right below it; shown only when the sign-off asks for a recording. */
  demo?: ReactNode
  layout?: GroupSignOffLayout
  outputLayout?: SignOffOutputLayout
  submittedLayout?: GroupSignOffSubmittedLayout
  /** Open on Request changes — for a fixed showcase state. */
  requesting?: boolean
  /** How the note of what would post is drawn — for a fixed showcase state. */
  ticketPost?: Pick<TicketPostNoteProps, 'layout' | 'startOpen'>
  /** The ticket's update to post once every repo's pull request is open. */
  ticketUpdate?: ReactNode
  /** Under the pull requests once the run is finished: whether its tickets moved, with Retry. */
  ticketMove?: ReactNode
}

function Heading({ children }: { children: string }) {
  return (
    <span className="text-[10.5px] font-semibold uppercase tracking-wider text-(--text-muted)">
      {children}
    </span>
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
  return (
    <div className="flex flex-col gap-2">
      <label className="flex w-fit cursor-pointer items-center gap-2 text-[13.5px] font-medium text-(--text-primary)">
        <input
          type="checkbox"
          className="size-4 shrink-0 accent-(--accent-primary)"
          checked={ticked}
          disabled={disabled}
          onChange={(e) => onChange(e.target.checked)}
        />
        {tick.label}
      </label>
      {ticked ? (
        <span className="pl-6 text-[12px] text-(--text-secondary)">{tick.line}</span>
      ) : null}
    </div>
  )
}

/** The deploys an approval asked for, under the pull requests, with a way to the Deployments. */
function Deployment({ view, onOpen }: { view: GroupSignOffDeploymentView; onOpen?: () => void }) {
  return (
    <section aria-label={view.heading} className="flex min-w-0 flex-col gap-1.5">
      <Heading>{view.heading}</Heading>
      {view.rows.map((row, index) => (
        <div key={row.key} className="flex min-w-0 flex-col gap-0.5">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <ToneBadge tone={row.badge.tone}>{row.badge.label}</ToneBadge>
            <span className="min-w-0 text-[12.5px] text-(--text-primary)">{row.line}</span>
            {onOpen && index === 0 ? (
              <Button size="sm" variant="link" onClick={onOpen}>
                {view.open}
              </Button>
            ) : null}
          </div>
          {row.reason ? (
            <span className="text-[12px] text-(--text-secondary)">{row.reason}</span>
          ) : null}
        </div>
      ))}
    </section>
  )
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section
      aria-label={title}
      className="flex min-w-0 flex-col gap-2.5 rounded-xl border border-(--border-subtle) bg-(--surface-raised) px-4 py-3.5 sm:px-5"
    >
      <Heading>{title}</Heading>
      {children}
    </section>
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
  return (
    <div className="flex min-w-0 flex-col gap-0.5 text-[12px] text-(--text-secondary)">
      {repo.prTitle ? (
        <span className="wrap-break-word font-medium text-(--text-primary)">{repo.prTitle}</span>
      ) : null}
      {repo.line ? <span className="wrap-break-word">{repo.line}</span> : null}
      {repo.waitLine ? (
        <span className="wrap-break-word" style={{ color: 'var(--status-queued-soft-fg)' }}>
          {repo.waitLine}
        </span>
      ) : null}
      {repo.unpublishedLine ? (
        <span className="wrap-break-word" style={{ color: 'var(--status-review-soft-fg)' }}>
          {repo.unpublishedLine}
        </span>
      ) : null}
      {repo.filesLine || repo.branchLine ? (
        <span className="wrap-anywhere text-(--text-muted)">
          {[repo.filesLine, repo.branchLine].filter(Boolean).join(' · ')}
        </span>
      ) : null}
      {repo.link && !plain ? (
        <a
          href={repo.link.url}
          target="_blank"
          rel="noreferrer noopener"
          className="w-fit font-medium text-(--accent-primary) hover:underline"
        >
          {repo.link.label}
        </a>
      ) : null}
      {repo.error && !plain ? <Alert variant="error">{repo.error}</Alert> : null}
      {repo.base && !plain ? (
        <SignOffBaseNote
          view={repo.base}
          {...(onResolveBase ? { onBringIn: () => void onResolveBase(repo.legId) } : {})}
          {...(onBringInPushed ? { onBringInPushed: () => void onBringInPushed(repo.legId) } : {})}
        />
      ) : null}
    </div>
  )
}

function RepoHead({ repo }: { repo: GroupSignOffRepoRow }) {
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-2">
      <span className="min-w-0 truncate text-[13px] font-semibold text-(--text-primary)">
        {repo.name}
      </span>
      <ToneBadge tone={repo.badge.tone}>{repo.badge.label}</ToneBadge>
      {repo.busy ? <Spinner size={12} /> : null}
    </div>
  )
}

function RepoRows({
  repos,
  onOpenRun,
  onResolveBase,
  onBringInPushed,
  ticketPost,
}: {
  repos: readonly GroupSignOffRepoRow[]
  onOpenRun: GroupSignOffProps['onOpenRun']
  onResolveBase?: GroupSignOffProps['onResolveBase']
  onBringInPushed?: GroupSignOffProps['onBringInPushed']
  ticketPost?: GroupSignOffProps['ticketPost']
}) {
  return (
    <div className="flex flex-col divide-y divide-(--border-subtle) rounded-lg border border-(--border-subtle) bg-(--surface-base)">
      {repos.map((repo) => (
        <div key={repo.legId} className="flex min-w-0 flex-col gap-1 px-3 py-2.5">
          <div className="flex items-center gap-2">
            <RepoHead repo={repo} />
            {repo.runId ? (
              <button
                type="button"
                className="ml-auto shrink-0 text-[12px] font-medium text-(--text-secondary) hover:text-(--text-primary) hover:underline"
                onClick={() => onOpenRun(repo.runId!, repo.projectId)}
              >
                {GROUP_SIGN_OFF_TEXT.openRun}
              </button>
            ) : null}
          </div>
          <RepoFacts
            repo={repo}
            {...(onResolveBase ? { onResolveBase } : {})}
            {...(onBringInPushed ? { onBringInPushed } : {})}
          />
          {repo.ticketPost ? <TicketPostNote view={repo.ticketPost} {...ticketPost} /> : null}
        </div>
      ))}
    </div>
  )
}

function Head({ screen }: { screen: GroupSignOffScreen }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <div className="flex flex-wrap items-center gap-2">
        <span className="min-w-0 text-[17px] font-semibold leading-snug text-(--text-primary)">
          {screen.title}
        </span>
        {screen.tickets.map((ticket) => (
          <TicketChip key={ticket.key} view={ticket} />
        ))}
      </div>
      <span className="text-[12.5px] text-(--text-secondary)">{screen.line}</span>
    </div>
  )
}

function GoingLive({ words }: { words: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <Heading>{GROUP_SIGN_OFF_TEXT.goingLive}</Heading>
      <span className="text-[12.5px] text-(--text-primary)">{words}</span>
    </div>
  )
}

function RequestChanges({
  repos,
  busy,
  sending,
  requestedLeg,
  onPick,
  onSend,
  onCancel,
}: {
  repos: readonly GroupSignOffRepoRow[]
  busy: boolean
  /** This request is the one on its way. */
  sending: boolean
  requestedLeg: string | undefined
  onPick: (legId: string) => void
  onSend: Parameters<typeof ParkNoteComposer>[0]['onSend']
  onCancel: () => void
}) {
  return (
    <div className="flex flex-col gap-2.5">
      <Heading>{GROUP_SIGN_OFF_TEXT.whichRepo}</Heading>
      <SegmentedControl
        size="sm"
        ariaLabel={GROUP_SIGN_OFF_TEXT.whichRepoLabel}
        value={requestedLeg ?? ''}
        onChange={onPick}
        options={repos.map((r) => ({ value: r.legId, label: r.name }))}
        className="w-fit max-w-full"
      />
      <fieldset disabled={busy || !requestedLeg} className="m-0 min-w-0 border-0 p-0">
        <ParkNoteComposer
          proofChoices={requestProofChoices()}
          busy={sending}
          held={busy || !requestedLeg}
          onSend={onSend}
          onCancel={onCancel}
        />
      </fieldset>
    </div>
  )
}

function Decision({
  screen,
  acting,
  actionError,
  onDecide,
  onComplete,
  onDeliverHandoff,
  repoRows,
  requesting,
  ticketPost,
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
  | 'requesting'
  | 'ticketPost'
  | 'outputs'
  | 'outputActions'
  | 'handoffAdd'
> & {
  repoRows: ReactNode
}) {
  const [noting, setNoting] = useStopState(screen.stop, requesting === true)
  const [legId, setLegId] = useStopState(screen.stop, screen.sendBack[0]?.legId)
  const markSent = useStopDraftSent()
  const busy = acting !== undefined || screen.unsaved.length > 0
  const [deployTicked, setDeployTicked] = useStopState(screen.stop, false)
  const deployLegIds = deployTicked ? screen.deployTick?.legIds : undefined
  const answers = groupSignOffAnswers(
    withDeployThen(screen.choices, deployLegIds !== undefined),
    screen.answerHolds,
  )
  const pending = groupSignOffPending(answers, acting)
  const message = handoffOutputSection(outputs, screen.reviewHandoff?.label)
  const details = signoffDetailsView({
    outsideScope: [],
    sections: [],
    dropped: [],
    filesAndProof: false,
    ticket: screen.ticketPost?.line,
  })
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
      className=""
      tone="review"
      {...(screen.reviewHandoff?.tracking ? { label: GROUP_REVIEW_HANDOFF_TEXT.reviewStatus } : {})}
      where={<ToneBadge tone={screen.badge.tone}>{screen.badge.label}</ToneBadge>}
    >
      <Head screen={screen} />
      {screen.reviewHandoff ? (
        <GroupReviewHandoff
          key={screen.stop}
          view={screen.reviewHandoff}
          busy={busy || noting}
          acting={acting}
          onDeliver={onDeliverHandoff}
          {...(message ? { edit: { section: message, actions: outputActions } } : {})}
          filed={screen.filed}
          {...(handoffAdd?.upload ? { upload: handoffAdd.upload } : {})}
          {...(handoffAdd?.open ? { addOpen: true } : {})}
        />
      ) : null}
      {repoRows}
      {screen.plan ? (
        <span className="text-[13px] font-medium text-(--text-primary)">{screen.plan}</span>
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
        <span className="text-[12.5px] text-(--text-secondary)">{screen.leftForYou.line}</span>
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
        <div className="flex flex-col gap-2">
          <Alert variant="info">{screen.completeBlocked}</Alert>
          <Button size="sm" variant="primary" className="w-fit" disabled>
            {GROUP_SIGN_OFF_COMPLETE_TEXT.label}
          </Button>
        </div>
      ) : null}
      {pending && screen.choices.length > 0 ? <AnswerPendingLine line={pending.line} /> : null}
      {noting && screen.choices.length > 0 ? (
        <RequestChanges
          repos={screen.sendBack}
          busy={busy}
          sending={acting === 'request-changes'}
          requestedLeg={legId}
          onPick={setLegId}
          onCancel={() => setNoting(false)}
          onSend={(note, requestedProof) =>
            sendBack({
              choice: 'request-changes',
              stops: screen.stops,
              ...(legId ? { legId } : {}),
              ...(note ? { note } : {}),
              ...(requestedProof?.length ? { requestedProof } : {}),
            })
          }
        />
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
          bodies={{ ticket: <TicketPostNote view={screen.ticketPost} {...ticketPost} /> }}
          {...(ticketPost?.startOpen ? { startOpen: ['ticket'] as const } : {})}
        />
      ) : null}
    </RunNeedsYouCard>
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
        className="w-fit"
        loading={acting === hold.action}
        disabled={acting !== undefined}
        onClick={() => void onHold()}
      >
        {hold.label}
      </Button>
    )
  }
  return null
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
  onOpenRun,
  recording,
  demo,
  ticketUpdate,
  ticketMove,
  onOpenDeployments,
  submittedLayout = GROUP_SIGN_OFF_SUBMITTED_DEFAULT_LAYOUT,
}: GroupSignOffProps) {
  const posts = outputs.filter((o) => !o.panel.perRepo)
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
        <div className="flex flex-wrap items-center gap-2">
          {bringIn ? (
            <Button
              size="sm"
              variant="primary"
              loading={acting === 'bring-in-pushed'}
              disabled={acting !== undefined}
              onClick={() => void bringIn()}
            >
              {PROCESS_INTEGRATION_BRING_IN.label}
            </Button>
          ) : null}
          <Button
            size="sm"
            variant={bringIn ? 'ghost' : 'primary'}
            loading={acting === 'retry'}
            disabled={acting !== undefined}
            onClick={() => void onRetry()}
          >
            {GROUP_SIGN_OFF_TEXT.retry}
          </Button>
          <span className="text-[12px] text-(--text-secondary)">
            {bringIn ? PROCESS_INTEGRATION_BRING_IN.detail : GROUP_SIGN_OFF_TEXT.retryLine}
          </span>
        </div>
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
  const post = posts.map((output) => (
    <Card key={output.key} title={output.panel.label}>
      <SignOffOutputPanel view={output.panel} actions={outputActions} flush />
    </Card>
  ))
  const head = (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <ToneBadge tone={screen.badge.tone}>{screen.badge.label}</ToneBadge>
      </div>
      <Head screen={screen} />
    </div>
  )
  const recordingArea = screen.recording ? (
    <>
      <GroupRecordingPanel
        recording={screen.recording}
        {...(recording ? { controls: recording } : {})}
      />
      {demo}
    </>
  ) : null
  if (submittedLayout === 'columns') {
    return (
      <div className="flex flex-col gap-4">
        {head}
        {recordingArea}
        {ticketUpdate}
        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-4">{pullRequests}</div>
          <div className="flex min-w-0 flex-col gap-4">{post}</div>
        </div>
      </div>
    )
  }
  return (
    <div className="flex flex-col gap-4">
      {head}
      {recordingArea}
      {ticketUpdate}
      {submittedLayout === 'post-first' ? post : pullRequests}
      {submittedLayout === 'post-first' ? pullRequests : post}
    </div>
  )
}

function RepoFold({
  repo,
  open,
  onToggle,
  showsBase,
  onResolveBase,
  onBringInPushed,
  ticketPost,
  children,
}: {
  repo: GroupSignOffRepoRow
  open: boolean
  onToggle: () => void
  showsBase: boolean
  onResolveBase?: GroupSignOffProps['onResolveBase']
  onBringInPushed?: GroupSignOffProps['onBringInPushed']
  ticketPost?: Pick<TicketPostNoteProps, 'layout' | 'startOpen'> | undefined
  children: ReactNode
}) {
  return (
    <div className="rounded-xl border border-(--border-subtle) bg-(--surface-raised)">
      <button
        type="button"
        aria-expanded={open}
        onClick={onToggle}
        className="flex w-full min-w-0 items-start gap-2 px-4 py-3 text-left hover:bg-(--surface-hover) focus-visible:outline-2 focus-visible:outline-(--focus-ring)"
      >
        <IconChevronRight
          className={`mt-1 size-3 shrink-0 text-(--text-muted) transition-transform ${open ? 'rotate-90' : ''}`}
        />
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <RepoHead repo={repo} />
          <RepoFacts repo={repo} plain />
        </span>
      </button>
      {repo.error ? (
        <div className="px-4 pb-3">
          <Alert variant="error">{repo.error}</Alert>
        </div>
      ) : null}
      {repo.base && showsBase ? (
        <div className="px-4 pb-3">
          <SignOffBaseNote
            view={repo.base}
            {...(onResolveBase ? { onBringIn: () => void onResolveBase(repo.legId) } : {})}
            {...(onBringInPushed
              ? { onBringInPushed: () => void onBringInPushed(repo.legId) }
              : {})}
          />
        </div>
      ) : null}
      {repo.ticketPost ? (
        <div className="px-4 pb-3">
          <TicketPostNote view={repo.ticketPost} {...ticketPost} />
        </div>
      ) : null}
      {open ? <div className="px-4 pb-4">{children}</div> : null}
    </div>
  )
}

function EvidenceHeading({ children }: { children: ReactNode }) {
  return (
    <section aria-label={GROUP_SIGN_OFF_TEXT.evidence} className="flex min-w-0 flex-col gap-2">
      <Heading>{GROUP_SIGN_OFF_TEXT.evidence}</Heading>
      {children}
    </section>
  )
}

function Evidence({
  screen,
  outputs,
  outputActions,
  outputLayout,
  renderEvidence,
  layout,
  showsBase,
  ticketPost,
  onResolveBase,
  onBringInPushed,
}: Pick<
  GroupSignOffProps,
  | 'screen'
  | 'outputs'
  | 'outputActions'
  | 'outputLayout'
  | 'renderEvidence'
  | 'ticketPost'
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
        {...(outputLayout ? { layout: outputLayout } : {})}
      />
    ),
  }))
  if (!shown) return null
  if (layout === 'repo-folds') {
    return (
      <div className="flex flex-col gap-2">
        {repos.map((repo) => (
          <RepoFold
            key={repo.legId}
            repo={repo}
            open={repo.legId === shown.legId}
            onToggle={() => setPicked(repo.legId)}
            showsBase={showsBase}
            {...(onResolveBase ? { onResolveBase } : {})}
            {...(onBringInPushed ? { onBringInPushed } : {})}
            ticketPost={ticketPost}
          >
            {repo.legId === shown.legId ? renderEvidence(repo, chips) : null}
          </RepoFold>
        ))}
      </div>
    )
  }
  if (layout === 'side-by-side') {
    return (
      <div className="grid grid-cols-1 items-start gap-3 md:grid-cols-[260px_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-2">
          <div
            className="flex flex-col gap-1.5"
            role="tablist"
            aria-label={GROUP_SIGN_OFF_TEXT.repos}
          >
            {repos.map((repo) => (
              <button
                key={repo.legId}
                type="button"
                role="tab"
                aria-selected={repo.legId === shown.legId}
                onClick={() => setPicked(repo.legId)}
                className={`flex min-w-0 flex-col gap-1 rounded-lg border px-3 py-2 text-left hover:bg-(--surface-hover) ${
                  repo.legId === shown.legId
                    ? 'border-(--accent-primary)/60 bg-(--surface-raised)'
                    : 'border-(--border-subtle) bg-(--surface-base)'
                }`}
              >
                <RepoHead repo={repo} />
                {repo.line ? (
                  <span className="text-[11.5px] text-(--text-secondary)">{repo.line}</span>
                ) : null}
              </button>
            ))}
          </div>
          {shown.base && showsBase ? (
            <SignOffBaseNote
              view={shown.base}
              {...(onResolveBase ? { onBringIn: () => void onResolveBase(shown.legId) } : {})}
              {...(onBringInPushed
                ? { onBringInPushed: () => void onBringInPushed(shown.legId) }
                : {})}
            />
          ) : null}
        </div>
        <div className="min-w-0">{renderEvidence(shown, chips)}</div>
      </div>
    )
  }
  return (
    <div className="flex flex-col gap-2.5">
      {repos.length > 1 ? (
        <SegmentedControl
          size="sm"
          ariaLabel={GROUP_SIGN_OFF_TEXT.repos}
          value={shown.legId}
          onChange={setPicked}
          options={repos.map((r) => ({ value: r.legId, label: r.name }))}
          className="w-fit max-w-full"
        />
      ) : null}
      {renderEvidence(shown, chips)}
    </div>
  )
}

/**
 * A ticket's one sign-off across its repos, top to bottom: the decision, then
 * the ticket's recording, then the shared Slack draft, then every repo's
 * evidence. Building and ended stay the short strip. Once approved the same
 * recording sits above the Slack output; an edit then updates the report only.
 */
export default function GroupSignOff(props: GroupSignOffProps) {
  const { screen } = props
  return (
    <StopDrafts stop={screen.choices.length > 0 ? screen.stop : undefined}>
      <div className="flex min-w-0 flex-col gap-3">
        <UnsentStopWords />
        <GroupSignOffAt {...props} />
      </div>
    </StopDrafts>
  )
}

function GroupSignOffAt(props: GroupSignOffProps) {
  const {
    screen,
    outputs,
    outputActions,
    acting,
    actionError,
    onDecide,
    onComplete,
    onOpenRun,
    renderEvidence,
    layout: fixedLayout,
    outputLayout,
    requesting,
    ticketPost,
    ticketUpdate,
  } = props
  const [pickedLayout, setPickedLayout] = useState(GROUP_SIGN_OFF_DEFAULT_LAYOUT)
  const layout = fixedLayout ?? pickedLayout
  const rowsPlace = groupSignOffRepoRowsPlace(screen, layout)
  const evidence = (
    <Evidence
      screen={screen}
      outputs={outputs}
      outputActions={outputActions}
      {...(outputLayout ? { outputLayout } : {})}
      {...(ticketPost ? { ticketPost } : {})}
      renderEvidence={renderEvidence}
      layout={layout}
      showsBase={rowsPlace === undefined}
      {...(props.onResolveBase ? { onResolveBase: props.onResolveBase } : {})}
      {...(props.onBringInPushed ? { onBringInPushed: props.onBringInPushed } : {})}
    />
  )
  if (screen.phase === 'building' || screen.phase === 'completing' || screen.phase === 'ended') {
    return (
      <div className="flex flex-col gap-1 rounded-lg border border-(--border-subtle) bg-(--surface-raised) px-3 py-2.5">
        <div className="flex items-center gap-2">
          <ToneBadge tone={screen.badge.tone}>{screen.badge.label}</ToneBadge>
          {screen.tickets.map((ticket) => (
            <TicketChip key={ticket.key} view={ticket} />
          ))}
        </div>
        <span className="text-[12.5px] text-(--text-secondary)">{screen.line}</span>
        <StandingActions {...props} />
        {actionError ? <Alert variant="error">{actionError}</Alert> : null}
      </div>
    )
  }
  if (screen.phase === 'submitted') {
    return (
      <div className="flex flex-col gap-4">
        <Submitted {...props} />
        <EvidenceHeading>{evidence}</EvidenceHeading>
      </div>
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
      {...(onComplete ? { onComplete } : {})}
      requesting={requesting === true}
      {...(ticketPost ? { ticketPost } : {})}
      repoRows={
        rowsPlace === 'decision' ? (
          <RepoRows
            repos={screen.repos}
            onOpenRun={onOpenRun}
            {...(props.onResolveBase ? { onResolveBase: props.onResolveBase } : {})}
            {...(props.onBringInPushed ? { onBringInPushed: props.onBringInPushed } : {})}
            ticketPost={ticketPost}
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
  const split = repos && layout === 'side-by-side'
  return (
    <div className="flex min-w-0 flex-col gap-4">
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
          className="w-fit max-w-full"
        />
      ) : null}
      <div
        className={
          split ? 'grid min-w-0 items-start gap-4 md:grid-cols-2' : 'flex min-w-0 flex-col gap-4'
        }
      >
        {decision}
        {repos}
      </div>
      {screen.recording ? (
        <GroupRecordingPanel
          recording={screen.recording}
          {...(props.recording ? { controls: props.recording } : {})}
        />
      ) : null}
      {screen.phase === 'review-handoff' ? props.demo : null}
      {ticketUpdate}
      <EvidenceHeading>{evidence}</EvidenceHeading>
    </div>
  )
}
