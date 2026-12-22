import { PROCESS_PLAN_GATE_CHOICES, PROCESS_PLAN_GATE_STEP_ID } from 'thefactory-tools/constants'
import type {
  ProcessRun,
  ProcessStep,
  StoryPlanBuilt,
  StoryPlanQuestion,
  StoryPlanReading,
  StoryPlanSpecChange,
} from 'thefactory-tools/types'

import { stopEvidenceView } from './stopFinding'
import {
  PLAN_GATE_KIND,
  STORY_PLAN_FEATURE_FIELD_LABELS,
  STORY_PLAN_GATE_COPY,
  STORY_PLAN_MARK_LABELS,
  STORY_PLAN_MARK_ORDER,
  STORY_PLAN_OPEN_QUESTIONS_LINE,
  STORY_PLAN_STORY_FIELD_LABELS,
} from './storyPlanGateConstants'
import type {
  StoryPlanDecision,
  StoryPlanFeatureRow,
  StoryPlanBuiltRow,
  StoryPlanGateView,
  StoryPlanQuestionRow,
  StoryPlanRunPhase,
  StoryPlanSpecRow,
} from './storyPlanGateTypes'

/** Whether a step is the gate that decides a plan. Pure. */
export function isPlanGateStep(step: Pick<ProcessStep, 'kind' | 'gateKind'> | undefined): boolean {
  return step?.kind === 'gate' && step.gateKind === PLAN_GATE_KIND
}

function inWords(value: unknown): string {
  if (value === undefined || value === null || value === '') return STORY_PLAN_GATE_COPY.empty
  if (Array.isArray(value)) return value.length > 0 ? value.join(', ') : STORY_PLAN_GATE_COPY.empty
  if (typeof value === 'object' && Array.isArray((value as { kinds?: unknown }).kinds)) {
    return inWords((value as { kinds: unknown[] }).kinds)
  }
  return String(value)
}

function specRow(change: StoryPlanSpecChange): StoryPlanSpecRow {
  return {
    field: change.field,
    label: STORY_PLAN_STORY_FIELD_LABELS[change.field],
    before: inWords(change.before),
    after: inWords(change.after),
  }
}

function changedInWords(fields: readonly string[]): string {
  const words = fields.map(
    (f) => STORY_PLAN_FEATURE_FIELD_LABELS[f as keyof typeof STORY_PLAN_FEATURE_FIELD_LABELS] ?? f,
  )
  const line = words.join(', ')
  return line ? line.charAt(0).toUpperCase() + line.slice(1) : ''
}

function questionRow(
  question: StoryPlanQuestion,
  titles: Map<string, string>,
): StoryPlanQuestionRow {
  const picked = question.answer ?? question.answers[0]
  const ready = question.answers.map((text, i) => ({
    text,
    recommended: i === 0,
    picked: text === picked,
  }))
  const own =
    question.answer !== undefined && !question.answers.includes(question.answer)
      ? [{ text: question.answer, recommended: false, picked: true }]
      : []
  const about = question.featureId ? titles.get(question.featureId) : undefined
  return {
    id: question.id,
    question: question.question,
    ...(about ? { about } : {}),
    answers: [...ready, ...own],
    answered: question.answer !== undefined,
  }
}

/**
 * What was found already built, each by its feature's title — or the story —
 * with where it is, who found it, its evidence as chips, and whether approving
 * drops it: a feature the person did not keep. Pure.
 */
export function storyPlanBuiltRows(
  view: Pick<StoryPlanReading['view'], 'features' | 'built'>,
): StoryPlanBuiltRow[] {
  const titles = new Map(view.features.map((f) => [f.id, f.title]))
  return (view.built ?? []).map((b) => {
    const found = {
      evidence: b.evidence,
      by: b.by ?? ('planner' as const),
      chips: (b.links ?? []).map(stopEvidenceView),
    }
    return b.featureId !== undefined
      ? {
          featureId: b.featureId,
          about: titles.get(b.featureId) ?? b.featureId,
          ...found,
          drop: !b.keep,
        }
      : { about: STORY_PLAN_GATE_COPY.wholeStory, ...found, drop: false }
  })
}

function keptOn(built: StoryPlanBuilt[] | undefined, featureId: string, keep: boolean) {
  return built?.map((b) => {
    if (b.featureId !== featureId) return b
    const { keep: _keep, ...rest } = b
    return keep ? { ...rest, keep: true as const } : rest
  })
}

/** The plan with the person's keep — or drop again — on a feature found built, shown before the host answers. Pure. */
export function withPlanBuiltKeep(
  reading: StoryPlanReading,
  featureId: string,
  keep: boolean,
): StoryPlanReading {
  const draftBuilt = keptOn(reading.draft.built, featureId, keep)
  const viewBuilt = keptOn(reading.view.built, featureId, keep)
  return {
    ...reading,
    draft: { ...reading.draft, ...(draftBuilt ? { built: draftBuilt } : {}) },
    view: { ...reading.view, ...(viewBuilt ? { built: viewBuilt } : {}) },
  }
}

/**
 * The plan gate: a one-line sum of how the plan leaves the features, each spec
 * change before and after, each feature marked — new first — with what changed,
 * the questions with their ready answers, what the planned story would still
 * lack, the notes that sent it back, and the features before and after. Pure.
 */
