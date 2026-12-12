import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ScrollView, Text, View } from 'react-native'

import {
  launchPlanningChoice,
  launchPlanningMetadata,
  launchSupervisorChoice,
  useLaunchManager,
  launchSupervisorMetadata,
  extractErrorMessage,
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
  featureProcessMetadata,
  groupFeatureProcessChoice,
  groupFeatureProcessDefault,
} from '../../../headless'
import { nativeRadii, nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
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

export type GroupStoryRunStarted = GroupStoryRunStartedAnswer

export type GroupStoryRunDialogProps = {
  isOpen: boolean
  onClose: () => void
  title: string
  /** The group it runs in, whose manager defaults the run starts from. */
  groupId?: string
  preview: GroupStoryRunPreview | undefined
  previewLoading?: boolean
  previewError?: string
  basePicks: Readonly<Record<string, string>>
  onPickBase: (projectId: string, branch: string) => void
  /** How every part works its features, as the person picked it; each story process's own until then. */
  featureProcessPick?: string
  /** The host previews again with the new pick, so the live tests offered match it. */
  onPickFeatureProcess: (processId: string) => void
  renderModelChip?: (picked: LaunchModelChipSlot) => ReactNode
  onStart: (body: GroupStoryRunBody) => Promise<GroupStoryRunStarted>
  onOpenRun: (groupRunId: string) => void
  started?: GroupStoryRunStarted
  ticketMoveLayout?: TicketMoveLayout
}

/**
 * Native peer of
 * [web's `GroupStoryRunDialog`](../../../web/compound/groupStories/GroupStoryRunDialog.tsx):
 * run a group story — its parts step by step, each part's branch, the agent, a
 * cap per part, the turn limit — as one group run with no chat.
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
  const { theme, status } = useNativeTheme()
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
  const muted = { fontSize: 12, color: theme.text.muted }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="lg"
      fillHeight={!started}
      title={started ? 'Started' : `Run “${title}”`}
      footer={
        <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: nativeSpace[2] }}>
          <Button variant="secondary" onPress={onClose}>
            {started ? 'Close' : 'Cancel'}
          </Button>
          {started ? (
            <Button variant="primary" onPress={() => onOpenRun(started.groupRunId)}>
              Open the run
            </Button>
          ) : (
            <Button variant="run" loading={busy} disabled={!canStart} onPress={start}>
              Start
            </Button>
          )}
        </View>
      }
    >
      {startedWords ? (
        <View style={{ gap: nativeSpace[2] }}>
          <Text style={{ fontSize: 13, color: theme.text.secondary }}>{startedWords.message}</Text>
          {startedWords.notMoved?.map((line) => (
            <Alert key={line} variant="info">
              {line}
            </Alert>
          ))}
          <Text style={{ fontSize: 13, color: theme.text.secondary }}>
            Follow it on the group’s Processes page and in Needs you.
          </Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={{ gap: nativeSpace[3] }}>
          {error ? <Alert variant="error">{error}</Alert> : null}
          {ticketMoveLayout === 'top' ? ticketField : null}
          {preview?.buildMode === 'on-branch' ? (
            <Text style={muted}>{PROCESS_GROUP_ON_BRANCH_LINE}</Text>
          ) : null}
          <View
            style={{
              gap: nativeSpace[2],
              padding: nativeSpace[3],
              borderRadius: nativeRadii[2],
              borderWidth: 1,
              borderColor: theme.border.subtle,
              backgroundColor: theme.surface.base,
            }}
          >
            {previewLoading && !preview ? (
              <Text style={muted}>Reading the projects…</Text>
            ) : previewError || !preview ? (
              <Text style={muted}>{previewError ?? 'The run could not be previewed.'}</Text>
            ) : (
              legsByStep.map((legs, i) => (
                <View key={i} style={{ gap: 6 }}>
                  <Text
                    style={{
                      fontSize: 11,
                      fontWeight: '600',
                      letterSpacing: 0.6,
                      textTransform: 'uppercase',
                      color: theme.text.muted,
                    }}
                  >
                    {i === 0 ? 'Step 1 — starts at once' : `Step ${i + 1}`}
                  </Text>
                  {legs.map((leg) => {
                    const waits = processGroupLegWaitsFor(preview, leg.dependsOn)
                    return (
                      <View key={leg.storyId} style={{ gap: 4 }}>
                        <Text
                          style={{ fontSize: 14, fontWeight: '500', color: theme.text.primary }}
                        >
                          {leg.projectTitle}
                        </Text>
                        <Text
                          numberOfLines={2}
                          style={{ fontSize: 13, color: theme.text.secondary }}
                        >
                          {`${leg.storyTitle ?? leg.storyId} · ${leg.features} feature${leg.features === 1 ? '' : 's'}`}
                        </Text>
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
                          <BaseBranchChooser
                            options={leg.baseBranches}
                            {...(leg.baseBranch !== undefined ? { asked: leg.baseBranch } : {})}
                            picked={basePicks[leg.projectId]}
                            busy={busy}
                            onChoose={(branch) => onPickBase(leg.projectId, branch)}
                          />
                        ) : null}
                        {waits ? <Text style={muted}>{waits}</Text> : null}
                        {[
                          ...(leg.alreadyDone ?? []),
                          ...(leg.followsOpenRun ? [leg.followsOpenRun] : []),
                        ].map((line) => (
                          <Text key={line} style={{ fontSize: 11, color: status.review.softFg }}>
                            {line}
                          </Text>
                        ))}
                      </View>
                    )
                  })}
                </View>
              ))
            )}
          </View>
          {problems.length > 0 ? (
            <View
              accessibilityRole="alert"
              style={{
                gap: 4,
                padding: nativeSpace[3],
                borderRadius: nativeRadii[2],
                borderWidth: 1,
                backgroundColor: status.stuck.softBg,
                borderColor: status.stuck.softBorder,
              }}
            >
              {problems.map((p) => (
                <Text key={p} style={{ fontSize: 12.5, color: status.stuck.softFg }}>
                  {p}
                </Text>
              ))}
            </View>
          ) : null}
          {ticketMoveLayout === 'settings' ? ticketField : null}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: nativeSpace[2] }}>
            <FeatureProcessChooser
              choice={groupFeatureProcessChoice(featureProcessPick)}
              defaultChoice={groupFeatureProcessDefault()}
              busy={busy}
              onChoose={onPickFeatureProcess}
            />
            {renderModelChip ? renderModelChip(slot) : null}
            <RunSupervisorSwitch on={supervisor} disabled={busy} onSwitch={setSupervisorPick} />
          </View>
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
          <Text style={muted}>
            No chat is opened: follow the run on the group’s Processes page and in Needs you, and
            open a chat for the whole group from it when you want one.
          </Text>
        </ScrollView>
      )}
    </Modal>
  )
}
