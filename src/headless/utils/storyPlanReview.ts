import { processAlreadyBuiltCheckedLine } from 'thefactory-tools/utils'
import type {
  StoryPlanFeatureView,
  StoryPlanQuestion,
  StoryPlanReading,
  StoryPlanSpecChange,
} from 'thefactory-tools/types'

import { planGateFeatureViews } from './planGateChanges'
import { storyPlanBuiltRows, storyPlanGateView } from './storyPlanGate'
import {
  STORY_PLAN_FEATURE_FIELD_LABELS,
  STORY_PLAN_STORY_FIELD_LABELS,
} from './storyPlanGateConstants'
import type { StoryPlanDecision, StoryPlanRunPhase } from './storyPlanGateTypes'
import {
  STORY_PLAN_OVERVIEW_TARGET,
  STORY_PLAN_REVIEW_BUTTONS,
  STORY_PLAN_REVIEW_COPY,
  STORY_PLAN_REVIEW_BUILT_TONE,
  STORY_PLAN_REVIEW_COUNT_LABELS,
  STORY_PLAN_REVIEW_MARK_LABELS,
  STORY_PLAN_REVIEW_QUESTIONS_LINE,
  STORY_PLAN_REVIEW_TONES,
} from './storyPlanReviewConstants'
import type {
  StoryPlanReviewButton,
  StoryPlanReviewCount,
  StoryPlanReviewFeature,
  StoryPlanReviewNewFeature,
  StoryPlanReviewOverview,
  StoryPlanReviewQuestion,
  StoryPlanReviewStage,
  StoryPlanReviewTarget,
  StoryPlanReviewView,
} from './storyPlanReviewTypes'

/** Where a jump to a feature lands. Pure. */
export function storyPlanFeatureTarget(featureId: string): StoryPlanReviewTarget {
  return `feature:${featureId}`
}

/** Where a jump to a planner question lands. Pure. */
export function storyPlanQuestionTarget(questionId: string): StoryPlanReviewTarget {
  return `question:${questionId}`
}

function isEmpty(value: unknown): boolean {
  if (value === undefined || value === null) return true
  if (typeof value === 'string') return value.trim() === ''
  return Array.isArray(value) && value.length === 0
}

function capitalized(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1)
}

function verb(before: unknown): string {
  return isEmpty(before) ? STORY_PLAN_REVIEW_COPY.written : STORY_PLAN_REVIEW_COPY.changed
}

function inList(words: readonly string[]): string {
  if (words.length < 2) return words.join('')
  return `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`
}

function changeLine(feature: StoryPlanFeatureView, reading: StoryPlanReading): string {
  if (feature.mark !== 'changed') return ''
  const drafted = reading.featureChanges.find((c) => c.featureId === feature.id)
  return feature.changed
    .map((field) => {
      const before = drafted?.fields.find((f) => f.field === field)?.before
      return `${capitalized(STORY_PLAN_FEATURE_FIELD_LABELS[field])} ${verb(before)}`
    })
    .join(' · ')
}

function specWords(spec: readonly StoryPlanSpecChange[]): string {
  const fields = inList(spec.map((s) => STORY_PLAN_STORY_FIELD_LABELS[s.field].toLowerCase()))
  const written = spec.every((s) => isEmpty(s.before))
  return `${fields} ${written ? STORY_PLAN_REVIEW_COPY.written : STORY_PLAN_REVIEW_COPY.changed}`
}

function reviewQuestion(
  question: StoryPlanQuestion,
  answering: Record<string, string>,
): StoryPlanReviewQuestion {
  const picked = question.answer ?? question.answers[0]
  const own =
    question.answer !== undefined && !question.answers.includes(question.answer)
      ? question.answer
      : undefined
  return {
    id: question.id,
    question: question.question,
    answered: question.answer !== undefined,
    options: question.answers.map((text, i) => {
      const effect = question.effects?.[i]
      return {
        text,
        ...(effect ? { effect } : {}),
        recommended: i === 0,
        picked: own === undefined && text === picked,
      }
    }),
    ...(own !== undefined ? { own } : {}),
    sending: answering[question.id] !== undefined,
  }
}

