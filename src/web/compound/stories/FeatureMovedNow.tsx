import type { FeatureMovedTo } from 'thefactory-tools/types'
import { featureMoveRef } from 'thefactory-tools/utils'

import { FEATURE_MOVED_NOW } from '../../../headless'
import DependencyBullet from './DependencyBullet'

export type FeatureMovedNowProps = {
  movedTo: FeatureMovedTo
  className?: string
}

/**
 * What a moved feature shows in place of its description: Now, and the chip of
 * the feature it became in the other project, which opens it.
 * Native peer: `native/compound/stories/FeatureMovedNow`.
 */
export default function FeatureMovedNow({ movedTo, className = '' }: FeatureMovedNowProps) {
  return (
    <span className={`inline-flex min-w-0 items-center gap-1.5 ${className}`}>
      <span className="shrink-0 text-(--text-muted)">{FEATURE_MOVED_NOW}</span>
      <DependencyBullet dependency={featureMoveRef(movedTo)} />
    </span>
  )
}
