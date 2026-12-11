import { FilesProvider } from 'thefactory-ui/headless'
import DeploymentRunPanel from '../../src/web/compound/deployment/DeploymentRunPanel'
import GroupPackagePublishCard from '../../src/web/compound/process/GroupPackagePublishCard'
import { ProcessGroupLegCard } from '../../src/web/compound/process/ProcessGroupPipeline'
import ProcessGroupParkReview from '../../src/web/compound/process/ProcessGroupParkReview'
import type { Scene, SceneState } from '../showcase/types'
import { OnFixtures } from './onFixtures'
import { PACKAGE_PUBLISH_STATES, type PackagePublishStateId } from './groupPackagePublishFixtures'

const noop = () => undefined
const declined = async () => false

/** The group run page's legs by step, with the publish between the leg making the package and the legs waiting on it. */
function Pipeline({ id, width = 720 }: { id: PackagePublishStateId; width?: number }) {
  const { group, rows, deployment } = PACKAGE_PUBLISH_STATES[id]
  return (
    <OnFixtures>
      <FilesProvider>
        <div className="flex flex-col gap-3 p-4" style={{ maxWidth: width }}>
          {group.park ? <ProcessGroupParkReview group={group} onResume={declined} /> : null}
          {rows.map((wave, i) => (
            <div key={i} className="flex flex-col gap-1.5">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-(--text-muted)">
                {i === 0 ? 'Starts at once' : `Then — step ${i + 1}`}
              </span>
              <div className="grid gap-2 sm:grid-cols-2">
                {wave.map((row) => (
                  <ProcessGroupLegCard
                    key={row.leg.id}
                    row={row}
                    delivery={undefined}
                    now={0}
                    onOpen={noop}
                    onMarkLanded={noop}
                  />
                ))}
              </div>
              {wave.map((row) => {
                const view = row.packagePublish
                if (!view) return null
                const run =
                  view.deploymentRunId && !view.done && deployment
                    ? deployment.runView(view.deploymentRunId)
                    : undefined
                return (
                  <GroupPackagePublishCard
                    key={`publish-${row.leg.id}`}
                    view={view}
                    {...(run && deployment
                      ? { deployment: <DeploymentRunPanel run={run} actions={deployment} folded /> }
                      : {})}
                  />
                )
              })}
            </div>
          ))}
        </div>
      </FilesProvider>
    </OnFixtures>
  )
}

const STATE_TEXT: Record<PackagePublishStateId, { title: string; description: string }> = {
  publishing: {
    title: 'Publishing',
    description:
      'The UI leg merged; its package is used by the web and phone legs at a version npm does not have yet. The group started the project’s own deployment (checkout → build → publish → bump), and both legs wait, saying which version they wait for.',
  },
  confirming: {
    title: 'Waiting for your confirm',
    description:
      'The deployment waits at its publish step: the version, files and tag shown, Confirm in place. Nothing reaches npm before the person confirms. The group reads Needs you meanwhile.',
  },
  published: {
    title: 'Published',
    description:
      'The version is on the registry: the publish says so, the deployment folds away, and the legs that waited start.',
  },
  parked: {
    title: 'Parked — not published',
    description:
      'The person stopped the deployment before it published. The group parks naming why, with Publish again, Carry on without publishing and Stop the group run; the legs keep waiting.',
  },
}

const states: SceneState[] = [
  ...(Object.keys(STATE_TEXT) as PackagePublishStateId[]).map((id) => ({
    id,
    ...STATE_TEXT[id],
    render: () => <Pipeline id={id} />,
  })),
  {
    id: 'confirming-phone',
    title: 'Waiting for your confirm, on a phone',
    description: 'The small-screen width: the mobile app’s native page follows this.',
    render: () => <Pipeline id="confirming" width={390} />,
  },
]

export const GROUP_PACKAGE_PUBLISH_SCENES: Scene[] = [
  {
    id: 'group-package-publish',
    title: 'Publish a package between group legs',
    component: 'GroupPackagePublishCard + DeploymentRunPanel',
    group: 'Process',
    description:
      'A group run whose merged leg makes a package later legs use by a registry version npm does not have: its project’s deployment publishes it between the leg and the legs waiting on it, with its state and the person’s confirm in place.',
    states,
  },
]
