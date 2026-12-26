import type {
  ProcessEntryOverride,
  ProcessLedgerEntry,
  ProcessRun,
  ProcessStepState,
  ProcessResumeChoice,
} from 'thefactory-tools/types'
import { PROCESS_REPO_UNCHANGED_TEXT } from 'thefactory-tools/constants'
import {
  getChatContextKey,
  isProcessRunRepoUnchanged,
  processRegeneratedMergeNote,
  processRunChatContext,
} from 'thefactory-tools/utils'

import { processIntegrationChoices } from './processIntegration'
import { REQUEST_PROOF_CHOICES } from './processParkNoteConstants'
import {
  PROCESS_SIGNOFF_DECIDED_VIA_TEXT,
  PROCESS_SIGNOFF_DECISION_VIEW,
  PROCESS_SIGNOFF_RECORD_TEXT,
  PROCESS_SIGNOFF_STOP_ANSWER_VIEW,
} from './processSignoffRecordConstants'
import type {
  ProcessSignoffDecisionView,
  ProcessSignoffRecordView,
} from './processSignoffRecordTypes'

/**
 * What the person decided at a story's sign-off, from the gate's own attempts:
 * the latest decision — its choice, when, who decided it and where, their note,
 * how approved work came in — and, when its merge rebuilt conflicting generated
 * files with no one asked again, which and where its checks passed — and the
 * proof a request for changes required — then
 * the earlier ones, newest first, with the words the run keeps itself for an
 * answer at the gate that did not decide it. A run that changed nothing in the repo names
 * no way its work came in by: its approval says it is done. `undefined` while
 * no attempt was decided.
 */
export function processSignoffRecord(
  run: Pick<ProcessRun, 'id' | 'scope' | 'workBranch' | 'integration' | 'plan' | 'stopAnswers'>,
  state: Pick<ProcessStepState, 'entries'>,
): ProcessSignoffRecordView | undefined {
  const unchanged = isProcessRunRepoUnchanged(run)
  const decisions: ProcessSignoffDecisionView[] = []
  state.entries.forEach((entry, index) => {
    const override = entry.override
    if (!override) return
    const integration =
      !unchanged && override.integration && run.workBranch && !run.workBranch.shadow
        ? processIntegrationChoices(run.workBranch).find((c) => c.mode === override.integration)
            ?.label
        : undefined
    const decidedBy = processDecidedByText(run, override)
    const requestedProof = (override.requestedProof ?? []).map(
      (kind) => REQUEST_PROOF_CHOICES.find((c) => c.kind === kind)?.label ?? kind,
    )
    decisions.push({
      entryId: entry.id,
      attempt: index + 1,
      choice: override.choice,
      ...processDecisionView(override.choice),
      at: override.at,
      ...(decidedBy ? { decidedBy } : {}),
      ...(override.note?.trim() ? { note: override.note.trim() } : {}),
      ...(integration ? { integration } : {}),
      ...(requestedProof.length > 0 ? { requestedProof } : {}),
    })
  })
  const last = decisions.pop()
  if (!last) return undefined
  const outcome =
    last.choice !== 'approve'
      ? undefined
      : unchanged
        ? PROCESS_REPO_UNCHANGED_TEXT.done
        : processRegeneratedMergeNote(run.integration)
  const earlier = [...decisions, ...stopAnswersOf(run, state.entries)].sort((a, b) => b.at - a.at)
  return { latest: outcome ? { ...last, outcome } : last, earlier }
}

/** The answers given at the gate whose words the run keeps itself, as no attempt of the gate does. */
function stopAnswersOf(
  run: Pick<ProcessRun, 'id' | 'scope' | 'stopAnswers'>,
  entries: readonly ProcessLedgerEntry[],
): ProcessSignoffDecisionView[] {
  return (run.stopAnswers ?? []).flatMap((answer) => {
    const index = entries.findIndex((entry) => entry.id === answer.entryId)
    if (index < 0) return []
    const decidedBy = answer.decision ? processDecidedByText(run, answer.decision) : undefined
    return [
      {
        entryId: entries[index]!.id,
        attempt: index + 1,
        choice: answer.choice,
        ...(PROCESS_SIGNOFF_STOP_ANSWER_VIEW[answer.choice] ?? processDecisionView(answer.choice)),
        at: answer.at,
        ...(decidedBy ? { decidedBy } : {}),
        note: answer.note.trim(),
      },
    ]
  })
}

/** What a decision is called, in its tone; one there are no words for is called as it was given. Pure. */
export function processDecisionView(
  choice: ProcessResumeChoice,
): Pick<ProcessSignoffDecisionView, 'label' | 'tone'> {
  return PROCESS_SIGNOFF_DECISION_VIEW[choice] ?? { label: choice, tone: 'empty' }
}

/** Who took a decision and where, in words; none when the decision does not say. */
export function processDecidedByText(
  run: Pick<ProcessRun, 'id' | 'scope'>,
  override: Pick<ProcessEntryOverride, 'decidedBy' | 'decidedVia' | 'toolName' | 'chatContextId'>,
): string | undefined {
  if (override.decidedBy === 'person') {
    const via =
      override.decidedVia &&
      override.decidedVia !== 'tool' &&
      override.decidedVia !== 'manager' &&
      override.decidedVia !== 'api' &&
      override.decidedVia !== 'process'
        ? override.decidedVia
        : undefined
    return via
      ? `${PROCESS_SIGNOFF_RECORD_TEXT.byYou} · ${PROCESS_SIGNOFF_DECIDED_VIA_TEXT[via]}`
      : PROCESS_SIGNOFF_RECORD_TEXT.byYou
  }
  if (override.decidedBy === 'manager') return PROCESS_SIGNOFF_RECORD_TEXT.byManager
  if (override.decidedBy !== 'agent') return undefined
  const runChat = override.chatContextId === getChatContextKey(processRunChatContext(run))
  const who = runChat
    ? PROCESS_SIGNOFF_RECORD_TEXT.byRunChatAgent
    : PROCESS_SIGNOFF_RECORD_TEXT.byChatAgent
  return override.toolName
    ? `${who} · ${PROCESS_SIGNOFF_RECORD_TEXT.agentTool(override.toolName)}`
    : who
}

/** A decision quoted for the run's chat, so the person can carry the conversation on from it. */
export function processSignoffDiscussDraft(decision: ProcessSignoffDecisionView): string {
  const heading = `> **${PROCESS_SIGNOFF_RECORD_TEXT.draftHeading} — ${decision.label}, ${PROCESS_SIGNOFF_RECORD_TEXT.attempt(decision.attempt)}**${decision.integration ? ` · ${decision.integration}` : ''}`
  const note = decision.note
    ? `\n${decision.note
        .split('\n')
        .map((line) => `> ${line}`)
        .join('\n')}`
    : ''
  return `${heading}${note}\n\n`
}
