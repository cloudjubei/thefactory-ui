import { useCallback, useEffect, useRef, useState } from 'react'

import type { ListReveal } from '../utils/listReorderTypes'
import { storyPlanTargetFeature } from '../utils/storyPlanReview'
import type {
  StoryPlanListReveal,
  StoryPlanReview,
  StoryPlanReviewFlash,
} from '../utils/storyPlanReviewTypes'

type Landing = { key: number; featureId: string; isNew: boolean }

/**
 * Where a native story's feature list scrolls when a plan jump lands in it:
 * the story feature's row, or — for a feature the plan adds, below the rows —
 * where that row laid out, as soon as it has and again each time it does.
 * The Overview and questions about the story sit above the list: no scroll.
 */
export function useStoryPlanListReveal(
  review: Pick<StoryPlanReview, 'view' | 'flash'>,
): StoryPlanListReveal {
  const [reveal, setReveal] = useState<ListReveal | undefined>(undefined)
  const newAt = useRef(new Map<string, number>())
  const landing = useRef<Landing | undefined>(undefined)
  const { view, flash } = review

  useEffect(() => {
    const at = landingOf(view, flash)
    landing.current = at
    if (!at) return
    if (!at.isNew) return setReveal({ key: at.key, row: at.featureId })
    const y = newAt.current.get(at.featureId)
    if (y !== undefined) setReveal({ key: at.key, footerY: y })
  }, [view, flash])

  const newFeatureAt = useCallback((featureId: string, y: number) => {
    newAt.current.set(featureId, y)
    const at = landing.current
    if (at?.isNew && at.featureId === featureId) setReveal({ key: at.key, footerY: y })
  }, [])

  return { reveal, newFeatureAt }
}

function landingOf(
  view: StoryPlanReview['view'],
  flash: StoryPlanReviewFlash | undefined,
): Landing | undefined {
  if (!flash) return undefined
  const featureId = storyPlanTargetFeature(view, flash.target)
  if (featureId === undefined) return undefined
  return {
    key: flash.key,
    featureId,
    isNew: !!view?.newFeatures.some((f) => f.id === featureId),
  }
}
