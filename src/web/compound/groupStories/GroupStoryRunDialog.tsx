import { useEffect, useRef, useState, type ReactNode } from 'react'

import {
  launchPlanningChoice,
  launchPlanningMetadata,
  launchSupervisorChoice,
  useLaunchManager,
  launchSupervisorMetadata,
  extractErrorMessage,
  featureProcessMetadata,
  groupFeatureProcessChoice,
  groupFeatureProcessDefault,
  groupLaunchFakeDataChoices,
  groupLaunchFakeDataMetadata,
  changeGroupLiveCheckPick,
  groupLaunchLiveCheckMetadata,
  groupLaunchLiveTestsMetadata,
  toggleGroupLiveTests,
  type GroupLaunchLiveCheckPicks,
  type GroupLaunchLiveTestsOff,
  groupRunStartedWords,
  launchAgentPickMetadata,
  launchAgentPickRunner,
  LAUNCH_CAPS_COPY,
  launchCapFields,
  launchCapsMetadata,
  launchCapsSummary,
  launchCapsValid,
  launchWorstCaseLine,
  PROCESS_GROUP_ON_BRANCH_LINE,
  processGroupLaunchLegsByWave,
  processGroupLegWaitsFor,
  processLaunchTurnLimitView,
  processTurnLimitOfView,
  ticketMoveDecisionsOf,
  ticketMoveFields,
  TICKET_MOVE_DEFAULT_LAYOUT,
  useLaunchAgentPick,
  type FakeDataInProduct,
  type GroupStoryRunBody,
  type GroupStoryRunPreview,
  type GroupStoryRunStartedAnswer,
  type LaunchCapsTyped,
  type LaunchModelChipSlot,
  type TicketMoveLayout,
} from '../../../headless'
import Alert from '../../primitives/Alert'
import { Button } from '../../primitives/Button'
import { Modal } from '../../primitives/Modal'
import BaseBranchChooser from '../chat/BaseBranchChooser'
import FeatureProcessChooser from '../chat/FeatureProcessChooser'
import LaunchFakeDataChoice from '../chat/LaunchFakeDataChoice'
import LaunchPlanFirstToggle from '../chat/LaunchPlanFirstToggle'
import LaunchSupervisorHint from '../chat/LaunchSupervisorHint'
import LaunchManagerChip from '../chat/LaunchManagerChip'
import { RunSupervisorSwitch } from '../process/RunSupervisorSwitch'
import GroupLegLiveChecks from '../chat/GroupLegLiveChecks'
import GroupLegLiveTests from '../chat/GroupLegLiveTests'
import TicketMoveFields from '../chat/TicketMoveFields'
import LaunchCapsFields from '../chat/LaunchCapsFields'
import { TurnLimitField } from '../TurnLimitField'

/** A group run that started, as the dialog says it. */
export type GroupStoryRunStarted = GroupStoryRunStartedAnswer

export type GroupStoryRunDialogProps = {
  isOpen: boolean
  onClose: () => void
  /** The group story's title. */
  title: string
  /** The group it runs in, whose manager defaults the run starts from. */
  groupId?: string
  /** What running it would start, on the branches picked so far. */
  preview: GroupStoryRunPreview | undefined
  previewLoading?: boolean
  previewError?: string
  /** Each part's branch the person picked, by project id. */
  basePicks: Readonly<Record<string, string>>
  /** The host previews again with the new pick. */
  onPickBase: (projectId: string, branch: string) => void
  /** How every part works its features, as the person picked it; each story process's own until then. */
  featureProcessPick?: string
  /** The host previews again with the new pick, so the live tests offered match it. */
  onPickFeatureProcess: (processId: string) => void
  /** The app's model chip — the agent every part runs on. */
  renderModelChip?: (picked: LaunchModelChipSlot) => ReactNode
  /** Start the run; a rejection's reason is shown in the dialog. */
  onStart: (body: GroupStoryRunBody) => Promise<GroupStoryRunStarted>
  onOpenRun: (groupRunId: string) => void
  /** Open already started — for a fixed showcase state. */
  started?: GroupStoryRunStarted
  /** Where the ticket's move sits on the dialog. */
  ticketMoveLayout?: TicketMoveLayout
}

