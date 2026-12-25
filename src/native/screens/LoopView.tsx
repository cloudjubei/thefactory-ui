import type { ReactNode } from 'react'
import { useGoalLoop, type LaunchModelChipSlot } from '../../headless'
import { useAppInFront } from '../hooks/useAppInFront'
import GoalLoopPage from '../compound/goalLoop/GoalLoopPage'

export interface LoopViewProps {
  projectId: string
  /** The app's launch chooser: the agent a new loop works on. */
  renderModelChip?: (slot: LaunchModelChipSlot) => ReactNode
  /** Opens the process of the round at work. */
  onOpenRun?: (runId: string) => void
  /** Opens the project's chat. */
  onAsk?: () => void
  /** The clock every time is counted against. */
  now?: () => number
}

/** Native peer of web's `LoopView`: a project's Loop tab, read and kept live from the backend. */
export default function LoopView({ projectId, now, ...page }: LoopViewProps) {
  const loop = useGoalLoop(projectId, { inFront: useAppInFront(), ...(now ? { now } : {}) })
  return <GoalLoopPage loop={loop} {...page} />
}
