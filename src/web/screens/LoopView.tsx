import type { ReactNode } from 'react'
import { useGoalLoop, type LaunchModelChipSlot } from '../../headless'
import GoalLoopPage from '../compound/goalLoop/GoalLoopPage'

export type LoopViewProps = {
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

/** A project's Loop tab, read and kept live from the backend; it fills its host and scrolls in it. */
export default function LoopView({ projectId, now, ...page }: LoopViewProps) {
  const loop = useGoalLoop(projectId, now ? { now } : {})
  return (
    <div className="@container h-full min-h-0 overflow-y-auto bg-(--surface-base)">
      <GoalLoopPage loop={loop} {...page} />
    </div>
  )
}
