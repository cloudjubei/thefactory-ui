import { Fragment, useCallback, useEffect, useState, type ReactNode } from 'react'
import { getChatContext } from 'thefactory-tools/utils'
import type { ProcessRun } from 'thefactory-tools/types'

import {
  type RunModelChipSlot,
  costChipLabel,
  formatProcessDuration,
  groupPlanDismissal,
  groupPlanShows,
  isGroupPublishPark,
  isGroupSignOffPark,
  processGroupDraftsTicketUpdate,
  isProcessGroupOnBranch,
  processDeliveryRepoOf,
  processDeliveryUnpublishedLine,
  processGroupReadsDelivery,
  processMergeRows,
  processPublicationView,
  processGroupBadge,
  processGroupCanRevive,
  processGroupLegRows,
  processGroupTotalsLine,
  processGroupResumeInput,
  processGroupResumeRebuildLegIds,
  processGroupResumeView,
  processGroupStopKey,
  StopDrafts,
  processGroupWorkMs,
  PROCESS_GROUP_LEG_SETTINGS_COPY,
  PROCESS_GROUP_MARK_LANDED_LABEL,
  PROCESS_GROUP_RESUME_LABEL,
  PROCESS_GROUP_RUN_KIND_LABEL,
  PROCESS_GROUP_STOP_CONFIRM_COPY,
  GROUP_SIGN_OFF_TEXT,
  useDurationTimer,
  useProcessGroupRebuildPlans,
  useGroupRunAddLeg,
  useProcessGroupRun,
  useProcessGroupRunChat,
  useProcessDelivery,
  useProcessRun,
  processRunWaitView,
  processWaitConfirmView,
  type ProcessDeliveryRepo,
  type ProcessGroupLeg,
  type ProcessGroupLegRow,
  type ProcessGroupRun,
  type ProcessRunBranch,
  type ProcessRunChatOpened,
  type ProcessStatusTone,
  useProcessGroupLegWaitingOnYou,
  usePlanDismissed,
  processGroupRunManagerView,
  processManagerBudgetView,
  processManagerRaiseOffer,
  processManagerRaisable,
  useRunManagerLimits,
  type ProcessManagerBudgetView,
  type ProcessManagerRaise,
  type ProcessRunManagerView,
} from '../../../headless'
import { useOptionalProjectsGroups } from '../../../headless/contexts/ProjectsGroupsContext'
import { RunManagerChip } from './RunManagerChip'
import Alert from '../../primitives/Alert'
import { Button } from '../../primitives/Button'
import { Modal } from '../../primitives/Modal'
import CostChip from '../chips/CostChip'
import DurationChip from '../chips/DurationChip'
import ProcessGroupLegLandingDialog from './ProcessGroupLegLandingDialog'
import ProcessGroupLegSettingsDialog from './ProcessGroupLegSettingsDialog'
import GroupPackagePublishCard from './GroupPackagePublishCard'
import GroupPackagePublishDeployment from './GroupPackagePublishDeployment'
import GroupPublishCard from './GroupPublishCard'
import GroupRunAddLegDialog, { GroupRunAddLegButton } from './GroupRunAddLegDialog'
import { MergeProgressRowView } from './MergeProgressList'
import GroupPlanGate from './GroupPlanGate'
import ProcessGroupParkReview from './ProcessGroupParkReview'
import UnsentStopWords from './UnsentStopWords'
import { useRunSlotsChrome } from './RunSlotsChip'
import PublicationChip from './PublicationChip'
import PublishCard from './PublishCard'
import RunPublishNow from './RunPublishNow'
import HeaderBar from '../HeaderBar'
import StatusPill from '../chips/ToneBadge'
import OverflowMenu, { type OverflowMenuItem } from '../OverflowMenu'
import ChatKindTile from '../chat/ChatKindTile'
import { IconCopy, IconDelete } from '../../icons'
import RunChatButton from './RunChatButton'
import { useRunChatUnread } from './useRunChatUnread'
import GroupSignOffSection from './signoff/GroupSignOffSection'
import { GroupTicketUpdateDraftPanel } from './TicketUpdateCard'
import RunChatDock from './RunChatDock'
import ProcessGroupParentLink from './ProcessGroupParentLink'
import RunWaitCard from './RunWaitCard'
import type { ChatContext } from '../../../headless/api'

