import { useCallback, useState, type ReactNode } from 'react'
import { Pressable, ScrollView, Switch, Text, View } from 'react-native'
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
  projectRefView,
  useProjectsOptional,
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
import { nativeRadii, nativeSpace } from '../../../tokens/native'
import type { ChatAttachmentFile } from '../../../headless/api'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import type { SaveFileHandler } from '../chat/signoff'
import Alert from '../../primitives/Alert'
import { Button } from '../../primitives/Button'
import { Modal } from '../../primitives/Modal'
import CostChip from '../chips/CostChip'
import DurationChip from '../chips/DurationChip'
import ProcessGroupLegLandingDialog from './ProcessGroupLegLandingDialog'
import { RunSlotsChip } from './RunSlotsChip'
import ProcessGroupLegSettingsDialog from './ProcessGroupLegSettingsDialog'
import GroupPackagePublishCard from './GroupPackagePublishCard'
import GroupPackagePublishDeployment from './GroupPackagePublishDeployment'
import GroupPublishCard from './GroupPublishCard'
import GroupRunAddLegDialog, { GroupRunAddLegButton } from './GroupRunAddLegDialog'
import { MergeProgressRowView } from './MergeProgressList'
import GroupPlanGate from './GroupPlanGate'
import ProcessGroupParkReview from './ProcessGroupParkReview'
import UnsentStopWords from './UnsentStopWords'
import PublicationChip from './PublicationChip'
import PublishCard from './PublishCard'
import RunPublishNow from './RunPublishNow'
import ProcessGroupRunChatButton from './ProcessGroupRunChatButton'
import GroupSignOffSection from './signoff/GroupSignOffSection'
import { GroupTicketUpdateDraftPanel } from './TicketUpdateCard'
import RunWaitCard from './RunWaitCard'
import ProcessGroupParentLink from './ProcessGroupParentLink'

import type { ChatContext } from '../../../headless/api'

export type ProcessGroupPipelineProps = {
  groupRunId: string
  /** Open one project's own pipeline — where it is signed off and its asks are answered. */
  onOpenLegRun: (runId: string, projectId: string) => void
  /** Open the group's Deployments, from the deploys the sign-off asked for. */
  onOpenDeployments?: () => void
  /** Open a chat for the whole group on the run; no Chat button without it. */
  onOpenChat?: (opened: ProcessRunChatOpened) => void
  /** Open the app of a run's test beside the chat given, for a device it is not served on; without it Open app is not shown. */
  onOpenTestApp?: (context: ChatContext, runId: string) => void
  /** Puts a file where the user can reach it; the group sign-off's downloads stay hidden without it. */
  onSaveFile?: SaveFileHandler
  /** The app's clipboard; without it the group sign-off's text stays selectable. */
  onCopy?: (text: string) => unknown
  /** The app's file picker, for a Loom walkthrough's video; without it a step takes a link alone. */
  pickLoomVideo?: () => Promise<ChatAttachmentFile[]>
  /** The app's file picker, for a file a person adds at the group sign-off; without it there is no Add a file. */
  pickFiles?: () => Promise<ChatAttachmentFile[]>
  /** The host's model chip, for the agent the sign-off's "Test with me" helper runs on. */
  renderModelChip?: (slot: RunModelChipSlot) => ReactNode
  /** Open the group's run whose step this group run carries out; no link back without it. */
  onOpenParentRun?: (runId: string, groupId: string) => void
  /** Open the ticket update's template note, by its in-app path; its name alone without it. */
  onOpenTemplate?: (path: string) => void
}

const ENDED = ['succeeded', 'failed', 'cancelled']

