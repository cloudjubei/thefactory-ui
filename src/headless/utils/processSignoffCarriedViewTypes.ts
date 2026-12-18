import type { ChangeScreensNeed, ProcessRun } from 'thefactory-tools/types'

/** The run fields the sign-off reads what was carried onto it from. */
export type SignoffCarriedRun = Pick<ProcessRun, 'id' | 'featureId' | 'ledger' | 'plan'>

/** One proving step's points carried onto the sign-off, to try on the build. */
export type SignoffPointsGroup = {
  key: string
  /** The run whose proving step carried them on. */
  runId: string
  /** That run's feature, when it ran one. */
  featureId?: string
  /** "Shown: Dashboard tile" — absent when nothing counted. */
  shown?: string
  points: string[]
}

/** A target a person left out of the proof: what it is, and where it already failed. */
export type SignoffLeftOutRow = {
  key: string
  /** Its files, else its checks. */
  target: string
  detail: string
}

/**
 * What the sign-off shows beside the build to try: the points no proving step
 * showed, carried on by a person, and the targets left out of the proof.
 */
export type SignoffCarriedView = {
  tryThese?: { title: string; note: string; groups: SignoffPointsGroup[] }
  leftOut?: { title: string; rows: SignoffLeftOutRow[] }
}

/** What decides whether a sign-off has something to try its points on. */
export type SignoffCanTryInput = {
  /** A build of the run is offered to try (`ProcessTryBuildView.offered`). */
  tryBuildOffered: boolean
  /** Whether the change must be shown on screen, as its screens decision says. */
  screens: ChangeScreensNeed | undefined
}

/** A section of the sign-off a carried point can sit on: its row key, its feature, and its runs. */
export type SignoffCarriedSection = {
  key: string
  featureId?: string
  runIds: readonly string[]
}

/** The carried card as it shows, and each section's "Not proven" lines by its key. */
export type SignoffCarriedPlaced = {
  carried?: SignoffCarriedView
  notProven: Record<string, string[]>
}