export type ProcessGroupPipelineProps = {
  groupRunId: string
  /** Open one project's own pipeline — where it is signed off and its asks are answered. */
  onOpenLegRun: (runId: string, projectId: string) => void
  /** Open the group's Deployments, from the deploys the sign-off asked for. */
  onOpenDeployments?: () => void
  /** Open a chat for the whole group on the run elsewhere — used when `renderChat` is not given. */
  onOpenChat?: (opened: ProcessRunChatOpened) => void
  /** Open the app of a run's test beside the chat given, for a device it is not served on; without it Open app stays a link. */
  onOpenTestApp?: (context: ChatContext, runId: string) => void
  /**
   * Render the group run's chat docked beside the run, as a project run's and a story's chat
   * are: open from the start on a wide screen when the run has its chat, behind Chat otherwise,
   * a bottom sheet on a small one. No Chat button without it or `onOpenChat`.
   */
  renderChat?: (context: ChatContext, onClose: () => void) => ReactNode
  /** Small screens: the chat opens in a sheet over the run instead of beside it. */
  narrow?: boolean
  /** The host's model chip, for the agent the sign-off's "Test with me" helper runs on. */
  renderModelChip?: (slot: RunModelChipSlot) => ReactNode
  /** Open the group's run whose step this group run carries out; no link back without it. */
  onOpenParentRun?: (runId: string, groupId: string) => void
}

const ENDED = ['succeeded', 'failed', 'cancelled']

/**
 * One group run: every project's leg, drawn by dependency level — what needs
 * nothing first, then what builds on it — with where each stands, what it
 * waits for and what it has cost. A run built on branches has one sign-off here
 * for all its projects. Otherwise each project is signed off and merged in its
 * own pipeline, one click away — a project only once the ones it builds on are
 * merged; only what the group alone can answer (a project that stopped, a
 * merged project that does not build, a failed merge) is answered here — and a
 * project whose work landed another way is marked so, after which an ended
 * group run can be resumed for the projects that waited on it.
 */
