import type { ProcessGroupLeg, ProcessGroupRun } from 'thefactory-tools/types'
import {
  PROCESS_GROUP_PACKAGE_PUBLISH_COPY,
  PROCESS_GROUP_PACKAGE_PUBLISH_STATE_VIEW,
} from './processGroupPackagePublishConstants'
import type { ProcessGroupPackagePublishView } from './processGroupViewTypes'

const andList = (names: readonly string[]): string =>
  names.length <= 1
    ? (names[0] ?? '')
    : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`

/**
 * A merged leg's package publish as the pipeline shows it between the leg and
 * the legs waiting on it: the package and version, where it stands, its bump,
 * who waits, its deployment — where the person confirms — and why it stopped
 * short or what it published. None for a leg that publishes nothing. Pure.
 */
export function processGroupPackagePublishView(
  group: Pick<ProcessGroupRun, 'legs'>,
  leg: Pick<ProcessGroupLeg, 'id' | 'projectId' | 'packagePublish'>,
): ProcessGroupPackagePublishView | undefined {
  const publish = leg.packagePublish
  if (!publish) return undefined
  const copy = PROCESS_GROUP_PACKAGE_PUBLISH_COPY
  const names = publish.waiting.map(
    (w) => group.legs.find((l) => l.id === w.legId)?.projectId ?? w.projectId,
  )
  const done =
    publish.state === 'published' && publish.published
      ? copy.published(publish.packageName, publish.published)
      : publish.state === 'skipped'
        ? copy.skipped
        : undefined
  return {
    legId: leg.id,
    projectId: leg.projectId,
    kind: copy.kind,
    title: copy.title(publish.packageName, publish.version),
    ...PROCESS_GROUP_PACKAGE_PUBLISH_STATE_VIEW[publish.state],
    ...(publish.version && publish.from ? { bump: copy.bump(publish.from, publish.version) } : {}),
    waiting: copy.waiting(andList(names), names.length > 1),
    ...(publish.deploymentRunId ? { deploymentRunId: publish.deploymentRunId } : {}),
    confirming: publish.state === 'confirming',
    ...(publish.state === 'failed' && publish.problem ? { problem: publish.problem.message } : {}),
    ...(done ? { done } : {}),
  }
}
