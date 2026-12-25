import type { ProcessRun } from 'thefactory-tools/types'
import { processAnswerNoteReach, type ProcessWaitingView } from 'thefactory-ui/headless'

/** Where a note added to each answer goes, for an ask shown without its run: an agent that finished on it. */
export const waitingNoteReach = ({ kind }: Pick<ProcessWaitingView, 'kind'>) =>
  processAnswerNoteReach({
    status: 'parked',
    plan: { steps: [], loops: [] },
    ledger: [{ id: 'ask-1', stepId: 'ask' }],
    park: { reason: 'step-waiting', stepId: 'ask', ask: { kind } },
  } as unknown as ProcessRun)