/**
 * Run a group story: its parts step by step with their stories and features,
 * each part's branch, the agent, a cap per part and the turn limit. It starts
 * one group run with no chat — followed on the group's Processes page and in
 * Needs you, where a chat for the whole group can be opened on it.
 */
export default function GroupStoryRunDialog({
  isOpen,
  onClose,
  title,
  groupId,
  preview,
  previewLoading = false,
  previewError,
  basePicks,
  onPickBase,
  featureProcessPick,
  onPickFeatureProcess,
  renderModelChip,
  onStart,
  onOpenRun,
  started: startedShown,
  ticketMoveLayout = TICKET_MOVE_DEFAULT_LAYOUT,
}: GroupStoryRunDialogProps) {
  const { pick, slot } = useLaunchAgentPick()
  const runner = launchAgentPickRunner(pick, 'api')
  const [turnLimitPick, setTurnLimitPick] = useState<{ limited: boolean; maxTurns: number }>()
  const turnStart = processLaunchTurnLimitView(runner)
  const turnLimit = turnLimitPick ?? turnStart
  const [capsTyped, setCapsTyped] = useState<LaunchCapsTyped>({})
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [started, setStarted] = useState<GroupStoryRunStarted | undefined>(startedShown)
  const [unticked, setUnticked] = useState<Record<string, boolean>>({})
  const [fakeDataPicks, setFakeDataPicks] = useState<Record<string, FakeDataInProduct>>({})
  const [liveCheckPicks, setLiveCheckPicks] = useState<GroupLaunchLiveCheckPicks>({})
  const [liveTestsOff, setLiveTestsOff] = useState<GroupLaunchLiveTestsOff>({})
  const [planningPick, setPlanningPick] = useState<boolean | undefined>(undefined)
  const planning = launchPlanningChoice(true, planningPick) ?? true
  const [supervisorPick, setSupervisorPick] = useState<boolean | undefined>(undefined)
  const supervisor = launchSupervisorChoice(supervisorPick, undefined)
  const manager = useLaunchManager({
    ...(groupId ? { scope: { kind: 'group' as const, groupId } } : {}),
    runSlot: slot,
  })

  const wasOpen = useRef(false)
  useEffect(() => {
    if (isOpen && !wasOpen.current) {
      setError(null)
      setStarted(startedShown)
      setUnticked({})
      setFakeDataPicks({})
      setLiveCheckPicks({})
      setLiveTestsOff({})
      setPlanningPick(undefined)
      setSupervisorPick(undefined)
    }
    wasOpen.current = isOpen
  }, [isOpen, startedShown])

  const problems = preview?.problems ?? []
  const capFields = launchCapFields({ typed: capsTyped })
  const capsMeta = launchCapsMetadata(capFields)
  const worstCase = launchWorstCaseLine({
    attempts:
      capsMeta.maxIterations ??
      Math.max(0, ...(preview?.legs ?? []).map((leg) => leg.defaultCaps?.maxIterations ?? 0)),
    count: preview?.legs.length ?? 0,
    of: 'leg',
  })
  const canStart =
    !busy &&
    !previewLoading &&
    preview !== undefined &&
    problems.length === 0 &&
    launchCapsValid(capFields) &&
    manager.view.valid
  const legsByStep = processGroupLaunchLegsByWave(preview)
  const fakeData = groupLaunchFakeDataChoices(preview?.legs ?? [], fakeDataPicks)
  const tickets = ticketMoveFields(preview?.ticketMoves)
  const ticketMoves = ticketMoveDecisionsOf(tickets, unticked)
  const toggleTicket = (ticketKey: string, ticked: boolean) =>
    setUnticked((prev) => ({ ...prev, [ticketKey]: !ticked }))
  const startedWords = started ? groupRunStartedWords(started) : undefined
  const ticketField = (
    <TicketMoveFields
      fields={tickets}
      unticked={unticked}
      onToggle={toggleTicket}
      disabled={busy}
    />
  )

  const start = () => {
    setBusy(true)
    setError(null)
    void onStart({
      ...launchAgentPickMetadata(pick),
      turnLimit: processTurnLimitOfView(turnLimit),
      ...capsMeta,
      ...(Object.keys(basePicks).length > 0 ? { baseBranches: { ...basePicks } } : {}),
      ...featureProcessMetadata(featureProcessPick),
      ...groupLaunchFakeDataMetadata(preview?.legs ?? [], fakeDataPicks),
      ...groupLaunchLiveCheckMetadata(preview?.legs ?? [], liveCheckPicks),
      ...groupLaunchLiveTestsMetadata(preview?.legs ?? [], liveTestsOff),
      ...launchPlanningMetadata(planning),
      ...launchSupervisorMetadata(supervisor),
      ...manager.metadata,
      ...(ticketMoves.length > 0 ? { ticketMoves } : {}),
    })
      .then(setStarted)
      .catch((err: unknown) => setError(extractErrorMessage(err, 'The run did not start.')))
      .finally(() => setBusy(false))
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="lg"
      title={started ? 'Started' : `Run “${title}”`}
      footer={
        started ? (
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={onClose}>
              Close
            </Button>
            <Button variant="primary" onClick={() => onOpenRun(started.groupRunId)}>
              Open the run
            </Button>
          </div>
        ) : (
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button variant="run" loading={busy} disabled={!canStart} onClick={start}>
              Start
            </Button>
          </div>
        )
      }
    >
      {startedWords ? (
        <div className="flex flex-col gap-2 text-[12.5px] text-(--text-secondary)">
          <p>{startedWords.message}</p>
          {startedWords.notMoved?.map((line) => (
            <Alert key={line} variant="info">
              {line}
            </Alert>
          ))}
          <p>Follow it on the group’s Processes page and in Needs you.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {error ? <Alert variant="error">{error}</Alert> : null}
          {ticketMoveLayout === 'top' ? ticketField : null}
          {preview?.buildMode === 'on-branch' ? (
            <span className="text-[12px] text-(--text-secondary)">
              {PROCESS_GROUP_ON_BRANCH_LINE}
            </span>
          ) : null}
          <div className="flex flex-col gap-2 rounded-md border border-(--border-subtle) bg-(--surface-base) px-2.5 py-2">
            {previewLoading && !preview ? (
              <span className="text-[12px] text-(--text-secondary)">Reading the projects…</span>
            ) : previewError || !preview ? (
              <span className="text-[12px] text-(--text-secondary)">
                {previewError ?? 'The run could not be previewed.'}
              </span>
            ) : (
              legsByStep.map((legs, i) => (
                <div key={i} className="flex flex-col gap-1.5">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-(--text-muted)">
                    {i === 0 ? 'Step 1 — starts at once' : `Step ${i + 1}`}
                  </span>
                  {legs.map((leg) => {
                    const waits = processGroupLegWaitsFor(preview, leg.dependsOn)
                    return (
                      <div key={leg.storyId} className="flex flex-col gap-1 pl-1">
                        <div className="flex flex-wrap items-baseline gap-2 text-[12.5px]">
                          <span className="font-medium text-(--text-primary)">
                            {leg.projectTitle}
                          </span>
                          <span className="min-w-0 truncate text-(--text-secondary)">
                            {leg.storyTitle ?? leg.storyId}
                          </span>
                          <span className="text-[10.5px] text-(--text-muted)">
                            {leg.features} feature{leg.features === 1 ? '' : 's'}
                          </span>
                        </div>
                        {fakeData[leg.projectId] ? (
                          <LaunchFakeDataChoice
                            value={fakeData[leg.projectId]}
                            busy={busy}
                            onChange={(value) =>
                              setFakeDataPicks((prev) => ({ ...prev, [leg.projectId]: value }))
                            }
                          />
                        ) : null}
                        <GroupLegLiveChecks
                          leg={leg}
                          picks={liveCheckPicks}
                          busy={busy}
                          onChange={(featureId, change) =>
                            setLiveCheckPicks((prev) =>
                              changeGroupLiveCheckPick(
                                preview?.legs ?? [],
                                prev,
                                leg.projectId,
                                featureId,
                                change,
                              ),
                            )
                          }
                        />
                        <GroupLegLiveTests
                          leg={leg}
                          off={liveTestsOff}
                          busy={busy}
                          onToggle={(featureId) =>
                            setLiveTestsOff((prev) =>
                              toggleGroupLiveTests(prev, leg.projectId, featureId),
                            )
                          }
                        />
                        {leg.baseBranches ? (
                          <div className="flex">
                            <BaseBranchChooser
                              options={leg.baseBranches}
                              {...(leg.baseBranch !== undefined ? { asked: leg.baseBranch } : {})}
                              picked={basePicks[leg.projectId]}
                              busy={busy}
                              onChoose={(branch) => onPickBase(leg.projectId, branch)}
                            />
                          </div>
                        ) : null}
                        {waits ? (
                          <span className="text-[11px] text-(--text-muted)">{waits}</span>
                        ) : null}
                        {[
                          ...(leg.alreadyDone ?? []),
                          ...(leg.followsOpenRun ? [leg.followsOpenRun] : []),
                        ].map((line) => (
                          <span key={line} className="text-[11px] text-(--status-review-soft-fg)">
                            {line}
                          </span>
                        ))}
                      </div>
                    )
                  })}
                </div>
              ))
            )}
          </div>

          {problems.length > 0 ? (
            <div
              role="alert"
              className="flex flex-col gap-1 rounded-md px-2.5 py-2 text-[12px]"
              style={{
                background: 'var(--status-stuck-soft-bg)',
                border: '1px solid var(--status-stuck-soft-border)',
                color: 'var(--status-stuck-soft-fg)',
              }}
            >
              {problems.map((p) => (
                <span key={p}>{p}</span>
              ))}
            </div>
          ) : null}

          {ticketMoveLayout === 'settings' ? ticketField : null}
          <div className="flex flex-wrap items-center gap-2">
            <FeatureProcessChooser
              choice={groupFeatureProcessChoice(featureProcessPick)}
              defaultChoice={groupFeatureProcessDefault()}
              busy={busy}
              onChoose={onPickFeatureProcess}
            />
            {renderModelChip ? renderModelChip(slot) : null}
            <RunSupervisorSwitch on={supervisor} disabled={busy} onSwitch={setSupervisorPick} />
          </div>
          <LaunchSupervisorHint on={supervisor} />
          <LaunchPlanFirstToggle value={planning} busy={busy} onChange={setPlanningPick} />
          <LaunchCapsFields
            fields={capFields}
            summary={launchCapsSummary(capsMeta)}
            {...(worstCase ? { worstCase } : {})}
            note={LAUNCH_CAPS_COPY.eachPart}
            busy={busy}
            onChange={(key, text) => setCapsTyped((prev) => ({ ...prev, [key]: text }))}
          />
          <LaunchManagerChip
            view={manager.view}
            modelSlot={manager.modelSlot}
            {...(renderModelChip ? { renderModelChip } : {})}
            busy={busy}
            onLimit={manager.onLimit}
            onAutonomy={manager.onAutonomy}
          />
          <TurnLimitField
            {...turnStart}
            limited={turnLimit.limited}
            maxTurns={turnLimit.maxTurns}
            disabled={busy}
            onChange={setTurnLimitPick}
          />
          <p className="text-[11.5px] text-(--text-muted)">
            No chat is opened: follow the run on the group’s Processes page and in Needs you, and
            open a chat for the whole group from it when you want one.
          </p>
        </div>
      )}
    </Modal>
  )
}