export default function ProcessGroupPipeline({
  groupRunId,
  onOpenLegRun,
  onOpenDeployments,
  onOpenChat,
  onOpenTestApp,
  renderChat,
  narrow = false,
  renderModelChip,
  onOpenParentRun,
}: ProcessGroupPipelineProps) {
  const chat = useProcessGroupRunChat(groupRunId)
  const [docked, setDocked] = useState<{ context: ChatContext; version: number } | null>(null)
  const [chatOpening, setChatOpening] = useState(false)
  const [chatWidth, setChatWidth] = useState<number | undefined>()
  const [autoOpenedFor, setAutoOpenedFor] = useState<string | undefined>()
  const showChat = useCallback(
    (opened: ProcessRunChatOpened) => {
      if (renderChat) {
        setDocked((prev) => ({ context: opened.context, version: (prev?.version ?? 0) + 1 }))
      } else {
        onOpenChat?.(opened)
      }
    },
    [renderChat, onOpenChat],
  )
  const openChat = useCallback(async () => {
    setChatOpening(true)
    const opened = await chat.open()
    setChatOpening(false)
    if (opened) showChat(opened)
  }, [chat, showChat])
  const closeChat = useCallback(() => setDocked(null), [])
  const canChat = !!renderChat || !!onOpenChat
  const {
    isLoaded,
    loadError,
    actionError,
    group,
    deleted,
    resume,
    cancel,
    checkLanding,
    markLanded,
    planRebuild,
    setLegBase,
    reopen,
    revive,
    listBranches,
    deleteGroupRun,
  } = useProcessGroupRun(groupRunId)
  const managerLimitsSavesIn = useOptionalProjectsGroups()?.groups.find(
    (g) => g.id === group?.groupId,
  )?.title
  const managerRaisable = group !== undefined && processManagerRaisable(group)
  const managerLimits = useRunManagerLimits(
    { kind: 'group-run', groupRunId },
    managerLimitsSavesIn,
    managerRaisable,
  )
  const addLeg = useGroupRunAddLeg(group)
  const planDismissed = usePlanDismissed(groupPlanDismissal(groupRunId)).dismissed
  const resumePlans = useProcessGroupRebuildPlans(
    processGroupResumeRebuildLegIds(group),
    planRebuild,
  )
  const delivery = useProcessDelivery(
    group && processGroupReadsDelivery(group) ? { kind: 'group', groupRunId } : undefined,
    group?.updatedAt,
  )
  const ticking = group?.totals?.ticking === true
  const now = useDurationTimer(ticking)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [confirmStop, setConfirmStop] = useState(false)
  const [branches, setBranches] = useState<ProcessRunBranch[]>([])
  const [alsoBranches, setAlsoBranches] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [landingLeg, setLandingLeg] = useState<ProcessGroupLeg | undefined>(undefined)
  const [settingsLeg, setSettingsLeg] = useState<ProcessGroupLeg | undefined>(undefined)
  const [confirmResume, setConfirmResume] = useState(false)
  const [resuming, setResuming] = useState(false)

  const runResume = useCallback(() => {
    setResuming(true)
    void reopen()
      .then(() => setConfirmResume(false))
      .finally(() => setResuming(false))
  }, [reopen])

  const openDelete = useCallback(() => {
    setAlsoBranches(false)
    setBranches([])
    setConfirmDelete(true)
    void listBranches()
      .then(setBranches)
      .catch(() => setBranches([]))
  }, [listBranches])

  const runDelete = useCallback(() => {
    setDeleting(true)
    void deleteGroupRun({ deleteBranches: alsoBranches })
      .then(() => setConfirmDelete(false))
      .finally(() => setDeleting(false))
  }, [deleteGroupRun, alsoBranches])

  const runChatKey = group?.chatContextId
  const chatUnread = useRunChatUnread(
    runChatKey ? (getChatContext(runChatKey) as ChatContext | undefined) : undefined,
  )
  useEffect(() => {
    if (!renderChat || narrow || !runChatKey || autoOpenedFor === groupRunId) return
    setAutoOpenedFor(groupRunId)
    const context = getChatContext(runChatKey)
    if (context) setDocked((prev) => prev ?? { context: context as ChatContext, version: 1 })
  }, [renderChat, narrow, runChatKey, autoOpenedFor, groupRunId])

  if (deleted) {
    return (
      <div className="p-4">
        <Alert variant="info">
          This group run and everything its projects produced were deleted.
        </Alert>
      </div>
    )
  }
  if (loadError) return <Alert variant="error">{loadError.message}</Alert>
  if (!isLoaded) return <div className="p-4 text-sm text-(--text-secondary)">Loading…</div>
  if (!group) return <Alert variant="error">This group run no longer exists.</Alert>

  const { park } = group
  const waves = processGroupLegRows(group)
  const ended = ENDED.includes(group.status)
  const resumeView = processGroupResumeView(group, resumePlans)

  const menu: OverflowMenuItem[] = [
    ...(typeof navigator !== 'undefined' && navigator.clipboard
      ? [
          {
            key: 'copy-link',
            label: 'Copy run link',
            icon: <IconCopy className="size-4" />,
            onSelect: () => void navigator.clipboard.writeText(window.location.href),
          },
        ]
      : []),
    ...(ended
      ? [
          {
            key: 'delete',
            label: 'Delete group run…',
            icon: <IconDelete className="size-4" />,
            destructive: true,
            onSelect: openDelete,
          },
        ]
      : []),
  ]

  const page = (
    <div className="flex h-full min-h-0 flex-col overflow-y-auto">
      <ProcessGroupRunHeader
        group={group}
        now={now}
        manager={{
          view: processGroupRunManagerView(group),
          budget: processManagerBudgetView(group, managerLimits.raised),
          ...processManagerRaiseOffer(managerLimits.raise, managerRaisable),
        }}
        {...(resumeView?.canResume ? { onResume: () => setConfirmResume(true) } : {})}
        {...(processGroupCanRevive(group) ? { onRevive: () => void revive() } : {})}
        {...(addLeg.button
          ? { addLeg: <GroupRunAddLegButton view={addLeg.button} onOpen={addLeg.open} /> }
          : {})}
        {...(canChat
          ? {
              chat: <RunChatButton onOpen={() => void openChat()} unread={!docked && chatUnread} />,
            }
          : {})}
        {...(ended ? {} : { onStop: () => setConfirmStop(true) })}
        menu={menu}
      />

      {onOpenParentRun ? <ProcessGroupParentLink group={group} onOpen={onOpenParentRun} /> : null}

      {chat.error ? (
        <div className="px-3 pt-3">
          <Alert variant="error">{chat.error}</Alert>
        </div>
      ) : null}
      {actionError ? (
        <div
          role="alert"
          className="mx-3 mt-3 rounded-md px-2.5 py-2 text-[12px]"
          style={{
            background: 'var(--status-stuck-soft-bg)',
            border: '1px solid var(--status-stuck-soft-border)',
            color: 'var(--status-stuck-soft-fg)',
          }}
        >
          {actionError}
        </div>
      ) : null}

      {resumeView && !resumeView.canResume ? (
        <div className="mx-3 mt-3 text-[11.5px] text-(--text-secondary)">{resumeView.reason}</div>
      ) : null}

      {addLeg.button?.adding ? (
        <div className="mx-3 mt-3 text-[12px] text-(--text-secondary)" aria-live="polite">
          {addLeg.button.adding}
        </div>
      ) : null}
      {addLeg.dialog ? (
        <GroupRunAddLegDialog
          view={addLeg.dialog}
          picked={addLeg.picked}
          onClose={addLeg.close}
          onPickProject={addLeg.pickProject}
          onPickStory={addLeg.pickStory}
          onPickAfter={addLeg.pickAfter}
          onConfirm={addLeg.confirm}
        />
      ) : null}

      {groupPlanShows({
        held: Boolean(group.planHold),
        planned: Boolean(group.plannedBy),
        status: group.status,
        dismissed: planDismissed || group.planDismissedAt !== undefined,
      }) ? (
        <div className="mx-3 mt-3">
          <GroupPlanGate
            groupRunId={group.id}
            revision={group.updatedAt}
            onOpenRun={onOpenLegRun}
          />
        </div>
      ) : null}

      <UnsentStopWords className="mx-3 mt-3" />

      {park && isGroupPublishPark(group) ? (
        <div className="mx-3 mt-3">
          <GroupPublishCard
            groupRunId={group.id}
            parkedAt={park.parkedAt}
            onStop={() => void resume(processGroupResumeInput('abandon', park))}
          />
        </div>
      ) : park && park.reason !== 'awaiting-review' && !isGroupSignOffPark(park) ? (
        <div className="mx-3 mt-3">
          <ProcessGroupParkReview
            key={park.parkedAt}
            group={group}
            onResume={resume}
            onLegSettings={setSettingsLeg}
          />
        </div>
      ) : null}

      {processGroupDraftsTicketUpdate(group) ? (
        <div className="mx-3 mt-3">
          <GroupTicketUpdateDraftPanel
            groupRunId={group.id}
            revision={`${group.status}:${group.park?.parkedAt ?? ''}`}
          />
        </div>
      ) : null}

      {isProcessGroupOnBranch(group) ? (
        <div className="mx-3 mt-3">
          <GroupSignOffSection
            group={group}
            onOpenLegRun={onOpenLegRun}
            {...(onOpenDeployments ? { onOpenDeployments } : {})}
            {...(renderModelChip ? { renderModelChip } : {})}
            {...(canChat ? { onOpenChat: showChat } : {})}
            {...(onOpenTestApp ? { onOpenTestApp } : {})}
          />
        </div>
      ) : null}

      <ol className="flex flex-col gap-3 px-3 pb-4 pt-3">
        {waves.map((wave, i) => (
          <li key={i} className="flex flex-col gap-1.5">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-(--text-muted)">
              {i === 0 ? 'Starts at once' : `Then — step ${i + 1}`}
            </span>
            <div className="grid gap-2 sm:grid-cols-2">
              {wave.map((row) => {
                const legPublish = row.publishes
                  ? delivery.legPublish(row.leg.projectId)
                  : undefined
                return (
                  <ProcessGroupLegCard
                    key={row.leg.id}
                    row={row}
                    delivery={processDeliveryRepoOf(delivery.data, {
                      legId: row.leg.id,
                      projectId: row.leg.projectId,
                    })}
                    now={now}
                    onOpen={onOpenLegRun}
                    onMarkLanded={setLandingLeg}
                    onSettings={setSettingsLeg}
                    {...(row.leg.status === 'needs-you' && row.leg.runId
                      ? {
                          waitingOnYou: (
                            <LegWaitingOnYouLive
                              runId={row.leg.runId}
                              leg={row.leg}
                              now={now}
                              tone={row.tone}
                            />
                          ),
                        }
                      : {})}
                    {...(row.publishesNow && row.leg.runId
                      ? { publish: <RunPublishNow runId={row.leg.runId} /> }
                      : {})}
                    {...(legPublish
                      ? {
                          publish: (
                            <PublishCard
                              view={legPublish.view}
                              readError={delivery.readError}
                              onEdit={delivery.setEdit}
                              onPublish={() => void delivery.publishLeg(row.leg.projectId)}
                              onPublishWhenReady={(runId) => void delivery.publishWhenReady(runId)}
                              onWithdrawWhenReady={(runId) =>
                                void delivery.withdrawPublishWhenReady(runId)
                              }
                            />
                          ),
                        }
                      : {})}
                    {...(row.leg.waitsFor?.length && row.leg.runId
                      ? {
                          wait: (
                            <LegWait
                              runId={row.leg.runId}
                              {...(row.waitsFor ? { fallback: row.waitsFor } : {})}
                            />
                          ),
                        }
                      : {})}
                  />
                )
              })}
            </div>
            {wave.map((row) =>
              row.packagePublish ? (
                <GroupPackagePublishCard
                  key={`publish-${row.leg.id}`}
                  view={row.packagePublish}
                  {...(row.packagePublish.deploymentRunId && !row.packagePublish.done
                    ? {
                        deployment: (
                          <GroupPackagePublishDeployment
                            projectId={row.packagePublish.projectId}
                            runId={row.packagePublish.deploymentRunId}
                          />
                        ),
                      }
                    : {})}
                />
              ) : null,
            )}
          </li>
        ))}
      </ol>

      {group.error ? (
        <div className="px-4 pb-3 text-[11px] text-(--text-secondary)">{group.error}</div>
      ) : null}

      {settingsLeg ? (
        <ProcessGroupLegSettingsDialog
          group={group}
          leg={settingsLeg}
          setLegBase={setLegBase}
          onClose={() => setSettingsLeg(undefined)}
        />
      ) : null}

      {landingLeg ? (
        <ProcessGroupLegLandingDialog
          group={group}
          leg={landingLeg}
          planRebuild={planRebuild}
          checkLanding={checkLanding}
          markLanded={markLanded}
          onClose={() => setLandingLeg(undefined)}
        />
      ) : null}

      {confirmResume && resumeView?.canResume ? (
        <Modal
          isOpen
          onClose={() => setConfirmResume(false)}
          title="Resume this group run?"
          size="sm"
        >
          <div className="flex flex-col gap-3 text-[13px] text-(--text-secondary)">
            <p className="m-0">{resumeView.effect}</p>
            <div className="flex justify-end gap-2">
              <Button
                size="sm"
                variant="ghost"
                disabled={resuming}
                onClick={() => setConfirmResume(false)}
              >
                Cancel
              </Button>
              <Button size="sm" variant="primary" loading={resuming} onClick={runResume}>
                {PROCESS_GROUP_RESUME_LABEL}
              </Button>
            </div>
          </div>
        </Modal>
      ) : null}

      {confirmStop ? (
        <Modal
          isOpen
          onClose={() => setConfirmStop(false)}
          title={PROCESS_GROUP_STOP_CONFIRM_COPY.title}
          size="sm"
        >
          <div className="flex flex-col gap-3 text-[13px] text-(--text-secondary)">
            <p className="m-0">{PROCESS_GROUP_STOP_CONFIRM_COPY.body}</p>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" size="sm" onClick={() => setConfirmStop(false)}>
                {PROCESS_GROUP_STOP_CONFIRM_COPY.cancel}
              </Button>
              <Button
                variant="danger"
                size="sm"
                onClick={() => {
                  setConfirmStop(false)
                  void cancel()
                }}
              >
                {PROCESS_GROUP_STOP_CONFIRM_COPY.confirm}
              </Button>
            </div>
          </div>
        </Modal>
      ) : null}

      {confirmDelete ? (
        <Modal
          isOpen
          onClose={() => setConfirmDelete(false)}
          title="Delete this group run?"
          size="sm"
        >
          <div className="flex flex-col gap-3 text-[13px] text-(--text-secondary)">
            <p className="m-0">
              This removes the group run and every project’s runs — each step’s agent-run chat and
              its record. This cannot be undone.
            </p>
            {branches.length > 0 ? (
              <label className="flex items-start gap-2 rounded-md border border-(--border-subtle) bg-(--surface-sunken) p-2.5">
                <input
                  type="checkbox"
                  className="mt-0.5"
                  checked={alsoBranches}
                  onChange={(e) => setAlsoBranches(e.target.checked)}
                />
                <span className="min-w-0">
                  <span className="font-medium text-(--text-primary)">
                    Also delete {branches.length} git branch{branches.length === 1 ? '' : 'es'}
                  </span>
                  <span className="mt-1 flex flex-col gap-0.5 font-mono text-[11px] text-(--text-muted)">
                    {branches.map((b) => (
                      <span key={`${b.projectId}:${b.branch}`} className="truncate">
                        {b.projectId} · {b.branch}
                      </span>
                    ))}
                  </span>
                </span>
              </label>
            ) : null}
            <div className="flex justify-end gap-2">
              <Button
                size="sm"
                variant="ghost"
                disabled={deleting}
                onClick={() => setConfirmDelete(false)}
              >
                Cancel
              </Button>
              <Button size="sm" variant="danger" loading={deleting} onClick={runDelete}>
                Delete
              </Button>
            </div>
          </div>
        </Modal>
      ) : null}
    </div>
  )

  return (
    <StopDrafts stop={processGroupStopKey(group)} owner={group.id}>
      {renderChat ? (
        <RunChatDock
          open={!!docked || chatOpening}
          narrow={narrow}
          onClose={closeChat}
          {...(chatWidth !== undefined ? { initialWidth: chatWidth } : {})}
          onWidthChange={setChatWidth}
          {...(docked
            ? {
                chat: (
                  <Fragment key={docked.version}>{renderChat(docked.context, closeChat)}</Fragment>
                ),
              }
            : {})}
        >
          {page}
        </RunChatDock>
      ) : (
        page
      )}
    </StopDrafts>
  )
}

