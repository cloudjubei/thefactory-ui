import type { ComponentType } from 'react'
import type { ProcessRun } from 'thefactory-tools/types'

import type { ProcessManagerEscalationView, ProcessWaitingView } from '../headless'

/** What both stop cards are given. */
export type ParkCardProps = {
  managerLine: undefined
  manager?: ProcessManagerEscalationView
  answering?: { choice: 'retry'; pressed?: string }
  onChoose: (...sent: unknown[]) => void
  onChangeProof: () => void
  onAnswerRequest: () => void
  onDelegate: (note?: string) => Promise<boolean>
}

/** The two stop cards of one platform. */
export type ParkCards = {
  ParkBlock: ComponentType<ParkCardProps & { run: ProcessRun; onDrill: () => void }>
  WaitingCard: ComponentType<ParkCardProps & { view: ProcessWaitingView }>
}