/**
 * Native peer of
 * [web's `ProcessGroupPipeline`](../../../web/compound/process/ProcessGroupPipeline.tsx).
 * One group run: every project's leg, drawn by dependency level — what needs
 * nothing first, then what builds on it — with where each stands, what it
 * waits for and what it has cost. A run built on branches has one sign-off here
 * for all its projects. Otherwise each project is signed off and merged in its
 * own pipeline, one tap away — a project only once the ones it builds on are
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
  onSaveFile,
  onCopy,
  pickLoomVideo,
  pickFiles,
  renderModelChip,
  onOpenParentRun,
  onOpenTemplate,
}: ProcessGroupPipelineProps) {
  const allProjects = useProjectsOptional()?.allProjects
  const branchProject = (projectId: string) => {
    const ref = projectRefView(projectId, allProjects)
    return ref.tools ? ref.label : projectId
  }
  const { theme, status } = useNativeTheme()
  const chat = useProcessGroupRunChat(groupRunId)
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

  if (deleted) {
    return (
      <View style={{ padding: nativeSpace[5] }}>
        <Alert variant="info">
          This group run and everything its projects produced were deleted.
        </Alert>
      </View>
    )
  }
  if (loadError) return <Alert variant="error">{loadError.message}</Alert>
  if (!isLoaded) {
    return (
      <View style={{ padding: nativeSpace[5] }}>
        <Text style={{ fontSize: 13, color: theme.text.secondary }}>Loading…</Text>
      </View>
    )
  }
  if (!group) return <Alert variant="error">This group run no longer exists.</Alert>

  const { park } = group
  const waves = processGroupLegRows(group)
  const ended = ENDED.includes(group.status)
  const resumeView = processGroupResumeView(group, resumePlans)

  return (
    <StopDrafts stop={processGroupStopKey(group)} owner={group.id}>
      <ScrollView contentContainerStyle={{ paddingBottom: nativeSpace[5] }}>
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
          {...(onOpenChat
            ? {
                chat: (
                  <ProcessGroupRunChatButton
                    busy={chat.busy}
                    onOpen={() => {
                      void chat.open().then((opened) => {
                        if (opened) onOpenChat(opened)
                      })
                    }}
                  />
                ),
              }
            : {})}
          {...(ended ? { onDelete: openDelete } : { onStop: () => setConfirmStop(true) })}
        />

        {onOpenParentRun ? <ProcessGroupParentLink group={group} onOpen={onOpenParentRun} /> : null}

        {chat.error ? (
          <View style={{ marginHorizontal: nativeSpace[3], marginTop: nativeSpace[3] }}>
            <Alert variant="error">{chat.error}</Alert>
          </View>
        ) : null}
        {addLeg.button?.adding ? (
          <Text
            accessibilityLiveRegion="polite"
            style={{
              marginHorizontal: nativeSpace[3],
              marginTop: nativeSpace[3],
              fontSize: 12,
              color: theme.text.secondary,
            }}
          >
            {addLeg.button.adding}
          </Text>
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
        {actionError ? (
          <View
            accessibilityRole="alert"
            style={{
              marginHorizontal: nativeSpace[3],
              marginTop: nativeSpace[3],
              paddingHorizontal: nativeSpace[2],
              paddingVertical: nativeSpace[2],
              borderRadius: nativeRadii[2],
              borderWidth: 1,
              backgroundColor: status.stuck.softBg,
              borderColor: status.stuck.softBorder,
            }}
          >
            <Text style={{ fontSize: 12, color: status.stuck.softFg }}>{actionError}</Text>
          </View>
        ) : null}

        {resumeView && !resumeView.canResume ? (
          <Text
            style={{
              marginHorizontal: nativeSpace[3],
              marginTop: nativeSpace[3],
              fontSize: 11.5,
              color: theme.text.secondary,
            }}
          >
            {resumeView.reason}
          </Text>
        ) : null}

        {groupPlanShows({
          held: Boolean(group.planHold),
          planned: Boolean(group.plannedBy),
          status: group.status,
          dismissed: planDismissed || group.planDismissedAt !== undefined,
        }) ? (
          <View style={{ marginHorizontal: nativeSpace[3], marginTop: nativeSpace[3] }}>
            <GroupPlanGate
              groupRunId={group.id}
              revision={group.updatedAt}
              onOpenRun={onOpenLegRun}
            />
          </View>
        ) : null}

        <UnsentStopWords style={{ marginHorizontal: nativeSpace[3], marginTop: nativeSpace[3] }} />

        {park && isGroupPublishPark(group) ? (
          <View style={{ marginHorizontal: nativeSpace[3], marginTop: nativeSpace[3] }}>
            <GroupPublishCard
              groupRunId={group.id}
              parkedAt={park.parkedAt}
              onStop={() => void resume(processGroupResumeInput('abandon', park))}
            />
          </View>
        ) : park && park.reason !== 'awaiting-review' && !isGroupSignOffPark(park) ? (
          <View style={{ marginHorizontal: nativeSpace[3], marginTop: nativeSpace[3] }}>
            <ProcessGroupParkReview
              key={park.parkedAt}
              group={group}
              onResume={resume}
              onLegSettings={setSettingsLeg}
            />
          </View>
        ) : null}

        {processGroupDraftsTicketUpdate(group) ? (
          <View style={{ marginHorizontal: nativeSpace[3], marginTop: nativeSpace[3] }}>
            <GroupTicketUpdateDraftPanel
              groupRunId={group.id}
              revision={`${group.status}:${group.park?.parkedAt ?? ''}`}
              {...(onOpenTemplate ? { onOpenTemplate } : {})}
            />
          </View>
        ) : null}

        {isProcessGroupOnBranch(group) ? (
          <View style={{ marginHorizontal: nativeSpace[3], marginTop: nativeSpace[3] }}>
            <GroupSignOffSection
              group={group}
              onOpenLegRun={onOpenLegRun}
              {...(onOpenDeployments ? { onOpenDeployments } : {})}
              {...(onSaveFile ? { onSaveFile } : {})}
              {...(onCopy ? { onCopy } : {})}
              {...(pickLoomVideo ? { pickLoomVideo } : {})}
              {...(pickFiles ? { pickFiles } : {})}
              {...(renderModelChip ? { renderModelChip } : {})}
              {...(onOpenChat ? { onOpenChat } : {})}
              {...(onOpenTestApp ? { onOpenTestApp } : {})}
            />
          </View>
        ) : null}

        <View
          style={{
            gap: nativeSpace[3],
            paddingHorizontal: nativeSpace[3],
            paddingTop: nativeSpace[3],
            paddingBottom: nativeSpace[4],
          }}
        >
          {waves.map((wave, i) => (
            <View key={i} style={{ gap: 6 }}>
              <Text
                style={{
                  fontSize: 10,
                  fontWeight: '600',
                  letterSpacing: 0.6,
                  textTransform: 'uppercase',
                  color: theme.text.muted,
                }}
              >
                {i === 0 ? 'Starts at once' : `Then — step ${i + 1}`}
              </Text>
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
            </View>
          ))}
        </View>

        {group.error ? (
          <Text
            style={{
              paddingHorizontal: nativeSpace[4],
              fontSize: 11,
              color: theme.text.secondary,
            }}
          >
            {group.error}
          </Text>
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
          <Modal isOpen onClose={() => setConfirmResume(false)} title="Resume this group run?">
            <View style={{ gap: nativeSpace[3] }}>
              <Text style={{ fontSize: 13, color: theme.text.secondary }}>{resumeView.effect}</Text>
              <View
                style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: nativeSpace[2] }}
              >
                <Button
                  size="sm"
                  variant="ghost"
                  onPress={() => setConfirmResume(false)}
                  disabled={resuming}
                >
                  Cancel
                </Button>
                <Button size="sm" variant="primary" onPress={runResume} disabled={resuming}>
                  {resuming ? 'Resuming…' : PROCESS_GROUP_RESUME_LABEL}
                </Button>
              </View>
            </View>
          </Modal>
        ) : null}

        {confirmStop ? (
          <Modal
            isOpen
            onClose={() => setConfirmStop(false)}
            title={PROCESS_GROUP_STOP_CONFIRM_COPY.title}
          >
            <View style={{ gap: nativeSpace[3] }}>
              <Text style={{ fontSize: 13, color: theme.text.secondary }}>
                {PROCESS_GROUP_STOP_CONFIRM_COPY.body}
              </Text>
              <View
                style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: nativeSpace[2] }}
              >
                <Button size="sm" variant="ghost" onPress={() => setConfirmStop(false)}>
                  {PROCESS_GROUP_STOP_CONFIRM_COPY.cancel}
                </Button>
                <Button
                  size="sm"
                  variant="danger"
                  onPress={() => {
                    setConfirmStop(false)
                    void cancel()
                  }}
                >
                  {PROCESS_GROUP_STOP_CONFIRM_COPY.confirm}
                </Button>
              </View>
            </View>
          </Modal>
        ) : null}

        {confirmDelete ? (
          <Modal isOpen onClose={() => setConfirmDelete(false)} title="Delete this group run?">
            <View style={{ gap: nativeSpace[3] }}>
              <Text style={{ fontSize: 13, color: theme.text.secondary }}>
                This removes the group run and every project’s runs — each step’s agent-run chat and
                its record. This cannot be undone.
              </Text>
              {branches.length > 0 ? (
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'flex-start',
                    gap: nativeSpace[2],
                    borderRadius: nativeRadii[2],
                    borderWidth: 1,
                    borderColor: theme.border.subtle,
                    backgroundColor: theme.surface.muted,
                    padding: nativeSpace[3],
                  }}
                >
                  <Switch value={alsoBranches} onValueChange={setAlsoBranches} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 13, fontWeight: '600', color: theme.text.primary }}>
                      {`Also delete ${branches.length} git branch${branches.length === 1 ? '' : 'es'}`}
                    </Text>
                    {branches.map((b) => (
                      <Text
                        key={`${b.projectId}:${b.branch}`}
                        numberOfLines={1}
                        style={{ fontSize: 11, color: theme.text.muted }}
                      >
                        {`${branchProject(b.projectId)} · ${b.branch}`}
                      </Text>
                    ))}
                  </View>
                </View>
              ) : null}
              <View
                style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: nativeSpace[2] }}
              >
                <Button
                  size="sm"
                  variant="ghost"
                  onPress={() => setConfirmDelete(false)}
                  disabled={deleting}
                >
                  Cancel
                </Button>
                <Button size="sm" variant="danger" onPress={runDelete} disabled={deleting}>
                  {deleting ? 'Deleting…' : 'Delete'}
                </Button>
              </View>
            </View>
          </Modal>
        ) : null}
      </ScrollView>
    </StopDrafts>
  )
}

/**
 * Native peer of web's `LegWaitingOnYou`: how long a leg that needs the person
 * has waited on them, from its run's park, in its tone.
 */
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
  const { status } = useNativeTheme()
  const text = useProcessGroupLegWaitingOnYou(leg, run, now)
  if (!text) return null
  return <Text style={{ fontSize: 11, fontWeight: '500', color: status[tone].softFg }}>{text}</Text>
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
  const { theme, status } = useNativeTheme()
  const { run, waitPending, decideWait, actionError } = useProcessRun(runId)
  const view = run
    ? processRunWaitView(run, waitPending ? { pending: waitPending } : {})
    : undefined
  if (!run || !view) {
    return fallback ? (
      <Text style={{ fontSize: 11, color: theme.text.muted }}>{fallback}</Text>
    ) : null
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
        <Text style={{ fontSize: 11, color: status.stuck.softFg }}>{actionError}</Text>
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
  /** Delete, once it has ended. */
  onDelete?: () => void
}

