import { useState, type ReactNode } from 'react'
import { useLaunchAgentPick } from '../../../headless/hooks/useLaunchAgentPick'
import {
  launchAgentPickMetadata,
  launchAgentPickRunner,
} from '../../../headless/utils/launchAgentPick'
import type { LaunchModelChipSlot } from '../../../headless/utils/launchAgentPickTypes'
import { Text, View } from 'react-native'

import {
  launchPlanningAsked,
  launchPlanningChoice,
  launchPlanningMetadata,
  launchManagerAsked,
  launchSupervisorAsked,
  launchSupervisorChoice,
  launchSupervisorMetadata,
  groupBaseBranchMetadata,
  groupLaunchFakeDataChoices,
  groupLaunchFakeDataMetadata,
  changeGroupLiveCheckPick,
  groupLaunchLiveCheckMetadata,
  groupLaunchLiveTestsMetadata,
  toggleGroupLiveTests,
  type GroupLaunchLiveCheckPicks,
  type GroupLaunchLiveTestsOff,
  LAUNCH_NOTE_MAX_CHARS,
  processGroupLaunchLegsByWave,
  processGroupLegWaitsFor,
  processGrantTurnLimitView,
  LAUNCH_CAPS_COPY,
  launchCapFields,
  launchCapsMetadata,
  launchCapsOfArgs,
  launchCapsOfDefaults,
  launchCapsSummary,
  launchCapsValid,
  launchWorstCaseLine,
  processTurnLimitOfView,
  startGroupWorkGrantSummary,
  ticketMoveDecisionsOf,
  ticketMoveFields,
  useProcessGroupLaunchPreview,
  type FakeDataInProduct,
  type PendingToolGrant,
  type LaunchCapsTyped,
  launchLegWaitsForMetadata,
  processWaitForDraftsOf,
  processWaitForDraftsProblem,
  type ProcessWaitForDrafts,
  featureProcessMetadata,
  groupFeatureProcessChoice,
  groupFeatureProcessDefault,
  useLaunchManager,
} from '../../../headless'
import { grantDecideErrorMessage } from '../../../headless/utils/pendingToolGrants'
import { runProposalArgs } from '../../../headless/utils/runProposalView'
import { groupWorkAskView, toolAskDecidedLine } from '../../../headless/utils/toolAskCard'
import type { ToolAskDecidedLine } from '../../../headless/utils/toolAskCardTypes'
import { nativeRadii, nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { Textarea } from '../../primitives/Textarea'
import { TurnLimitField } from '../TurnLimitField'
import LaunchCapsFields from './LaunchCapsFields'
import BaseBranchChooser from './BaseBranchChooser'
import FeatureProcessChooser from './FeatureProcessChooser'
import LaunchFakeDataChoice from './LaunchFakeDataChoice'
import LaunchPlanFirstToggle from './LaunchPlanFirstToggle'
import LaunchSupervisorHint from './LaunchSupervisorHint'
import LaunchManagerChip from './LaunchManagerChip'
import { RunSupervisorSwitch } from '../process/RunSupervisorSwitch'
import GroupLegLiveChecks from './GroupLegLiveChecks'
import GroupLegLiveTests from './GroupLegLiveTests'
import TicketMoveFields from './TicketMoveFields'
import ToolAskCard from './ToolAskCard'
import LaunchWaitFields from './LaunchWaitFields'

export type GroupWorkLaunchPanelProps = {
  /** The pending `startGroupWork` ask. */
  grant: PendingToolGrant
  /** The group the chat belongs to. */
  groupId?: string
  /** The app's model chip for this chat — the agent every project's work runs on. */
  renderModelChip?: (picked: LaunchModelChipSlot) => ReactNode
  /** The host's live card for a process run, opening it on press — shows a story's open run. */
  renderProcessRun?: (processRunId: string) => ReactNode
  onDecideLater: () => void
  /** The launch was decided — what its one line says. */
  onDecided?: (line: ToolAskDecidedLine) => void
}

/**
 * Native peer of
 * [web's `GroupWorkLaunchPanel`](../../../web/compound/chat/GroupWorkLaunchPanel.tsx).
 * The launch of one run across several projects, on the shared tool-ask card,
 * read before it starts: each
 * project with its story and what it waits for, in the order they run, every
 * reason it cannot start, and how each project others build on is merged when
 * its turn comes (merge or squash — you still approve each of those merges).
 */
export default function GroupWorkLaunchPanel({
  grant,
  groupId,
  renderModelChip,
  renderProcessRun,
  onDecideLater,
  onDecided,
}: GroupWorkLaunchPanelProps) {
  const { theme, status } = useNativeTheme()
  const summary = startGroupWorkGrantSummary(grant)
  const launchGroupId = groupId ?? summary.groupId
  const [featureProcessPick, setFeatureProcessPick] = useState<string | undefined>(undefined)
  const { preview, isLoaded, loadError } = useProcessGroupLaunchPreview({
    groupId: launchGroupId,
    legs: summary.legs,
    groupStoryId: summary.groupStoryId,
    featureProcessId: featureProcessPick,
  })
  const [note, setNote] = useState('')
  const [unticked, setUnticked] = useState<Record<string, boolean>>({})
  // The agent this WORK runs on — the API or a CLI, a model — seeded from the
  // chat by the chip and sent with the decision, never written back to the
  // conversation.
  const { pick: agentPick, slot: chipSlot } = useLaunchAgentPick()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const turnLimitStart = processGrantTurnLimitView(
    summary.turnLimit,
    launchAgentPickRunner(agentPick, summary.runner ?? grant.chatRunner),
  )
  const [turnLimitPick, setTurnLimitPick] = useState<
    { limited: boolean; maxTurns: number } | undefined
  >(undefined)
  const turnLimit = turnLimitPick ?? turnLimitStart
  // Each project's branch to work off — the person's pick, else what the
  // agent asked, else that project's current branch.
  const [basePicks, setBasePicks] = useState<Record<string, string>>({})
  const baseBranchMeta = groupBaseBranchMetadata(preview?.legs ?? [], basePicks)
  const [fakeDataPicks, setFakeDataPicks] = useState<Record<string, FakeDataInProduct>>({})
  const [planningPick, setPlanningPick] = useState<boolean | undefined>(undefined)
  const planningAsked = launchPlanningAsked(runProposalArgs(grant))
  const planning = launchPlanningChoice(true, planningPick, planningAsked) ?? true
  const [supervisorPick, setSupervisorPick] = useState<boolean | undefined>(undefined)
  const supervisorAsked = launchSupervisorAsked(runProposalArgs(grant))
  const supervisor = launchSupervisorChoice(supervisorPick, supervisorAsked)
  const [liveCheckPicks, setLiveCheckPicks] = useState<GroupLaunchLiveCheckPicks>({})
  const [liveTestsOff, setLiveTestsOff] = useState<GroupLaunchLiveTestsOff>({})
  const manager = useLaunchManager({
    ...(launchGroupId ? { scope: { kind: 'group' as const, groupId: launchGroupId } } : {}),
    asked: launchManagerAsked(runProposalArgs(grant)),
    runSlot: chipSlot,
  })
  const fakeData = groupLaunchFakeDataChoices(preview?.legs ?? [], fakeDataPicks)
  const [capsTyped, setCapsTyped] = useState<LaunchCapsTyped>({})
  const capFields = launchCapFields({
    asked: launchCapsOfArgs(runProposalArgs(grant)),
    typed: capsTyped,
  })
  const capsMeta = launchCapsMetadata(capFields)
  const worstCase = launchWorstCaseLine({
    attempts:
      capsMeta.maxIterations ??
      Math.max(0, ...(preview?.legs ?? []).map((leg) => leg.defaultCaps?.maxIterations ?? 0)),
    count: preview?.legs.length ?? 0,
    of: 'leg',
  })

  const [waitPicks, setWaitPicks] = useState<Record<string, ProcessWaitForDrafts>>({})
  const legWait = (projectId: string): ProcessWaitForDrafts =>
    waitPicks[projectId] ?? processWaitForDraftsOf(summary.legWaitsFor?.[projectId])
  const waitProblems = (preview?.legs ?? []).flatMap((leg) => {
    const problem = processWaitForDraftsProblem(legWait(leg.projectId))
    return problem ? [problem] : []
  })
  const waitProjects = (preview?.legs ?? []).map((leg) => ({
    id: leg.projectId,
    title: leg.projectTitle,
  }))

  const problems = preview?.problems ?? []
  const canStart =
    isLoaded && preview !== undefined && problems.length === 0 && waitProblems.length === 0
  const view = groupWorkAskView(summary, runProposalArgs(grant), preview?.buildMode)
  const tickets = ticketMoveFields(preview?.ticketMoves)
  const ticketMoves = ticketMoveDecisionsOf(tickets, unticked)
  const toggleTicket = (ticketKey: string, ticked: boolean) =>
    setUnticked((prev) => ({ ...prev, [ticketKey]: !ticked }))

  const decide = (decision: 'once' | 'deny') => {
    setBusy(true)
    setError(null)
    const trimmed = note.trim()
    void grant
      .decide(
        decision,
        decision === 'once'
          ? {
              ...(trimmed ? { note: trimmed } : {}),
              turnLimit: processTurnLimitOfView(turnLimit),
              ...capsMeta,
              ...launchAgentPickMetadata(agentPick),
              ...(baseBranchMeta ?? {}),
              ...featureProcessMetadata(featureProcessPick),
              ...groupLaunchFakeDataMetadata(preview?.legs ?? [], fakeDataPicks),
              ...launchPlanningMetadata(planning, planningAsked),
              ...launchSupervisorMetadata(supervisor, supervisorAsked),
              ...manager.metadata,
              ...groupLaunchLiveCheckMetadata(preview?.legs ?? [], liveCheckPicks),
              ...groupLaunchLiveTestsMetadata(preview?.legs ?? [], liveTestsOff),
              ...(ticketMoves.length > 0 ? { ticketMoves } : {}),
              ...launchLegWaitsForMetadata(waitPicks),
            }
          : undefined,
      )
      .then(() => onDecided?.(toolAskDecidedLine(view, decision)))
      .catch((err: unknown) => {
        setBusy(false)
        setError(grantDecideErrorMessage(err))
      })
  }

  const legsByWave = processGroupLaunchLegsByWave(preview)

  return (
    <View style={{ margin: nativeSpace[3] }}>
      <ToolAskCard
        view={view}
        busy={busy}
        error={error}
        ready={canStart && launchCapsValid(capFields) && manager.view.valid}
        onApprove={() => decide('once')}
        onDeny={() => decide('deny')}
        onLater={onDecideLater}
      >
        <TicketMoveFields
          fields={tickets}
          unticked={unticked}
          onToggle={toggleTicket}
          disabled={busy}
        />
        <View
          style={{
            gap: nativeSpace[2],
            paddingHorizontal: 10,
            paddingVertical: 8,
            borderRadius: nativeRadii[2],
            borderWidth: 1,
            borderColor: theme.border.subtle,
            backgroundColor: theme.surface.base,
          }}
        >
          {!isLoaded ? (
            <Text style={{ fontSize: 12, color: theme.text.secondary }}>Reading the projects…</Text>
          ) : loadError || !preview ? (
            <Text style={{ fontSize: 12, color: theme.text.secondary }}>
              {launchGroupId
                ? 'The launch could not be previewed.'
                : 'The ask names no group to start the work in.'}
            </Text>
          ) : (
            legsByWave.map((wave, i) => (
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
                {wave.map((leg) => {
                  const waitsFor = processGroupLegWaitsFor(preview, leg.dependsOn)
                  return (
                    <View key={leg.storyId} style={{ gap: 4, paddingLeft: 4 }}>
                      <View
                        style={{
                          flexDirection: 'row',
                          flexWrap: 'wrap',
                          alignItems: 'center',
                          gap: nativeSpace[2],
                        }}
                      >
                        <Text
                          style={{ fontSize: 12.5, fontWeight: '500', color: theme.text.primary }}
                        >
                          {leg.projectTitle}
                        </Text>
                        <Text
                          numberOfLines={1}
                          style={{ flexShrink: 1, fontSize: 12.5, color: theme.text.secondary }}
                        >
                          {leg.storyTitle ?? leg.storyId}
                        </Text>
                        <Text style={{ fontSize: 10.5, color: theme.text.muted }}>
                          {`${leg.features} feature${leg.features === 1 ? '' : 's'}`}
                        </Text>
                      </View>
                      {leg.defaultCaps ? (
                        <Text style={{ fontSize: 11, color: theme.text.muted }}>
                          {LAUNCH_CAPS_COPY.projectDefault(
                            launchCapsSummary(launchCapsOfDefaults(leg.defaultCaps)),
                          )}
                        </Text>
                      ) : null}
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
                      <BaseBranchChooser
                        options={leg.baseBranches}
                        {...(leg.baseBranch !== undefined ? { asked: leg.baseBranch } : {})}
                        picked={basePicks[leg.projectId]}
                        busy={busy}
                        onChoose={(branch) =>
                          setBasePicks((prev) => ({ ...prev, [leg.projectId]: branch }))
                        }
                      />
                      <LaunchWaitFields
                        drafts={legWait(leg.projectId)}
                        onChange={(next) =>
                          setWaitPicks((prev) => ({ ...prev, [leg.projectId]: next }))
                        }
                        {...(processWaitForDraftsProblem(legWait(leg.projectId))
                          ? { problem: processWaitForDraftsProblem(legWait(leg.projectId)) }
                          : {})}
                        projects={waitProjects.filter((p) => p.id !== leg.projectId)}
                        busy={busy}
                      />
                      {waitsFor ? (
                        <Text style={{ fontSize: 11, color: theme.text.muted }}>{waitsFor}</Text>
                      ) : null}
                      {[
                        ...(leg.alreadyDone ?? []),
                        ...(leg.followsOpenRun ? [leg.followsOpenRun] : []),
                      ].map((line) => (
                        <Text key={line} style={{ fontSize: 11, color: status.review.softFg }}>
                          {line}
                        </Text>
                      ))}
                      {leg.openRunId && renderProcessRun ? renderProcessRun(leg.openRunId) : null}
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
              paddingHorizontal: 10,
              paddingVertical: 8,
              borderRadius: nativeRadii[2],
              borderWidth: 1,
              backgroundColor: status.stuck.softBg,
              borderColor: status.stuck.softBorder,
            }}
          >
            {problems.map((p) => (
              <Text key={p} style={{ fontSize: 12, color: status.stuck.softFg }}>
                {p}
              </Text>
            ))}
          </View>
        ) : null}

        {summary.note ? (
          <Text
            style={{
              fontSize: 11.5,
              lineHeight: 18,
              color: theme.text.secondary,
              borderRadius: nativeRadii[2],
              borderWidth: 1,
              borderColor: theme.border.subtle,
              backgroundColor: theme.surface.base,
              paddingHorizontal: 8,
              paddingVertical: 6,
            }}
          >
            <Text style={{ fontWeight: '600' }}>From the agent: </Text>
            {summary.note}
          </Text>
        ) : null}

        <View style={{ gap: nativeSpace[2] }}>
          <FeatureProcessChooser
            choice={groupFeatureProcessChoice(featureProcessPick)}
            defaultChoice={groupFeatureProcessDefault()}
            busy={busy}
            onChoose={setFeatureProcessPick}
          />
          {renderModelChip ? renderModelChip(chipSlot) : null}
          <RunSupervisorSwitch on={supervisor} disabled={busy} onSwitch={setSupervisorPick} />
          <TurnLimitField
            {...turnLimitStart}
            limited={turnLimit.limited}
            maxTurns={turnLimit.maxTurns}
            disabled={busy}
            onChange={setTurnLimitPick}
          />
          <LaunchPlanFirstToggle value={planning} busy={busy} onChange={setPlanningPick} />
          <LaunchCapsFields
            fields={capFields}
            summary={launchCapsSummary(capsMeta)}
            {...(worstCase ? { worstCase } : {})}
            note={LAUNCH_CAPS_COPY.legsDefault}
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
          <Textarea
            rows={2}
            value={note}
            onChangeText={setNote}
            disabled={busy}
            maxLength={LAUNCH_NOTE_MAX_CHARS}
            placeholder="A note every project’s agent reads (optional)"
            accessibilityLabel="A note for every project's agent"
          />
        </View>
        <LaunchSupervisorHint on={supervisor} />
      </ToolAskCard>
    </View>
  )
}