export type ProcessGroupRunHeaderProps = {
  group: ProcessGroupRun
  now: number
  /** The group run's own manager: its chip opens its limits, as on a run's head. */
  manager?: {
    view: ProcessRunManagerView
    budget: ProcessManagerBudgetView
    raise?: ProcessManagerRaise
    error?: string
  }
  /** Resume, while the ended group run can be resumed. */
  onResume?: () => void
  /** Revive, while the stopped group run can be taken back up. */
  onRevive?: () => void
  /** Add a project, while the group run takes one. */
  addLeg?: ReactNode
  /** The run chat's button. */
  chat?: ReactNode
  /** Stop, while it runs. */
  onStop?: () => void
  menu: OverflowMenuItem[]
}

/**
 * A group run's header: its title and status over how many of its projects are done, time
 * and spend; its own manager's chip, Resume or Revive when it can be, add a
 * project, its chat, Stop while it runs and the ⋯ menu.
 */
export function ProcessGroupRunHeader({
  group,
  now,
  manager,
  onResume,
  onRevive,
  addLeg,
  chat,
  onStop,
  menu,
}: ProcessGroupRunHeaderProps) {
  const slots = useRunSlotsChrome(group.id)
  const badge = processGroupBadge(group)
  const workMs = processGroupWorkMs(group.totals, now)
  const spend = costChipLabel(group.totals)
  return (
    <HeaderBar
      sticky
      leading={<ChatKindTile kind="run" label={PROCESS_GROUP_RUN_KIND_LABEL} />}
      title={group.title}
      pill={
        <>
          <StatusPill tone={badge.tone}>{badge.label}</StatusPill>
          {slots.chip}
        </>
      }
      meta={
        <>
          <span className="min-w-0 truncate">{processGroupTotalsLine(group)}</span>
          {workMs !== undefined ? (
            <DurationChip
              label={formatProcessDuration(workMs)}
              title="Time every project spent working, summed"
            />
          ) : null}
          {spend ? (
            <CostChip label={spend} cost={group.totals} title="Every project, summed" />
          ) : null}
        </>
      }
      trailing={
        <>
          {manager ? (
            <RunManagerChip
              view={manager.view}
              budget={manager.budget}
              {...(manager.raise ? { raise: manager.raise } : {})}
              {...(manager.error ? { error: manager.error } : {})}
            />
          ) : null}
          {onResume ? (
            <Button size="sm" variant="primary" onClick={onResume}>
              {PROCESS_GROUP_RESUME_LABEL}
            </Button>
          ) : null}
          {onRevive ? (
            <Button size="sm" variant="primary" onClick={onRevive}>
              {GROUP_SIGN_OFF_TEXT.revive}
            </Button>
          ) : null}
          {addLeg}
          {chat}
          {onStop ? (
            <button
              type="button"
              onClick={onStop}
              aria-label="Stop the group run"
              title="Stop the group run"
              className="inline-flex size-8 items-center justify-center rounded-md border border-(--border-default) bg-(--surface-raised) hover:bg-(--surface-hover)"
            >
              <span
                aria-hidden
                className="size-3 rounded-[2px]"
                style={{ background: 'var(--status-stuck-bg)' }}
              />
            </button>
          ) : null}
          {menu.length > 0 ? <OverflowMenu items={menu} /> : null}
        </>
      }
    >
      {slots.panel}
    </HeaderBar>
  )
}

