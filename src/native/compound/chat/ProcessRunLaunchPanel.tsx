import { useMemo, useRef, useState, type ReactNode } from 'react'
import type { WorkScope } from 'thefactory-tools/types'
import { workScopeKey } from 'thefactory-tools/utils'
import { Pressable, Text, View, type ScrollView } from 'react-native'

import {
  LAUNCH_HOW_IT_RUNS_HEADING,
  PROCESS_LAUNCH_COPY,
  baseBranchChoice,
  baseBranchMetadata,
  launchCapFields,
  launchCapsMetadata,
  launchCapsOfArgs,
  launchCapsSummary,
  launchCapsValid,
  launchFakeDataChoice,
  launchFakeDataMetadata,
  launchFakeDataOffered,
  launchProcessPickers,
  launchManagerAsked,
  launchSupervisorAsked,
  launchSupervisorChoice,
  launchSupervisorMetadata,
  launchWorstCaseLine,
  pressProcessLaunch,
  processGrantTurnLimitView,
  processLaunchGapsLine,
  processLaunchProblemTone,
  processLaunchVariants,
  processRunAskView,
  processTurnLimitOfView,
  startProcessRunGrantSummary,
  useLaunchManager,
  useLaunchableProcesses,
  useStorylessProcesses,
  useProcessRunLaunch,
  useProjectNotes,
  useToolsFiles,
  processInputsPickToolsFiles,
  toolsOwnerOfScope,
  type FakeDataInProduct,
  type LaunchCapsTyped,
  type ProcessLaunchFocus,
  type PendingToolGrant,
} from '../../../headless'
import { processLaunchDrafts } from '../../../headless/hooks/processLaunchDrafts'
import { useLaunchAgentPick } from '../../../headless/hooks/useLaunchAgentPick'
import { LAUNCH_NOTE_MAX_CHARS } from '../../../headless/utils/approvalGrant'
import type { PendingToolGrantDecision } from '../../../headless/utils/chatTypes'
import {
  launchAgentPickMetadata,
  launchAgentPickRunner,
  launchModelChipSlotOf,
} from '../../../headless/utils/launchAgentPick'
import type { LaunchModelChipSlot } from '../../../headless/utils/launchAgentPickTypes'
import { grantDecideErrorMessage } from '../../../headless/utils/pendingToolGrants'
import { runProposalArgs } from '../../../headless/utils/runProposalView'
import { toolAskDecidedLine } from '../../../headless/utils/toolAskCard'
import type { ToolAskDecidedLine } from '../../../headless/utils/toolAskCardTypes'
import { nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { Textarea } from '../../primitives/Textarea'
import { TurnLimitField } from '../TurnLimitField'
import { RunSupervisorSwitch } from '../process/RunSupervisorSwitch'
import BaseBranchChooser from './BaseBranchChooser'
import LaunchCapsFields from './LaunchCapsFields'
import LaunchFakeDataChoice from './LaunchFakeDataChoice'
import LaunchGroupStoryChooser from './LaunchGroupStoryChooser'
import LaunchManagerChip from './LaunchManagerChip'
import LaunchSupervisorHint from './LaunchSupervisorHint'
import ProcessLaunchFields from './ProcessLaunchFields'
import ToolAskCard from './ToolAskCard'

export type ProcessRunLaunchPanelProps = {
  /** The pending `startProcessRun` ask, or a page's launch of a process. */
  grant: PendingToolGrant
  /** Where the run would start: a project, or a group. */
  scope?: WorkScope
  /** Why this launch was refused when it was last started, for the card to say. */
  refused?: string
  renderModelChip?: (picked: LaunchModelChipSlot) => ReactNode
  /** Leave the ask waiting; a page's own launch has nothing to come back to, and omits it. */
  onDecideLater?: () => void
  onDecided?: (line: ToolAskDecidedLine) => void
  /** Push a variant's own screen, on a screen of its own rather than in a chat. */
  onOpenVariant?: (inputName: string, variantKey: string) => void
  /** Where the form is kept, for a screen pushed over it to reach. */
  launchKey?: string
}

/** Native peer of web's `ProcessRunLaunchPanel`: the launch card of a process that starts from a form. */
export default function ProcessRunLaunchPanel({
  grant,
  scope,
  refused,
  renderModelChip,
  onDecideLater,
  onDecided,
  onOpenVariant,
  launchKey,
}: ProcessRunLaunchPanelProps) {
  const { theme } = useNativeTheme()
  const summary = startProcessRunGrantSummary(grant)
  const asked = useMemo(() => summary.inputValues, [JSON.stringify(summary.inputValues)]) // eslint-disable-line react-hooks/exhaustive-deps
  const key = launchKey ?? `${scope ? workScopeKey(scope) : ''}:${grant.id}`
  const [groupStoryPick, setGroupStoryPick] = useState<string | undefined>(undefined)
  const launch = useProcessRunLaunch({
    key,
    scope,
    processId: summary.processId,
    asked,
    ...(groupStoryPick ? { groupStoryId: groupStoryPick } : {}),
  })
  const { form, refusal, repos, draft, setDraft, inputValues, problem, marked, gaps } = launch
  const [focus, setFocus] = useState<ProcessLaunchFocus>()
  const scrollRef = useRef<ScrollView>(null)
  const launchable = useLaunchableProcesses(scope)
  const storyless = useStorylessProcesses(scope)
  const launched = launchable.find((process) => process.id === summary.processId)
  const processChoices = launchProcessPickers(launched, storyless, inputValues)
  const { notes } = useProjectNotes(scope?.kind === 'project' ? scope.projectId : undefined)
  const { roots: toolsRoots } = useToolsFiles(
    processInputsPickToolsFiles(form?.inputs) ? toolsOwnerOfScope(scope) : undefined,
  )
  const { pick: agentPick, slot: chipSlot } = useLaunchAgentPick()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [note, setNote] = useState('')
  const [noteOpen, setNoteOpen] = useState(false)
  const [basePick, setBasePick] = useState<string | undefined>(undefined)
  const [capsTyped, setCapsTyped] = useState<LaunchCapsTyped>({})
  const [turnLimitPick, setTurnLimitPick] = useState<
    { limited: boolean; maxTurns: number } | undefined
  >(undefined)
  const runner = launchAgentPickRunner(agentPick, summary.runner ?? grant.chatRunner)
  const turnLimitStart = processGrantTurnLimitView(summary.turnLimit, runner)
  const turnLimit = turnLimitPick ?? turnLimitStart
  const capFields = launchCapFields({
    asked: launchCapsOfArgs(runProposalArgs(grant)),
    ...(form?.defaultCaps ? { defaults: form.defaultCaps } : {}),
    ...(launched?.defaultSpendUsdCap !== undefined
      ? { processSpendUsdCap: launched.defaultSpendUsdCap }
      : {}),
    typed: capsTyped,
  })
  const capsMeta = launchCapsMetadata(capFields)
  const [fakeDataPick, setFakeDataPick] = useState<FakeDataInProduct | undefined>(undefined)
  const fakeData = launchFakeDataChoice(launchFakeDataOffered(form?.proposal), fakeDataPick)
  const [supervisorPick, setSupervisorPick] = useState<boolean | undefined>(undefined)
  const supervisorAsked = launchSupervisorAsked(runProposalArgs(grant))
  const supervisor = launchSupervisorChoice(supervisorPick, supervisorAsked)
  const runChipSlot = launchModelChipSlotOf(chipSlot, summary)
  const manager = useLaunchManager({
    ...(scope ? { scope } : {}),
    asked: launchManagerAsked(runProposalArgs(grant)),
    runSlot: runChipSlot,
  })
  const baseBranch = baseBranchChoice(form?.baseBranches, summary.baseBranch, basePick)
  const variantCount = (form?.inputs ?? [])
    .filter((input) => input.kind === 'variants')
    .reduce((n, input) => n + (draft ? processLaunchVariants(draft, input.name).length : 0), 0)
  const worstCase = launchWorstCaseLine({
    attempts: capsMeta.maxIterations,
    count: variantCount,
    of: 'variant',
  })
  const view = processRunAskView(form?.proposal.name)

  const decide = (decision: PendingToolGrantDecision) => {
    setBusy(true)
    setError(null)
    const trimmed = note.trim()
    void grant
      .decide(
        decision,
        decision === 'once'
          ? {
              inputValues,
              ...(summary.title ? { title: summary.title } : {}),
              ...(trimmed ? { note: trimmed } : {}),
              ...launchAgentPickMetadata(agentPick),
              turnLimit: processTurnLimitOfView(turnLimit),
              ...capsMeta,
              ...baseBranchMetadata(baseBranch),
              ...launchFakeDataMetadata(fakeData),
              ...launchSupervisorMetadata(supervisor, supervisorAsked),
              ...manager.metadata,
              ...(groupStoryPick ? { groupStoryId: groupStoryPick } : {}),
            }
          : undefined,
      )
      .then(() => {
        processLaunchDrafts.clear(key)
        onDecided?.(toolAskDecidedLine(view, decision))
      })
      .catch((err: unknown) => {
        setBusy(false)
        setError(grantDecideErrorMessage(err))
      })
  }

  const named = refusal === undefined && gaps.length > 0
  const cardProblem = refusal ?? (named ? processLaunchGapsLine(gaps) : problem?.message)
  const problemFields = named
    ? {
        lead: PROCESS_LAUNCH_COPY.stillNeeded,
        fields: gaps.map((gap) => ({ key: gap.fieldKey, name: gap.name })),
        onPick: (fieldKey: string) => {
          const gap = gaps.find((one) => one.fieldKey === fieldKey)
          setFocus((was) => ({
            fieldKey,
            ...(gap?.variantKey ? { variantKey: gap.variantKey } : {}),
            seq: (was?.seq ?? 0) + 1,
          }))
        },
      }
    : undefined
  return (
    <View style={{ margin: nativeSpace[3] }}>
      <ToolAskCard
        view={view}
        busy={busy}
        error={error ?? refused ?? null}
        ready={draft !== undefined && launchCapsValid(capFields) && manager.view.valid}
        {...(cardProblem !== undefined ? { problem: cardProblem } : {})}
        problemTone={refusal === undefined && draft ? processLaunchProblemTone(draft) : 'error'}
        {...(problemFields ? { problemFields } : {})}
        scrollRef={scrollRef}
        {...(draft ? { onBlockedApprove: () => setDraft(pressProcessLaunch(draft)) } : {})}
        onApprove={() => decide('once')}
        onDeny={() => decide('deny')}
        {...(onDecideLater ? { onLater: onDecideLater } : {})}
      >
        {form && draft ? (
          <ProcessLaunchFields
            inputs={form.inputs}
            draft={draft}
            repos={repos}
            marked={marked}
            notes={notes}
            toolsRoots={toolsRoots}
            busy={busy}
            processChoices={processChoices}
            {...(focus ? { focus } : {})}
            scrollRef={scrollRef}
            onChange={setDraft}
            {...(onOpenVariant ? { onOpenVariant } : {})}
          />
        ) : !refusal ? (
          <Text style={{ fontSize: 12.5, color: theme.text.secondary }}>
            {PROCESS_LAUNCH_COPY.loading}
          </Text>
        ) : null}

        <View style={{ gap: 6 }}>
          <Text
            style={{
              fontSize: 10,
              fontWeight: '600',
              letterSpacing: 0.8,
              textTransform: 'uppercase',
              color: theme.text.muted,
            }}
          >
            {LAUNCH_HOW_IT_RUNS_HEADING}
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
            <BaseBranchChooser
              options={form?.baseBranches}
              {...(summary.baseBranch !== undefined ? { asked: summary.baseBranch } : {})}
              picked={basePick}
              followsOpenRun={false}
              busy={busy}
              onChoose={setBasePick}
            />
            {renderModelChip ? renderModelChip(runChipSlot) : null}
            <RunSupervisorSwitch on={supervisor} disabled={busy} onSwitch={setSupervisorPick} />
          </View>
          <LaunchSupervisorHint on={supervisor} />
          <TurnLimitField
            {...turnLimitStart}
            limited={turnLimit.limited}
            maxTurns={turnLimit.maxTurns}
            disabled={busy}
            onChange={setTurnLimitPick}
          />
          <LaunchCapsFields
            fields={capFields}
            summary={launchCapsSummary(capsMeta)}
            {...(worstCase ? { worstCase } : {})}
            busy={busy}
            onChange={(capKey, text) => setCapsTyped((prev) => ({ ...prev, [capKey]: text }))}
          />
          <LaunchManagerChip
            view={manager.view}
            modelSlot={manager.modelSlot}
            {...(renderModelChip ? { renderModelChip } : {})}
            busy={busy}
            onLimit={manager.onLimit}
            onAutonomy={manager.onAutonomy}
          />
        </View>

        {scope?.kind === 'group' && form?.legSteps?.length ? (
          <LaunchGroupStoryChooser
            groupId={scope.groupId}
            legSteps={form.legSteps}
            picked={groupStoryPick}
            busy={busy}
            onPick={setGroupStoryPick}
          />
        ) : null}

        {fakeData ? (
          <LaunchFakeDataChoice value={fakeData} busy={busy} onChange={setFakeDataPick} />
        ) : null}

        {noteOpen ? (
          <View style={{ gap: 4 }}>
            <Text style={{ fontSize: 12.5, color: theme.text.secondary }}>Note for this run</Text>
            <Textarea
              rows={2}
              value={note}
              disabled={busy}
              maxLength={LAUNCH_NOTE_MAX_CHARS}
              placeholder="Anything this run should know"
              onChangeText={setNote}
            />
          </View>
        ) : (
          <Pressable accessibilityRole="button" disabled={busy} onPress={() => setNoteOpen(true)}>
            <Text style={{ fontSize: 12, color: theme.text.muted }}>+ Add a note for this run</Text>
          </Pressable>
        )}
      </ToolAskCard>
    </View>
  )
}
