import type {
  ChatContext,
  FeatureRequest,
  ProcessManagerCauseMove,
  ProcessRun,
} from 'thefactory-tools/types'

import type { ProcessStatusTone } from './processView'

/** What `POST /process-runs/:runId/stop-cause` answers once a move is taken. */
export interface ProcessStopCauseTaken {
  runId: string
  requestId: string
  projectId: string
  /** The chat of that project working it, when fixing it there. */
  chatContextId?: string
  message: string
}

/** A move the person just took on a stop, before the run's hold is read back: on that stop only. */
export interface ProcessStopCausePending {
  runId: string
  parkedAt: number
  move: ProcessManagerCauseMove
  /** What the server answered, once it did. */
  taken?: ProcessStopCauseTaken
}

/** What the stop-cause card is read from. */
export interface ProcessStopCauseInput {
  /** The top-level run, whose record keeps the manager's offer and hold. */
  root: Pick<ProcessRun, 'manager'> | undefined
  /** The run whose stop it is: the top-level run, or the nested run its stop mirrors. */
  holder: Pick<ProcessRun, 'id' | 'park'> | undefined
  /** The request the run waits on, once read. */
  request?: Pick<FeatureRequest, 'id' | 'title' | 'status' | 'targetProjectId' | 'handling'>
  pending?: ProcessStopCausePending
  projectTitle?: (projectId: string) => string | undefined
}

/** One move the offer gives: its button and what it does, in one line. */
export interface ProcessStopCauseMoveView {
  move: ProcessManagerCauseMove
  label: string
  detail: string
}

/** The request the run waits on, as its row shows it; `opens` is absent until it exists. */
export interface ProcessStopCauseRequestRow {
  title: string
  status?: { label: string; tone: ProcessStatusTone }
  opens?: ChatContext
}

/** A stop caused in another project, as its card shows it. */
export type ProcessStopCauseView =
  | {
      state: 'offer'
      projectId: string
      projectTitle: string
      heading: string
      missing: string
      evidence: string
      moves: ProcessStopCauseMoveView[]
      footnote: string
    }
  | {
      state: 'waiting' | 'delivered'
      projectId: string
      projectTitle: string
      heading: string
      detail: string
      /** The move is on its way and the run's hold not read back yet. */
      pending: boolean
      request: ProcessStopCauseRequestRow
      /** The owning project's chat working it — fixing it here. */
      chat?: { label: string; opens: ChatContext }
    }
