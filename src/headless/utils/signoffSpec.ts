import type {
  AcceptanceOutsideLine,
  ProcessRunFeatureSplit,
  Feature,
  FeatureFinding,
  Status,
} from 'thefactory-tools/types'

import { acceptanceCriteriaLines } from './signoffPage'
import {
  SIGNOFF_FOLLOW_UP_TITLE,
  SIGNOFF_FOLLOW_UPS_LINE,
  SIGNOFF_FOLLOW_UPS_SETTLED,
  SIGNOFF_SPEC_MOVED,
} from './signoffSpecConstants'
import type {
  SignoffFeatureScope,
  SignoffFollowUpsView,
  SignoffSpecCriteriaGroup,
} from './signoffSpecTypes'
import { STATUS_LABELS, STATUS_ORDER } from './status'
import { storyStatusTone } from './stepsStrip'
import type { FeatureSignoff } from './storySignoffTypes'

/**
 * A story's features split into what was asked and the follow-ups a review
 * filed onto it (`followUp` set), each in the story's order. Pure.
 */
export function signoffFeatureScope<T extends { id: string; followUp?: Feature['followUp'] }>(
  features: readonly T[],
): SignoffFeatureScope<T> {
  return {
    asked: features.filter((f) => !f.followUp),
    followUps: features.filter((f) => f.followUp),
  }
}

/**
 * Of the features that ran, the asked ones done — ran and did not fail — over
 * all of them that ran: what Delivered says when no criteria tally does. The
 * follow-ups a review filed (`followUps`) are not counted. Pure.
 */
export function signoffAskedDelivered(
  features: readonly (Pick<FeatureSignoff, 'featureId'> & {
    verdict: Pick<FeatureSignoff['verdict'], 'key'>
  })[],
  followUps: readonly { id: string }[],
): { done: number; total: number } {
  const left = new Set(followUps.map((f) => f.id))
  const asked = features.filter((f) => !left.has(f.featureId))
  const done = asked.filter((f) => f.verdict.key !== 'failed' && f.verdict.key !== 'not-run')
  return { done: done.length, total: asked.length }
}

/**
 * Every asked feature's acceptance criteria, grouped under the feature's chip in the
 * story's order — what the story spec card's checklist chip opens; the
 * follow-ups a review filed are not what was asked — each with
 * what its run moved out of it into which follow-up (`splits`, the run's
 * `featureSplits`). A feature that lists none and had nothing moved is left
 * out. Points another project owns (`acceptanceOutside`) ride along to be
 * warned of. `storyRef` is the story as a reference — qualified with its project
 * when it is not the one in view — and each chip extends it. Pure.
 */
export function signoffSpecCriteria(
  storyRef: string,
  features: readonly {
    id: string
    title: string
    acceptance: string | undefined
    acceptanceOutside?: readonly AcceptanceOutsideLine[]
    followUp?: Feature['followUp']
  }[],
  splits: readonly ProcessRunFeatureSplit[] = [],
): SignoffSpecCriteriaGroup[] {
  return signoffFeatureScope(features).asked.flatMap((f) => {
    const criteria = acceptanceCriteriaLines(f.acceptance)
    const moved = splits
      .filter((s) => s.featureId === f.id)
      .map((s) => SIGNOFF_SPEC_MOVED(s.followUp.title, s.moved))
    if (criteria.length === 0 && moved.length === 0) return []
    return [
      {
        key: f.id,
        dependency: `${storyRef}.${f.id}`,
        title: f.title,
        criteria,
        ...(moved.length > 0 ? { moved } : {}),
        ...(f.acceptanceOutside?.length ? { outside: [...f.acceptanceOutside] } : {}),
      },
    ]
  })
}

/** The file a review's follow-up was filed for, read from its title; undefined when it names none. Pure. */
export function signoffFollowUpFile(title: string): string | undefined {
  return SIGNOFF_FOLLOW_UP_TITLE.exec(title.trim())?.[1]?.trim() || undefined
}

function firstLine(text: string | undefined): string | undefined {
  return (
    text
      ?.split('\n')
      .map((line) => line.replace(/^\s*[-*]\s+/, '').trim())
      .find((line) => line.length > 0) || undefined
  )
}

/**
 * The follow-ups a review filed onto the story, in the story's order: one line
 * — how many were filed, then how many stand in each open status, in the app's
 * own status words and order — and a row each with its chip, the file it was
 * filed for, its first finding and its status. Undefined when none was filed. Pure.
 */
export function signoffFollowUpsView(
  storyRef: string,
  followUps: readonly {
    id: string
    title: string
    status: Status
    description?: string
    findings?: readonly Pick<FeatureFinding, 'title'>[]
  }[],
): SignoffFollowUpsView | undefined {
  if (followUps.length === 0) return undefined
  const counts = STATUS_ORDER.filter((s) => !SIGNOFF_FOLLOW_UPS_SETTLED.includes(s)).flatMap(
    (status) => {
      const n = followUps.filter((f) => f.status === status).length
      return n > 0 ? [SIGNOFF_FOLLOW_UPS_LINE.inStatus(n, STATUS_LABELS[status])] : []
    },
  )
  return {
    summary: [SIGNOFF_FOLLOW_UPS_LINE.filed(followUps.length), ...counts].join(
      SIGNOFF_FOLLOW_UPS_LINE.separator,
    ),
    rows: followUps.map((f) => ({
      key: f.id,
      dependency: `${storyRef}.${f.id}`,
      file: signoffFollowUpFile(f.title),
      finding: f.findings?.[0]?.title.trim() || firstLine(f.description),
      status: { label: STATUS_LABELS[f.status], tone: storyStatusTone(f.status) },
    })),
  }
}