/**
 * The story's plan as its page reviews it while it waits for the person: the
 * counts — already built first, new, changed, dropped, the story's own fields,
 * unchanged — each
 * jumping to its first item, every feature the plan marks or asks about with
 * what it changes, the features it adds after the story's own, the questions
 * as rows of answers with what each does, and the questions line. Pure.
 */
export function storyPlanReviewView(
  reading: StoryPlanReading,
  answering: Record<string, string> = {},
): StoryPlanReviewView {
  const { view } = reading
  const changes = new Map(planGateFeatureViews(reading.featureChanges).map((c) => [c.featureId, c]))
  const ids = new Set(view.features.map((f) => f.id))
  const asked = (featureId: string | undefined) =>
    view.questions
      .filter((q) => q.featureId === featureId && featureId !== undefined)
      .map((q) => reviewQuestion(q, answering))
  const built = storyPlanBuiltRows(view)
  const builtOn = new Map(built.flatMap((b) => (b.featureId ? [[b.featureId, b]] : [])))
  const reviewed = (f: StoryPlanFeatureView): StoryPlanReviewFeature => {
    const drafted = changes.get(f.id)
    const found = builtOn.get(f.id)
    return {
      ...(found ? { built: { dropping: found.drop } } : {}),
      id: f.id,
      mark: f.mark,
      markLabel: STORY_PLAN_REVIEW_MARK_LABELS[f.mark],
      tone: STORY_PLAN_REVIEW_TONES[f.mark],
      changeLine: changeLine(f, reading),
      ...(drafted && f.mark === 'changed' ? { changes: drafted } : {}),
      questions: asked(f.id),
    }
  }
  const own = view.features.filter((f) => f.mark !== 'new')
  const features: Record<string, StoryPlanReviewFeature> = {}
  for (const f of own) {
    const row = reviewed(f)
    if (f.mark !== 'unchanged' || row.questions.length > 0 || row.built) features[f.id] = row
  }
  const planned = new Map(reading.planned.features.map((f) => [f.id, f]))
  const newFeatures: StoryPlanReviewNewFeature[] = view.features
    .filter((f) => f.mark === 'new')
    .map((f, i) => ({
      ...reviewed(f),
      title: f.title,
      description: planned.get(f.id)?.description ?? '',
      index: own.length + i + 1,
    }))
  const gate = storyPlanGateView(reading)
  const overview: StoryPlanReviewOverview | undefined =
    view.spec.length > 0
      ? { markLabel: capitalized(specWords(view.spec)), spec: gate.spec }
      : undefined
  const first = (mark: StoryPlanFeatureView['mark']) => view.features.find((f) => f.mark === mark)
  const counted = (mark: 'new' | 'changed' | 'dropped'): StoryPlanReviewCount[] => {
    const n = view.features.filter((f) => f.mark === mark).length
    const at = first(mark)
    return n > 0 && at
      ? [
          {
            key: mark,
            label: STORY_PLAN_REVIEW_COUNT_LABELS[mark](n),
            tone: STORY_PLAN_REVIEW_TONES[mark],
            target: storyPlanFeatureTarget(at.id),
          },
        ]
      : []
  }
  const unchanged = view.features.filter((f) => f.mark === 'unchanged').length
  const firstBuilt = built[0]
  const counts: StoryPlanReviewCount[] = [
    ...(firstBuilt
      ? [
          {
            key: 'built' as const,
            label: STORY_PLAN_REVIEW_COUNT_LABELS.built(built.length),
            tone: STORY_PLAN_REVIEW_BUILT_TONE,
            target:
              firstBuilt.featureId !== undefined
                ? storyPlanFeatureTarget(firstBuilt.featureId)
                : STORY_PLAN_OVERVIEW_TARGET,
          },
        ]
      : []),
    ...counted('new'),
    ...counted('changed'),
    ...counted('dropped'),
    ...(overview
      ? [
          {
            key: 'spec' as const,
            label: `${STORY_PLAN_REVIEW_COPY.story} ${specWords(view.spec)}`,
            tone: STORY_PLAN_REVIEW_TONES.spec,
            target: STORY_PLAN_OVERVIEW_TARGET,
          },
        ]
      : []),
    ...(unchanged > 0
      ? [
          {
            key: 'unchanged' as const,
            label: STORY_PLAN_REVIEW_COUNT_LABELS.unchanged(unchanged),
            tone: STORY_PLAN_REVIEW_TONES.unchanged,
          },
        ]
      : []),
  ]
  const total = view.questions.length
  const open = view.questions.filter((q) => q.answer === undefined)
  const target = open[0] ?? view.questions[0]
  return {
    ...(total > 0
      ? {
          questionsLine:
            open.length > 0
              ? STORY_PLAN_REVIEW_QUESTIONS_LINE(open.length, total)
              : STORY_PLAN_REVIEW_COPY.questionsAnswered,
        }
      : {}),
    ...(target ? { questionTarget: storyPlanQuestionTarget(target.id) } : {}),
    counts,
    features,
    newFeatures,
    ...(overview ? { overview } : {}),
    storyQuestions: view.questions
      .filter((q) => q.featureId === undefined || !ids.has(q.featureId))
      .map((q) => reviewQuestion(q, answering)),
    unchanged,
    hidden: own.filter((f) => f.mark === 'unchanged' && !features[f.id]).length,
    built,
    ...(view.builtChecked
      ? { builtChecked: processAlreadyBuiltCheckedLine(view.builtChecked) }
      : {}),
  }
}

