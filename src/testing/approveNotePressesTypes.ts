import type { ComponentType } from 'react'
import type { ProcessRun } from 'thefactory-tools/types'

import type {
  ProcessAnswerInFlight,
  ProcessManagerEscalationView,
  ProcessParkChoice,
  ProcessVariantReportView,
  StopRef,
} from '../headless'

/** What both sign-offs are given. */
export type ApproveNoteDecision = {
  choices: readonly ProcessParkChoice[]
  workBranch: { name: string; baseRef: string }
  manager: ProcessManagerEscalationView
  answering?: Pick<ProcessAnswerInFlight, 'choice'>
  stop?: StopRef
  onChoose: (...sent: unknown[]) => Promise<boolean>
}

/** The two sign-offs of one platform that ask how approved work comes in. */
export type ApproveNoteReviews = {
  UnsentStopWords: ComponentType
  RunReportDecision: ComponentType<
    ApproveNoteDecision & {
      run: ProcessRun
      now: number
      view: ProcessVariantReportView
      onOpenVariant: () => void
    }
  >
  StorySignoffReview: ComponentType<
    ApproveNoteDecision & { projectId: string; storyId: string; storyRunId: string }
  >
}
