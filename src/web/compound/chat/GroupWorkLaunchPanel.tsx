import { useState, type ReactNode } from 'react'
import { useLaunchAgentPick } from '../../../headless/hooks/useLaunchAgentPick'
import {
  launchAgentPickMetadata,
  launchAgentPickRunner,
} from '../../../headless/utils/launchAgentPick'
import type { LaunchModelChipSlot } from '../../../headless/utils/launchAgentPickTypes'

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
import { Textarea } from '../../primitives/Textarea'
import { IconChevron } from '../../icons'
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
  /** The host's live card for a process run, opening it on click — shows a story's open run. */
  renderProcessRun?: (processRunId: string) => ReactNode
  onDecideLater: () => void
  /** The launch was decided — what its one line says. */
  onDecided?: (line: ToolAskDecidedLine) => void
}

/**
 * The launch of one run across several projects, on the shared tool-ask card,
 * read before it starts: each
 * project with its story and what it waits for, in the order they run, every
 * reason it cannot start (a story's open run shown as its card), the features
 * an earlier run already delivered, and how each project others build on is merged when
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
  const summary = startGroupWorkGrantSummary(grant)
  const launchGroupId = groupId ?? summary.groupId
  // How every leg works its features — the person's pick, never the agent's,
  // as on a single launch. The preview is read again with it.
  const [featureProcessPick, setFeatureProcessPick] = useState<string | undefined>(undefined)
  const { preview, isLoaded, loadError } = useProcessGroupLaunchPreview({
    groupId: launchGroupId,
    legs: summary.legs,
    groupStoryId: summary.groupStoryId,
    featureProcessId: featureProcessPick,
  })
  const [note, setNote] = useState('')
  const [unticked, setUnticked] = useState<Record<string, boolean>>({})
  const [noteOpen, setNoteOpen] = useState(false)
  const [agentNoteOpen, setAgentNoteOpen] = useState(false)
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
  const manager = useLaunchManager({
    ...(launchGroupId ? { scope: { kind: 'group' as const, groupId: launchGroupId } } : {}),
    asked: launchManagerAsked(runProposalArgs(grant)),
    runSlot: chipSlot,
  })
  const fakeData = groupLaunchFakeDataChoices(preview?.legs ?? [], fakeDataPicks)
  const [liveCheckPicks, setLiveCheckPicks] = useState<GroupLaunchLiveCheckPicks>({})
  const [liveTestsOff, setLiveTestsOff] = useState<GroupLaunchLiveTestsOff>({})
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
    <div className="m-3 flex max-h-[min(70vh,640px)] min-h-0 flex-col">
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
        <div className="flex flex-col gap-2 rounded-md border border-(--border-subtle) bg-(--surface-base) px-2.5 py-2">
          {!isLoaded ? (
            <span className="text-[12px] text-(--text-secondary)">Reading the projects…</span>
          ) : loadError || !preview ? (
            <span className="text-[12px] text-(--text-secondary)">
              {launchGroupId
                ? 'The launch could not be previewed.'
                : 'The ask names no group to start the work in.'}
            </span>
          ) : (
            legsByWave.map((wave, i) => (
              <div key={i} className="flex flex-col gap-1.5">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-(--text-muted)">
                  {i === 0 ? 'Starts at once' : `Then — step ${i + 1}`}
                </span>
                {wave.map((leg) => (
                  <div key={leg.storyId} className="flex flex-col gap-1 pl-1">
                    <div className="flex flex-wrap items-baseline gap-2 text-[12.5px]">
                      <span className="font-medium text-(--text-primary)">{leg.projectTitle}</span>
                      <span className="min-w-0 truncate text-(--text-secondary)">
                        {leg.storyTitle ?? leg.storyId}
                      </span>
                      <span className="text-[10.5px] text-(--text-muted)">
                        {leg.features} feature{leg.features === 1 ? '' : 's'}
                      </span>
                    </div>
                    {leg.defaultCaps ? (
                      <span className="text-[11px] text-(--text-muted)">
                        {LAUNCH_CAPS_COPY.projectDefault(
                          launchCapsSummary(launchCapsOfDefaults(leg.defaultCaps)),
                        )}
                      </span>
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
                    {leg.baseBranches ? (
                      <div className="flex">
                        <BaseBranchChooser
                          options={leg.baseBranches}
                          {...(leg.baseBranch !== undefined ? { asked: leg.baseBranch } : {})}
                          picked={basePicks[leg.projectId]}
                          busy={busy}
                          onChoose={(branch) =>
                            setBasePicks((prev) => ({ ...prev, [leg.projectId]: branch }))
                          }
                        />
                      </div>
                    ) : null}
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
                    {processGroupLegWaitsFor(preview, leg.dependsOn) ? (
                      <span className="text-[11px] text-(--text-muted)">
                        {processGroupLegWaitsFor(preview, leg.dependsOn)}
                      </span>
                    ) : null}
                    {[
                      ...(leg.alreadyDone ?? []),
                      ...(leg.followsOpenRun ? [leg.followsOpenRun] : []),
                    ].map((line) => (
                      <span key={line} className="text-[11px] text-(--status-review-soft-fg)">
                        {line}
                      </span>
                    ))}
                    {leg.openRunId && renderProcessRun ? renderProcessRun(leg.openRunId) : null}
                  </div>
                ))}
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

        {summary.note ? (
          <div className="flex flex-col gap-1">
            <button
              type="button"
              aria-expanded={agentNoteOpen}
              onClick={() => setAgentNoteOpen((v) => !v)}
              className="inline-flex w-fit items-center gap-1.5 rounded-full border border-(--border-default) bg-(--surface-base) px-2.5 py-1 text-[11.5px] text-(--text-secondary) hover:border-(--border-strong) hover:text-(--text-primary)"
            >
              <IconChevron
                className={`w-3 h-3 transition-transform ${agentNoteOpen ? 'rotate-90' : ''}`}
              />
              Note from the agent
            </button>
            {agentNoteOpen ? (
              <p className="rounded border border-(--border-subtle) bg-(--surface-base) px-2 py-1.5 text-[11.5px] leading-relaxed text-(--text-secondary)">
                {summary.note}
              </p>
            ) : null}
          </div>
        ) : null}

        <div className="flex flex-wrap items-center gap-2">
          <FeatureProcessChooser
            choice={groupFeatureProcessChoice(featureProcessPick)}
            defaultChoice={groupFeatureProcessDefault()}
            busy={busy}
            onChoose={setFeatureProcessPick}
          />
          {renderModelChip ? renderModelChip(chipSlot) : null}
          <RunSupervisorSwitch on={supervisor} disabled={busy} onSwitch={setSupervisorPick} />
        </div>
        <LaunchSupervisorHint on={supervisor} />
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
        {noteOpen ? (
          <label className="flex flex-col gap-1">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-(--text-muted)">
              Note for every project{' '}
              <span className="font-normal normal-case tracking-normal">
                — goes into each agent’s opening prompt
              </span>
            </span>
            <Textarea
              rows={2}
              value={note}
              disabled={busy}
              maxLength={LAUNCH_NOTE_MAX_CHARS}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Anything every project’s agent should know…"
            />
          </label>
        ) : (
          <button
            type="button"
            onClick={() => setNoteOpen(true)}
            disabled={busy}
            className="inline-flex w-fit items-center gap-1.5 rounded-full border border-dashed border-(--border-strong) px-2.5 py-1 text-[11.5px] text-(--text-muted) hover:border-(--accent-primary) hover:text-(--text-primary)"
          >
            <span aria-hidden className="text-[13px] leading-none">
              +
            </span>
            Add a note for every project
          </button>
        )}
      </ToolAskCard>
    </div>
  )
}