export function storyPlanGateView(reading: Pick<StoryPlanReading, 'view'>): StoryPlanGateView {
  const { view } = reading
  const counts = STORY_PLAN_MARK_ORDER.map(
    (mark) => [mark, view.features.filter((f) => f.mark === mark).length] as const,
  ).filter(([, n]) => n > 0)
  const summary =
    counts.length > 0
      ? counts.map(([mark, n]) => `${n} ${STORY_PLAN_MARK_LABELS[mark].toLowerCase()}`).join(' · ')
      : STORY_PLAN_GATE_COPY.noFeatures
  const features: StoryPlanFeatureRow[] = [...view.features]
    .sort((a, b) => STORY_PLAN_MARK_ORDER.indexOf(a.mark) - STORY_PLAN_MARK_ORDER.indexOf(b.mark))
    .map((f) => ({
      id: f.id,
      title: f.title,
      mark: f.mark,
      markLabel: STORY_PLAN_MARK_LABELS[f.mark],
      changed: f.mark === 'changed' ? changedInWords(f.changed) : '',
    }))
  const titles = new Map(view.features.map((f) => [f.id, f.title]))
  const side = (f: (typeof view.features)[number]) => ({ id: f.id, title: f.title, mark: f.mark })
  const open = view.questions.filter((q) => q.answer === undefined && q.answers.length > 0).length
  return {
    summary,
    ...(open > 0 ? { openQuestionsLine: STORY_PLAN_OPEN_QUESTIONS_LINE(open) } : {}),
    spec: view.spec.map(specRow),
    features,
    questions: view.questions.map((q) => questionRow(q, titles)),
    notReady: view.notReady.map((p) => p.message),
    changeRequests: view.changeRequests.map((c) => c.note),
    sideBySide: {
      before: view.features.filter((f) => f.mark !== 'new').map(side),
      after: [
        ...view.features.filter((f) => f.mark !== 'dropped' && f.mark !== 'new'),
        ...view.features.filter((f) => f.mark === 'new'),
      ].map(side),
    },
    built: storyPlanBuiltRows(view),
  }
}

/** The plan with a question answered, as the gate shows it at once before the host agrees. Pure. */
export function withPlanQuestionAnswer(
  reading: StoryPlanReading,
  questionId: string,
  answer: string,
): StoryPlanReading {
  return {
    ...reading,
    view: {
      ...reading.view,
      questions: reading.view.questions.map((q) => (q.id === questionId ? { ...q, answer } : q)),
    },
  }
}

/** Where a planning run stands: drafting, revising after a note, waiting at its gate, or ended. Pure. */
export function storyPlanRunPhase(
  run: Pick<ProcessRun, 'status' | 'park' | 'ledger'>,
): StoryPlanRunPhase {
  const gate = [...run.ledger]
    .reverse()
    .find((e) => e.override && e.stepId === PROCESS_PLAN_GATE_STEP_ID)
  if (run.status === 'succeeded') return 'approved'
  if (run.status === 'failed' || run.status === 'cancelled') {
    return gate?.override?.choice === 'reject' ? 'rejected' : 'stopped'
  }
  if (run.status === 'parked' && run.park?.reason === 'gate') return 'ready'
  return gate?.override?.choice === 'request-changes' ? 'revising' : 'planning'
}

/** Whether a run plans a story: its plan ends at a plan gate. Pure. */
export function isStoryPlanningRun(run: Pick<ProcessRun, 'plan'>): boolean {
  return run.plan.steps.some(isPlanGateStep)
}

/** Whether a plan is still there to read at this phase: not once the run has ended. Pure. */
export function storyPlanPhaseReads(phase: StoryPlanRunPhase | undefined): boolean {
  return phase === undefined || phase === 'planning' || phase === 'revising' || phase === 'ready'
}

/**
 * The plan gate's three answers as the story page offers them — approval
 * first — while the plan waits at its gate: the one on its way shown pending,
 * every one held while it goes, so a second press sends nothing. None at any
 * other phase. Pure.
 */
export function storyPlanDecisions(
  phase: StoryPlanRunPhase,
  answering: string | undefined,
): StoryPlanDecision[] {
  if (phase !== 'ready') return []
  return PROCESS_PLAN_GATE_CHOICES.map((c) => ({
    choice: c.choice as StoryPlanDecision['choice'],
    label: c.label,
    detail: c.detail,
    primary: c.primary === true,
    pending: answering === c.choice,
    disabled: answering !== undefined,
    takesNote: c.choice === 'request-changes',
    confirms: c.choice === 'reject',
  }))
}

/** The story's planning run while it plans or waits at its gate; none once it ended. Pure. */
export function storyPlanningRunOf<T extends Pick<ProcessRun, 'storyId' | 'status' | 'plan'>>(
  runs: readonly T[],
  storyId: string,
): T | undefined {
  return runs.find(
    (r) =>
      r.storyId === storyId &&
      isStoryPlanningRun(r) &&
      r.status !== 'succeeded' &&
      r.status !== 'failed' &&
      r.status !== 'cancelled',
  )
}