/** How long a leg that needs the person has waited on them, from its run's park, in its tone. */
export function LegWaitingOnYou({
  leg,
  run,
  now,
  tone,
}: {
  leg: Pick<ProcessGroupLeg, 'status'>
  run: Pick<ProcessRun, 'status' | 'park'> | undefined
  now: number
  tone: ProcessStatusTone
}) {
  const text = useProcessGroupLegWaitingOnYou(leg, run, now)
  if (!text) return null
  return (
    <span className="font-medium" style={{ color: `var(--status-${tone}-soft-fg)` }}>
      {text}
    </span>
  )
}

/** {@link LegWaitingOnYou} off the leg's run, read live. */
function LegWaitingOnYouLive({
  runId,
  leg,
  now,
  tone,
}: {
  runId: string
  leg: Pick<ProcessGroupLeg, 'status'>
  now: number
  tone: ProcessStatusTone
}) {
  const { run } = useProcessRun(runId)
  return <LegWaitingOnYou leg={leg} run={run} now={now} tone={tone} />
}

/**
 * A leg's run's wait for other work, read live from its run, with Continue now
 * and Stop waiting on the leg itself; what the leg says of it until the run is read.
 */
function LegWait({ runId, fallback }: { runId: string; fallback?: string }) {
  const { run, waitPending, decideWait, actionError } = useProcessRun(runId)
  const view = run
    ? processRunWaitView(run, waitPending ? { pending: waitPending } : {})
    : undefined
  if (!run || !view) {
    return fallback ? <div className="text-[11px] text-(--text-muted)">{fallback}</div> : null
  }
  return (
    <>
      <RunWaitCard
        compact
        view={view}
        confirmOf={(action) => processWaitConfirmView(action, run)}
        onDecide={decideWait}
      />
      {actionError ? (
        <div className="text-[11px]" style={{ color: 'var(--status-stuck-soft-fg)' }}>
          {actionError}
        </div>
      ) : null}
    </>
  )
}