/**
 * Native peer of web's `ProcessGroupRunHeader`: a group run's title and status,
 * how many of its projects are done, time and spend, its own manager's chip; Resume or Revive when it can be, add a
 * project, its chat, and Stop while it runs or Delete once it has ended.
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
  onDelete,
}: ProcessGroupRunHeaderProps) {
  const { theme } = useNativeTheme()
  const badge = processGroupBadge(group)
  const workMs = processGroupWorkMs(group.totals, now)
  const spend = costChipLabel(group.totals)
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: nativeSpace[2],
        paddingHorizontal: nativeSpace[3],
        paddingVertical: nativeSpace[3],
        borderBottomWidth: 1,
        borderBottomColor: theme.border.subtle,
        backgroundColor: theme.surface.raised,
      }}
    >
      <Text style={{ fontSize: 13, fontWeight: '600', color: theme.text.primary }}>
        {group.title}
      </Text>
      <Text style={{ fontSize: 11, color: theme.text.muted }}>{processGroupTotalsLine(group)}</Text>
      <View style={{ flex: 1 }} />
      <ToneBadge tone={badge.tone} label={badge.label} />
      <RunSlotsChip runId={group.id} />
      {workMs !== undefined ? (
        <DurationChip
          label={formatProcessDuration(workMs)}
          title="Time every project spent working, summed"
        />
      ) : null}
      {spend ? <CostChip label={spend} cost={group.totals} title="Every project, summed" /> : null}
      {manager ? (
        <RunManagerChip
          view={manager.view}
          budget={manager.budget}
          {...(manager.raise ? { raise: manager.raise } : {})}
          {...(manager.error ? { error: manager.error } : {})}
        />
      ) : null}
      {chat}
      {addLeg}
      {onResume ? (
        <Button size="sm" variant="primary" onPress={onResume}>
          {PROCESS_GROUP_RESUME_LABEL}
        </Button>
      ) : null}
      {onRevive ? (
        <Button size="sm" variant="primary" onPress={onRevive}>
          {GROUP_SIGN_OFF_TEXT.revive}
        </Button>
      ) : null}
      {onDelete ? (
        <Button size="sm" variant="ghost" onPress={onDelete}>
          Delete
        </Button>
      ) : null}
      {onStop ? (
        <Button size="sm" variant="secondary" onPress={onStop}>
          Stop
        </Button>
      ) : null}
    </View>
  )
}

/** Native peer of web's `ProcessGroupLegCard`: one project's leg of a group run. */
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
  const { theme, status } = useNativeTheme()
  const { leg, totals } = row
  const workMs = processGroupWorkMs(totals, now)
  const spend = costChipLabel(totals)
  const publication = processPublicationView(delivery?.publication)
  const [merge] = processMergeRows(delivery ? { repos: [delivery] } : undefined)
  const unpublished = processDeliveryUnpublishedLine(delivery)
  const openLabel = merge?.openLabel ?? row.openLabel
  return (
    <View
      style={{
        gap: 6,
        borderWidth: 1,
        borderColor: theme.border.subtle,
        backgroundColor: theme.surface.raised,
        borderRadius: nativeRadii[3],
        padding: 10,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: nativeSpace[2] }}>
        <Text
          numberOfLines={1}
          style={{ flex: 1, fontSize: 12.5, fontWeight: '600', color: theme.text.primary }}
        >
          {leg.projectId}
        </Text>
        <ToneBadge tone={row.tone} label={row.label} />
      </View>
      <Text numberOfLines={1} style={{ fontSize: 11.5, color: theme.text.secondary }}>
        {leg.title}
      </Text>
      {publication && !merge ? <PublicationChip view={publication} /> : null}
      {unpublished ? (
        <Text style={{ fontSize: 11, color: theme.text.secondary }}>{unpublished}</Text>
      ) : null}
      {merge ? <MergeProgressRowView row={merge} /> : null}
      {publish}
      {wait ??
        (row.waitsFor ? (
          <Text style={{ fontSize: 11, color: theme.text.muted }}>{row.waitsFor}</Text>
        ) : null)}
      {row.landed ? (
        <Text style={{ fontSize: 11, color: theme.text.muted }}>{row.landed}</Text>
      ) : null}
      {row.fellBack ? (
        <Text style={{ fontSize: 11, color: theme.text.muted }}>{row.fellBack}</Text>
      ) : null}
      {row.follows ? (
        <Text style={{ fontSize: 11, color: theme.text.muted }}>{row.follows}</Text>
      ) : null}
      {row.error ? (
        <View
          style={{
            borderRadius: nativeRadii[2],
            backgroundColor: status.stuck.softBg,
            paddingHorizontal: nativeSpace[2],
            paddingVertical: nativeSpace[1],
          }}
        >
          <Text style={{ fontSize: 11, color: status.stuck.softFg }}>{row.error}</Text>
        </View>
      ) : null}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: nativeSpace[2] }}>
        {leg.runId ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => onOpen(leg.runId!, leg.projectId)}
            style={{
              borderWidth: 1,
              borderColor: row.readyForSignOff ? status.review.softBorder : theme.border.default,
              backgroundColor: row.readyForSignOff ? status.review.softBg : theme.surface.base,
              borderRadius: nativeRadii[2],
              paddingHorizontal: nativeSpace[2],
              paddingVertical: nativeSpace[1],
            }}
          >
            <Text
              style={{
                fontSize: 11,
                fontWeight: '500',
                color: row.readyForSignOff ? status.review.softFg : theme.text.primary,
              }}
            >
              {`${openLabel} ›`}
            </Text>
          </Pressable>
        ) : null}
        {row.canMarkLanded ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => onMarkLanded(leg)}
            style={{
              borderWidth: 1,
              borderColor: theme.border.default,
              backgroundColor: theme.surface.base,
              borderRadius: nativeRadii[2],
              paddingHorizontal: nativeSpace[2],
              paddingVertical: nativeSpace[1],
            }}
          >
            <Text style={{ fontSize: 11, fontWeight: '500', color: theme.text.primary }}>
              {PROCESS_GROUP_MARK_LANDED_LABEL}
            </Text>
          </Pressable>
        ) : null}
        {row.settable && onSettings ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => onSettings(leg)}
            style={{
              borderWidth: 1,
              borderColor: theme.border.default,
              backgroundColor: theme.surface.base,
              borderRadius: nativeRadii[2],
              paddingHorizontal: nativeSpace[2],
              paddingVertical: nativeSpace[1],
            }}
          >
            <Text style={{ fontSize: 11, fontWeight: '500', color: theme.text.primary }}>
              {PROCESS_GROUP_LEG_SETTINGS_COPY.action}
            </Text>
          </Pressable>
        ) : null}
        <View style={{ flex: 1 }} />
        {waitingOnYou}
        {workMs !== undefined ? (
          <Text style={{ fontSize: 11, color: theme.text.muted }}>
            {formatProcessDuration(workMs)}
          </Text>
        ) : null}
        {spend ? (
          <CostChip
            label={spend}
            cost={totals}
            title="This project’s runs"
            appearance="text"
            textStyle={{ fontSize: 11, color: theme.text.muted }}
          />
        ) : null}
      </View>
    </View>
  )
}

function ToneBadge({ tone, label }: { tone: ProcessStatusTone; label: string }) {
  const { status } = useNativeTheme()
  const variant = status[tone]
  return (
    <View
      style={{
        backgroundColor: variant.softBg,
        borderColor: variant.softBorder,
        borderWidth: 1,
        borderRadius: nativeRadii[2],
        paddingHorizontal: nativeSpace[2],
        paddingVertical: 1,
      }}
    >
      <Text style={{ fontSize: 10, color: variant.softFg }}>{label}</Text>
    </View>
  )
}
