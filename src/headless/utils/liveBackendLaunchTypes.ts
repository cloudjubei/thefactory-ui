import type { LaunchProofPlan } from 'thefactory-tools/types'

/** The project's live tests that reach a feature's change, as the launch preview offers them. */
export type LiveRelatedOffer = NonNullable<LaunchProofPlan['liveRelated']>

/** The launch card's "Live backend" box for one feature. */
export interface LaunchLiveBackendView {
  /** The plan runs the live tests. */
  on: boolean
  /** The collapsed row's chip: "Live backend: 4 tests". */
  chip: string
  /** The live tests it runs, by path; empty while off or past the cap. */
  specs: string[]
  overCap: boolean
  /** What runs instead of the list: off, or one focused test past the cap. */
  line?: string
  /** What running them costs, while on. */
  cost?: string
}

/** The live tests a group leg's feature is offered, as the group preview names them. */
export interface GroupLegLiveTestsOffer {
  featureId: string
  title: string
  liveRelated: LiveRelatedOffer
}

/** A group launch's features switched off, by project id: every offered one runs unless named. */
export type GroupLaunchLiveTestsOff = Readonly<Record<string, readonly string[]>>

/** One offered feature of a group leg, as its chip and box show it. */
export interface GroupLegLiveTestsRow {
  featureId: string
  title: string
  view: LaunchLiveBackendView
}

/** What a group launch sends of its live tests: the features left on, by project id. */
export interface GroupLaunchLiveTestsMetadata {
  liveTests: Record<string, string[]>
}
