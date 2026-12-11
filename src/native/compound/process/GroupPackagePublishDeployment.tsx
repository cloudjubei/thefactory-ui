import { useProjectDeployment } from '../../../headless'
import DeploymentRunPanel from '../deployment/DeploymentRunPanel'
import DeploymentStopDialog from '../deployment/DeploymentStopDialog'

export type GroupPackagePublishDeploymentProps = {
  projectId: string
  runId: string
}

/** Native peer of web's `GroupPackagePublishDeployment`: the publish's deployment, live, with its confirm. */
export default function GroupPackagePublishDeployment({
  projectId,
  runId,
}: GroupPackagePublishDeploymentProps) {
  const deployment = useProjectDeployment(projectId)
  const run = deployment.runView(runId)
  const stop = deployment.stopAsked
  return (
    <>
      {run ? <DeploymentRunPanel run={run} actions={deployment} folded /> : null}
      <DeploymentStopDialog
        asked={stop ? { title: stop.title, step: stop.progress, runId: stop.id } : undefined}
        onKeepGoing={deployment.cancelStop}
        onStop={(id) => void deployment.confirmStop(id)}
      />
    </>
  )
}
