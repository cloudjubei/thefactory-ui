import type { GetProcessGroupSignOffResponse } from '../api/generated/types.gen'
import type { ProcessStatusTone } from './processView'

/** What a group sign-off offers of deploying its own legs once the work merged. */
export type GroupSignOffDeploys = NonNullable<GetProcessGroupSignOffResponse['deploys']>

/** How one repo's deploy stands: waiting for the merge, under way, done, or failed. */
export type GroupSignOffDeployStatus = NonNullable<
  GroupSignOffDeploys['legs'][number]['progress']
>['status']

/** The tick by Approve: what it deploys, and the legs it sends. */
export interface GroupSignOffDeployTick {
  label: string
  /** The repos it deploys and their branch, once merged. */
  line: string
  legIds: string[]
}

/** One line of the Deployment under the pull requests: where those deploys stand. */
export interface GroupSignOffDeployRow {
  key: string
  badge: { label: string; tone: ProcessStatusTone }
  line: string
  /** Why a failed deploy failed. */
  reason?: string
}

/** The deploys an approval asked for, under the pull requests. */
export interface GroupSignOffDeploymentView {
  heading: string
  rows: GroupSignOffDeployRow[]
  open: string
}
