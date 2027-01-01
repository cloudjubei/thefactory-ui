import { GROUP_SIGN_OFF_DEPLOY_TEXT as TEXT } from './groupSignOffDeployConstants'
import type {
  GroupSignOffDeployRow,
  GroupSignOffDeployStatus,
  GroupSignOffDeploymentView,
  GroupSignOffDeploys,
  GroupSignOffDeployTick,
} from './groupSignOffDeployTypes'

type NameOf = (projectId: string) => string
type DeployLeg = GroupSignOffDeploys['legs'][number]

const repoFrom = (leg: DeployLeg, nameOf: NameOf): string =>
  TEXT.repoFrom(nameOf(leg.projectId), leg.baseBranch)

const listed = (legs: readonly DeployLeg[], nameOf: NameOf): string =>
  legs.map((leg) => repoFrom(leg, nameOf)).join(' · ')

/**
 * The tick by Approve: the repos with a saved deployment and no deploy asked
 * yet, each with its branch, deployed once the work merged. Not offered with
 * none, nor once the work merged. Pure.
 */
export function groupSignOffDeployTick(
  deploys: GroupSignOffDeploys | undefined,
  nameOf: NameOf,
): GroupSignOffDeployTick | undefined {
  if (!deploys || deploys.canDeployNow) return undefined
  const legs = deploys.legs.filter((leg) => !leg.deploy)
  if (legs.length === 0) return undefined
  return {
    label: TEXT.tick,
    line: TEXT.onceMerged(listed(legs, nameOf)),
    legIds: legs.map((leg) => leg.legId),
  }
}

/** The answers with Approve saying it then deploys, while the tick is on. Pure. */
export function withDeployThen<T extends { choice: string; detail?: string }>(
  choices: readonly T[],
  ticked: boolean,
): T[] {
  if (!ticked) return [...choices]
  return choices.map((choice) =>
    choice.choice === 'approve'
      ? { ...choice, detail: [choice.detail, TEXT.then].filter(Boolean).join(' ') }
      : choice,
  )
}

const PROGRESS_BADGES: Readonly<Record<GroupSignOffDeployStatus, GroupSignOffDeployRow['badge']>> =
  {
    waiting: { label: TEXT.waiting, tone: 'queued' },
    deploying: { label: TEXT.deploying, tone: 'working' },
    deployed: { label: TEXT.deployed, tone: 'done' },
    failed: { label: TEXT.failed, tone: 'stuck' },
  }

/**
 * The deploys an approval asked for, under the pull requests: one row per
 * repo, by how its deploy stands — Once merged, Deploying, Deployed, or
 * Failed with the reason. Absent when none was asked for. Pure.
 */
export function groupSignOffDeployment(
  deploys: GroupSignOffDeploys | undefined,
  nameOf: NameOf,
): GroupSignOffDeploymentView | undefined {
  const legs = (deploys?.legs ?? []).filter((leg) => leg.deploy)
  if (legs.length === 0) return undefined
  const rows = legs.map((leg): GroupSignOffDeployRow => {
    const status = leg.progress?.status ?? 'waiting'
    const reason = status === 'failed' ? leg.progress?.reason : undefined
    return {
      key: leg.legId,
      badge: PROGRESS_BADGES[status],
      line: repoFrom(leg, nameOf),
      ...(reason ? { reason } : {}),
    }
  })
  return { heading: TEXT.heading, rows, open: TEXT.open }
}

/** The deployment runs a sign-off's deploys started: news of any of them changes its Deployment. Pure. */
export function groupSignOffDeploymentIds(deploys: GroupSignOffDeploys | undefined): string[] {
  return (deploys?.legs ?? []).flatMap((leg) =>
    leg.progress?.deploymentId ? [leg.progress.deploymentId] : [],
  )
}
