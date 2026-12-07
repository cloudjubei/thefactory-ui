import { liveRelatedNotes } from 'thefactory-tools/utils'

import { LIVE_BACKEND_COPY } from './liveBackendLaunchConstants'
import type {
  GroupLaunchLiveTestsMetadata,
  GroupLaunchLiveTestsOff,
  GroupLegLiveTestsOffer,
  GroupLegLiveTestsRow,
  LaunchLiveBackendView,
  LiveRelatedOffer,
} from './liveBackendLaunchTypes'

type GroupLeg = { projectId: string; liveRelatedOffers?: readonly GroupLegLiveTestsOffer[] }

/**
 * The launch card's "Live backend" box for one feature: while on, the live
 * tests it runs, or past the cap the one focused test the run writes, and
 * what they cost; while off, only that. Pure.
 */
export function launchLiveBackendView(
  related: LiveRelatedOffer,
  on: boolean,
): LaunchLiveBackendView {
  if (!on) {
    return {
      on,
      chip: LIVE_BACKEND_COPY.chipOff,
      specs: [],
      overCap: related.overCap,
      line: LIVE_BACKEND_COPY.off,
    }
  }
  if (related.overCap) {
    return {
      on,
      chip: LIVE_BACKEND_COPY.chipOverCap,
      specs: [],
      overCap: true,
      line: LIVE_BACKEND_COPY.overCap,
      cost: LIVE_BACKEND_COPY.cost,
    }
  }
  return {
    on,
    chip: LIVE_BACKEND_COPY.chip(related.specs.length),
    specs: [...related.specs],
    overCap: false,
    cost: LIVE_BACKEND_COPY.cost,
  }
}

/**
 * The notes without the line that names the live tests — the box shows them,
 * so the notes field holds only the person's own words. Pure.
 */
export function withoutLiveRelatedNotes(notes: string, related: LiveRelatedOffer): string {
  const line = liveRelatedNotes(related)
  if (!line) return notes
  return notes
    .split('\n')
    .filter((l) => l !== line)
    .join('\n')
}

/** The notes with the line that names the live tests after them, while they run. Pure. */
export function withLiveRelatedNotes(
  notes: string,
  related: LiveRelatedOffer,
  on: boolean,
): string {
  const line = on ? liveRelatedNotes(related) : undefined
  if (!line) return notes
  return notes ? `${notes}\n${line}` : line
}

/** One group leg's offered features, each with its chip and box: on unless switched off. Pure. */
export function groupLegLiveTestsRows(
  leg: GroupLeg,
  off: GroupLaunchLiveTestsOff,
): GroupLegLiveTestsRow[] {
  const switchedOff = off[leg.projectId] ?? []
  return (leg.liveRelatedOffers ?? []).map((entry) => ({
    featureId: entry.featureId,
    title: entry.title,
    view: launchLiveBackendView(entry.liveRelated, !switchedOff.includes(entry.featureId)),
  }))
}

/** The features switched off after one was switched. Pure. */
export function toggleGroupLiveTests(
  off: GroupLaunchLiveTestsOff,
  projectId: string,
  featureId: string,
): GroupLaunchLiveTestsOff {
  const current = off[projectId] ?? []
  const next = current.includes(featureId)
    ? current.filter((id) => id !== featureId)
    : [...current, featureId]
  return { ...off, [projectId]: next }
}

/**
 * What a group launch sends of its live tests: every offered feature left on,
 * by project — a project all switched off sent empty, so nothing live runs
 * there. Nothing when no leg offers live tests. Pure.
 */
export function groupLaunchLiveTestsMetadata(
  legs: readonly GroupLeg[],
  off: GroupLaunchLiveTestsOff,
): GroupLaunchLiveTestsMetadata | undefined {
  const liveTests: Record<string, string[]> = {}
  for (const leg of legs) {
    const offers = leg.liveRelatedOffers ?? []
    if (offers.length === 0) continue
    const switchedOff = off[leg.projectId] ?? []
    liveTests[leg.projectId] = [
      ...(liveTests[leg.projectId] ?? []),
      ...offers.map((o) => o.featureId).filter((id) => !switchedOff.includes(id)),
    ]
  }
  return Object.keys(liveTests).length > 0 ? { liveTests } : undefined
}
