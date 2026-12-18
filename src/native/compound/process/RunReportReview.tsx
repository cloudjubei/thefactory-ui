import { evidenceHomeOf } from '../../../headless/utils/evidenceHome'
import { useEffect, useState, type ReactNode } from 'react'
import { Text, View } from 'react-native'

import {
  SIGNOFF_LOAD_FAILED,
  choiceTakesNote,
  isResumeParkChoice,
  processAlreadyOnBaseSignOff,
  processNothingToMergeSignOff,
  processReportApproveWords,
  processSignOffWayless,
  processAnswerPendingLine,
  processParkAnswersView,
  processVariantReport,
  requestProofChoices,
  runThroughReportOfRun,
  soleIntegrationMode,
  useProcessIntegrationOptions,
  useProcessRunEvidence,
  type ParkAnswerHolds,
  type ParkAnswerView,
  type ProcessIntegrationDecision,
  type ProcessIntegrationMode,
  type ProcessManagerEscalationView,
  type ProcessNamedLandingAction,
  type ProcessParkChoice,
  type ProcessResumeChoice,
  type ProcessRun,
  type ProcessVariantLane,
  type ProcessVariantReportView,
  type ProcessWorkBranch,
  type ProofKind,
  type ProofKindUnavailable,
  type RunThroughReportView,
  type StopFindingView,
} from '../../../headless'
import { nativeRadii, nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { VerdictBadge, type SaveFileHandler } from '../chat/signoff'
import IntegrationChooser from './IntegrationChooser'
import NamedLandingForm from './NamedLandingForm'
import AnswerPendingLine from './AnswerPendingLine'
import ParkAnswers from './ParkAnswers'
import ParkNoteComposer from './ParkNoteComposer'
import ProcessVariantReport from './ProcessVariantReport'
import RunNeedsYouCard, { ManagerLine } from './RunNeedsYouCard'
import RunThroughIssueReview from './RunThroughIssueReview'

export type RunReportReviewProps = {
  run: ProcessRun
  now: number
  choices?: readonly ProcessParkChoice[]
  workBranch?: Pick<ProcessWorkBranch, 'name' | 'baseRef' | 'shadow'>
  integrationModes?: readonly ProcessIntegrationMode[]
  onChoose?: (
    choice: ProcessResumeChoice,
    note?: string,
    integration?: ProcessIntegrationDecision,
    requestedProof?: readonly ProofKind[],
  ) => Promise<boolean>
  error?: string | null
  manager?: ProcessManagerEscalationView
  onAskManager?: () => void
  /** What was found on the sign-off — already built, or the answer recommended — leading its "Needs you". */
  finding?: StopFindingView
  /** Answers held for now, with why — Approve while the branch conflicts with its base. */
  answerHolds?: ParkAnswerHolds
  proofUnavailable?: readonly ProofKindUnavailable[]
  integration?: ReactNode
  steps?: ReactNode
  details?: ReactNode
  /** Back to the lanes of a run of variants. */
  onOpenSteps?: () => void
  /** The final report's text once loaded, for the header's download. */
  onReportText?: (text: string | undefined) => void
  /** "Merged another way?" where the sign-off offers it: a quiet line under the answers. */
  namedLanding?: ProcessNamedLandingAction
  onOpenVariant: (lane: ProcessVariantLane) => void
  onCopy?: (text: string) => void
  onSaveFile?: SaveFileHandler
}

type DecisionStep = 'idle' | 'note' | 'integration'

/** Native peer of web's `RunReportReview`: a sign-off with no story, read from the run. */
export default function RunReportReview(props: RunReportReviewProps) {
  const { run, now, steps, details, onOpenSteps, onReportText, onOpenVariant, onCopy, onSaveFile } =
    props
  const { theme } = useNativeTheme()
  const evidence = useProcessRunEvidence(run)
  const view = processVariantReport(run, evidence.groups, now)
  const runThrough = runThroughReportOfRun(evidence.groups)
  const reportText = view.reportTile?.text
  useEffect(() => {
    onReportText?.(reportText)
  }, [reportText, onReportText])
  const top = evidence.loaded ? (
    <RunReportDecision {...props} view={view} {...(runThrough ? { runThrough } : {})} />
  ) : (
    <Text style={{ fontSize: 12, color: theme.text.secondary }}>
      {evidence.error ? `${SIGNOFF_LOAD_FAILED} — ${evidence.error}` : 'Reading what was filed…'}
    </Text>
  )
  return (
    <View style={{ gap: nativeSpace[3] }}>
      <ProcessVariantReport
        view={view}
        projectId={evidenceHomeOf(run)}
        top={top}
        onOpenVariant={onOpenVariant}
        {...(steps ? { steps } : {})}
        {...(onOpenSteps ? { onOpenSteps } : {})}
        {...(onCopy ? { onCopy } : {})}
        {...(onSaveFile ? { onSaveFile } : {})}
      />
      {details}
    </View>
  )
}

export function RunReportDecision({
  run,
  choices,
  workBranch,
  integrationModes,
  onChoose,
  error,
  manager,
  onAskManager,
  finding,
  answerHolds,
  proofUnavailable,
  integration,
  namedLanding,
  view,
  runThrough,
}: RunReportReviewProps & {
  view: ProcessVariantReportView
  /** The run-through the run filed: its issues are gone over here before the run closes. */
  runThrough?: RunThroughReportView
}) {
  const { theme, status } = useNativeTheme()
  const [step, setStep] = useState<DecisionStep>('idle')
  const [sending, setSending] = useState<ProcessResumeChoice | undefined>()
  const busy = sending !== undefined
  const [selected, setSelected] = useState<string | undefined>()
  const reads = workBranch && !workBranch.shadow
  const { options, error: optionsError } = useProcessIntegrationOptions(reads ? run.id : undefined)
  const accept = workBranch
    ? processNothingToMergeSignOff(
        workBranch,
        options?.nothingToMerge,
        integrationModes,
        processSignOffWayless(run),
      )
    : undefined
  const alreadyOnBase =
    workBranch && !accept
      ? processAlreadyOnBaseSignOff(workBranch, options?.alreadyOnBase, integrationModes)
      : undefined
  const soleMode = workBranch?.shadow
    ? soleIntegrationMode(workBranch, integrationModes)
    : undefined
  const decide = (
    choice: ProcessResumeChoice,
    note?: string,
    decision?: ProcessIntegrationDecision,
    requestedProof?: readonly ProofKind[],
  ) => {
    if (!onChoose) return
    setSending(choice)
    void onChoose(choice, note, decision, requestedProof)
      .then((ok) => {
        if (ok) setStep('idle')
      })
      .finally(() => setSending(undefined))
  }
  const approveWords = processReportApproveWords(run, !!workBranch, accept ?? alreadyOnBase)
  const offered = (choices ?? []).filter(isResumeParkChoice).map((c) =>
    c.choice === 'approve'
      ? {
          ...c,
          label: approveWords.label,
          ...(approveWords.detail ? { detail: approveWords.detail } : {}),
        }
      : c,
  )
  const read = !reads || options !== undefined || optionsError !== null
  const canDecide = offered.length > 0 && onChoose !== undefined && read
  const answers = processParkAnswersView(offered, manager, selected, answerHolds)
  const send = (answer: ParkAnswerView, note: string | undefined) => {
    if (answer.choice === 'approve' && workBranch) {
      if (accept) return decide('approve', note, accept.decision)
      if (alreadyOnBase) return decide('approve', note, alreadyOnBase.decision)
      if (soleMode) return decide('approve', note, { mode: soleMode })
      return setStep('integration')
    }
    if (!note && choiceTakesNote(answer.choice)) return setStep('note')
    decide(answer.choice as ProcessResumeChoice, note)
  }
  const notice = (accept ?? alreadyOnBase)?.notice
  return (
    <RunNeedsYouCard
      style={{ marginHorizontal: 0, marginTop: 0 }}
      tone="review"
      where={<VerdictBadge verdict={view.verdict} {...(view.tally ? { tally: view.tally } : {})} />}
      {...(onAskManager ? { onAskManager } : {})}
      {...(finding ? { finding } : {})}
    >
      <Text style={{ fontSize: 17, fontWeight: '600', color: theme.text.primary }}>
        {view.headline}
      </Text>
      {integration}
      {notice ? (
        <View
          style={{
            padding: nativeSpace[3],
            borderRadius: nativeRadii[3],
            borderWidth: 1,
            borderColor: theme.border.subtle,
            backgroundColor: theme.surface.muted,
          }}
        >
          <Text style={{ fontSize: 13, color: theme.text.primary }}>{notice}</Text>
        </View>
      ) : null}
      {runThrough ? (
        <RunThroughIssueReview
          run={run}
          report={runThrough}
          {...(onAskManager ? { onDiscuss: onAskManager } : {})}
        />
      ) : null}
      {manager ? <ManagerLine view={manager} /> : null}
      {sending ? (
        <AnswerPendingLine line={processAnswerPendingLine({ choice: sending }, {})} />
      ) : null}
      {canDecide && !sending && step === 'idle' ? (
        <ParkAnswers
          view={answers}
          busy={busy}
          onSelect={setSelected}
          onSend={send}
          onOwnAnswer={() => setStep('note')}
          {...(namedLanding
            ? { beforeAlso: <NamedLandingForm action={namedLanding} entry="line" /> }
            : {})}
        />
      ) : null}
      {canDecide && !sending && step === 'note' ? (
        <ParkNoteComposer
          proofChoices={requestProofChoices(proofUnavailable)}
          onSend={(note, requestedProof) =>
            decide('request-changes', note, undefined, requestedProof)
          }
          onCancel={() => setStep('idle')}
        />
      ) : null}
      {canDecide && !sending && step === 'integration' && workBranch ? (
        <IntegrationChooser
          runId={run.id}
          workBranch={workBranch}
          {...(integrationModes ? { modes: integrationModes } : {})}
          busy={busy}
          onChoose={(decision) => decide('approve', undefined, decision)}
          onCancel={() => setStep('idle')}
        />
      ) : null}
      {error ? (
        <View
          style={{
            padding: nativeSpace[3],
            borderRadius: nativeRadii[3],
            backgroundColor: status.stuck.softBg,
          }}
        >
          <Text style={{ fontSize: 12.5, color: status.stuck.softFg }}>{error}</Text>
        </View>
      ) : null}
    </RunNeedsYouCard>
  )
}