export type ProcessGroupLegCardProps = {
  row: ProcessGroupLegRow
  /** Its published work and its merge, once the group's delivery is read. */
  delivery: ProcessDeliveryRepo | undefined
  now: number
  onOpen: (runId: string, projectId: string) => void
  onMarkLanded: (leg: ProcessGroupLeg) => void
  /** Open where it starts, while no run of it is going. */
  onSettings?: (leg: ProcessGroupLeg) => void
  /** Its run's wait for other work, in place of the leg's own line of it. */
  wait?: ReactNode
  /** Its own publish card, while it waits at its publish gate and the group does not. */
  publish?: ReactNode
  /** How long it has waited on the person, beside its work time, while it needs them. */
  waitingOnYou?: ReactNode
}

/**
 * One project's leg of a group run: where it stands, what it waits for, its
 * own pull request while it waits at its publish gate, and the way into its run.
 */
export function ProcessGroupLegCard({
  row,
  delivery,
  now,
  onOpen,
  onMarkLanded,
  onSettings,
  wait,
  publish,
  waitingOnYou,
}: ProcessGroupLegCardProps) {
  const { leg, totals } = row
  const workMs = processGroupWorkMs(totals, now)
  const spend = costChipLabel(totals)
  const publication = processPublicationView(delivery?.publication)
  const [merge] = processMergeRows(delivery ? { repos: [delivery] } : undefined)
  const unpublished = processDeliveryUnpublishedLine(delivery)
  const openLabel = merge?.openLabel ?? row.openLabel
  return (
    <div
      className="flex flex-col gap-1.5 rounded-lg border p-2.5"
      style={{ borderColor: 'var(--border-subtle)', background: 'var(--surface-raised)' }}
    >
      <div className="flex items-center gap-2">
        <span className="min-w-0 truncate text-[12.5px] font-semibold text-(--text-primary)">
          {leg.projectId}
        </span>
        <span className="ml-auto shrink-0">
          <ToneBadge tone={row.tone}>{row.label}</ToneBadge>
        </span>
      </div>
      <div className="truncate text-[11.5px] text-(--text-secondary)">{leg.title}</div>
      {publication && !merge ? <PublicationChip view={publication} /> : null}
      {unpublished ? (
        <div className="text-[11px]" style={{ color: 'var(--status-review-soft-fg)' }}>
          {unpublished}
        </div>
      ) : null}
      {merge ? <MergeProgressRowView row={merge} /> : null}
      {publish}
      {wait ??
        (row.waitsFor ? (
          <div className="text-[11px] text-(--text-muted)">{row.waitsFor}</div>
        ) : null)}
      {row.landed ? <div className="text-[11px] text-(--text-muted)">{row.landed}</div> : null}
      {row.follows ? <div className="text-[11px] text-(--text-muted)">{row.follows}</div> : null}
      {row.fellBack ? <div className="text-[11px] text-(--text-muted)">{row.fellBack}</div> : null}
      {row.error ? (
        <div
          className="rounded-md px-2 py-1 text-[11px]"
          style={{
            background: 'var(--status-stuck-soft-bg)',
            color: 'var(--status-stuck-soft-fg)',
          }}
        >
          {row.error}
        </div>
      ) : null}
      <div className="flex items-center gap-2">
        {leg.runId ? (
          <button
            type="button"
            className="rounded-md border border-(--border-default) bg-(--surface-base) px-2.5 py-1 text-[11px] font-medium text-(--text-primary) hover:border-(--border-strong)"
            style={
              row.readyForSignOff
                ? {
                    background: 'var(--status-review-soft-bg)',
                    borderColor: 'var(--status-review-soft-border)',
                    color: 'var(--status-review-soft-fg)',
                  }
                : undefined
            }
            onClick={() => onOpen(leg.runId!, leg.projectId)}
          >
            {openLabel} ›
          </button>
        ) : null}
        {row.canMarkLanded ? (
          <button
            type="button"
            className="rounded-md border border-(--border-default) bg-(--surface-base) px-2.5 py-1 text-[11px] font-medium text-(--text-primary) hover:border-(--border-strong)"
            onClick={() => onMarkLanded(leg)}
          >
            {PROCESS_GROUP_MARK_LANDED_LABEL}
          </button>
        ) : null}
        {row.settable && onSettings ? (
          <button
            type="button"
            className="rounded-md border border-(--border-default) bg-(--surface-base) px-2.5 py-1 text-[11px] font-medium text-(--text-primary) hover:border-(--border-strong)"
            onClick={() => onSettings(leg)}
          >
            {PROCESS_GROUP_LEG_SETTINGS_COPY.action}
          </button>
        ) : null}
        <span className="ml-auto flex items-center gap-2 text-[11px] tabular-nums text-(--text-muted)">
          {waitingOnYou}
          {workMs !== undefined ? <span>{formatProcessDuration(workMs)}</span> : null}
          {spend ? (
            <CostChip label={spend} cost={totals} title="This project’s runs" appearance="text" />
          ) : null}
        </span>
      </div>
    </div>
  )
}

function ToneBadge({ tone, children }: { tone: ProcessStatusTone; children: string }) {
  return (
    <span
      className="inline-flex shrink-0 items-center whitespace-nowrap rounded-full px-2 py-px text-[10px]"
      style={{
        background: `var(--status-${tone}-soft-bg)`,
        color: `var(--status-${tone}-soft-fg)`,
        border: `1px solid var(--status-${tone}-soft-border)`,
      }}
    >
      {children}
    </span>
  )
}