/**
 * Where the story's planning stands on its page: waiting for the person at
 * its gate, or — the moment a decision is on its way — what was decided. Pure.
 */
export function storyPlanReviewStage(
  phase: StoryPlanRunPhase,
  deciding: string | undefined,
): StoryPlanReviewStage {
  if (deciding === 'approve') return 'approved'
  if (deciding === 'reject') return 'rejected'
  if (deciding === 'request-changes') return 'revising'
  return phase === 'ready' ? 'waiting' : phase
}

/** The gate's answers as the strip's buttons: Reject, Request changes, Approve plan. Pure. */
export function storyPlanReviewButtons(
  decisions: readonly StoryPlanDecision[],
): StoryPlanReviewButton[] {
  return STORY_PLAN_REVIEW_BUTTONS.flatMap((b) => {
    const decision = decisions.find((d) => d.choice === b.choice)
    return decision ? [{ ...decision, label: b.label, variant: b.variant }] : []
  })
}

/**
 * The feature whose row a jump lands on: the feature itself, or the one a
 * question is about; none for the Overview or a question about the story. Pure.
 */
export function storyPlanTargetFeature(
  view: Pick<StoryPlanReviewView, 'features' | 'newFeatures'> | undefined,
  target: StoryPlanReviewTarget,
): string | undefined {
  if (!view) return undefined
  return [...Object.values(view.features), ...view.newFeatures].find(
    (f) =>
      storyPlanFeatureTarget(f.id) === target ||
      f.questions.some((q) => storyPlanQuestionTarget(q.id) === target),
  )?.id
}

/**
 * Whether the story's feature list has nothing to show: none of the story's
 * own features shown and no feature the plan adds. Pure.
 */
export function storyPlanReviewListEmpty(
  view: Pick<StoryPlanReviewView, 'newFeatures'> | undefined,
  shown: number,
): boolean {
  return shown === 0 && !view?.newFeatures.length
}

/**
 * Whether a story feature shows in its list while the plan waits: one the plan
 * marks or asks about always does; with Only what the plan changes on, no
 * other; else as the list's own filters say. Pure.
 */
export function storyPlanReviewShows(
  view: Pick<StoryPlanReviewView, 'features'> | undefined,
  featureId: string,
  only: boolean,
  passes: boolean,
): boolean {
  if (!view) return passes
  if (view.features[featureId]) return true
  return only ? false : passes
}
