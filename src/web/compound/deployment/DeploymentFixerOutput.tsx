import {
  DEPLOYMENT_FIXER_STARTING,
  useDeploymentFixerTranscript,
  type DeploymentFixingView,
} from '../../../headless'
import { TerminalOutput } from '../TerminalOutput'

export type DeploymentFixerOutputProps = {
  projectId: string
  fixing: DeploymentFixingView
}

/** The agent fixing a step, from the moment it starts: its round, and what it says as it works. */
export default function DeploymentFixerOutput({ projectId, fixing }: DeploymentFixerOutputProps) {
  const said = useDeploymentFixerTranscript(projectId, fixing.agentRunId)
  return (
    <div className="flex flex-col gap-1.5 rounded-[10px] border border-(--status-running-soft-border) bg-(--status-running-soft-bg) p-3">
      <div className="text-[13px] font-semibold text-(--text-primary)">{fixing.label}</div>
      {said ? (
        <TerminalOutput text={said} follow />
      ) : (
        <div className="text-xs text-(--text-muted)">{DEPLOYMENT_FIXER_STARTING}</div>
      )}
    </div>
  )
}
