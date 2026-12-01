import type { ReactNode } from 'react'
import { useGroupDeployment, type LaunchModelChipSlot } from '../../../headless'
import DeploymentGroupPage from './DeploymentGroupPage'

export type DeploymentGroupScreenProps = {
  groupId: string
  renderModelChip?: (slot: LaunchModelChipSlot) => ReactNode
  groupRunId?: string
  onOpenGroupRun: (groupRunId: string) => void
  onBack: () => void
}

/** A group's Deployment page, read and kept live from the backend. */
export default function DeploymentGroupScreen({ groupId, ...page }: DeploymentGroupScreenProps) {
  const deployment = useGroupDeployment(groupId)
  return <DeploymentGroupPage deployment={deployment} {...page} />
}
