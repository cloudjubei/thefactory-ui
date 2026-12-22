import { useEffect, useMemo, useState } from 'react'
import {
  STORY_PLAN_OVERVIEW_TARGET,
  STORY_PLAN_REVIEW_FLASH_MS,
  STORY_PLAN_REVIEW_HIDDEN_LINE,
  STORY_PLAN_REVIEW_STAGES,
  storyPlanDecisions,
  storyPlanFeatureTarget,
  storyPlanReviewButtons,
  storyPlanReviewShows,
  storyPlanReviewStage,
  storyPlanReviewView,
  withPlanBuiltKeep,
  withPlanQuestionAnswer,
  type StoryPlanDecision,
  type StoryPlanReview,
  type StoryPlanReviewFlash,
  type StoryPlanReviewStage,
} from 'thefactory-ui/headless'
import {
  planReviewReading,
  type PlanReviewAnswers,
  type PlanReviewBuilt,
} from './storyPlanReviewFixtures'

/** Where a state starts: the story's size, its answers, and what the person has open or decided. */
export type PlanReviewStart = {
  big?: boolean
  answers?: PlanReviewAnswers
  only?: boolean
  open?: string[]
  overviewOpen?: boolean
  noteOpen?: boolean
  ownOpen?: string[]
  stage?: Exclude<StoryPlanReviewStage, 'waiting'>
  built?: PlanReviewBuilt
}

const toggled = (set: ReadonlySet<string>, id: string, on: boolean) => {
  const next = new Set(set)
  if (on) next.add(id)
  else next.delete(id)
  return next
}

/** The story page's plan review over fixed sample data, every press working as the app's does. */
export function useDemoStoryPlanReview(start: PlanReviewStart): StoryPlanReview {
  const [reading, setReading] = useState(() =>
    planReviewReading(!!start.big, start.answers, start.built ?? false),
  )
  const [only, setOnly] = useState(start.only ?? true)
  const [opened, setOpened] = useState<ReadonlySet<string>>(new Set(start.open))
  const [overviewOpen, setOverviewOpen] = useState(!!start.overviewOpen)
  const [noteOpen, setNoteOpen] = useState(!!start.noteOpen)
  const [note, setNote] = useState('')
  const [ownOpen, setOwnOpen] = useState<ReadonlySet<string>>(new Set(start.ownOpen))
  const [deciding, setDeciding] = useState<StoryPlanDecision['choice'] | undefined>(undefined)
  const [flash, setFlash] = useState<StoryPlanReviewFlash | undefined>(undefined)
  useEffect(() => {
    if (!flash) return
    const timer = setTimeout(() => setFlash(undefined), STORY_PLAN_REVIEW_FLASH_MS)
    return () => clearTimeout(timer)
  }, [flash])
  const stage = start.stage ?? storyPlanReviewStage('ready', deciding)
  const waiting = stage === 'waiting'
  const view = useMemo(
    () => (waiting ? storyPlanReviewView(reading) : undefined),
    [waiting, reading],
  )
  const copy = STORY_PLAN_REVIEW_STAGES[stage]
  return {
    runId: 'plan-run',
    stage,
    waiting,
    view,
    title: copy.title,
    ...(copy.line ? { line: copy.line } : {}),
    buttons: storyPlanReviewButtons(
      storyPlanDecisions(start.stage ? 'approved' : 'ready', deciding),
    ),
    decide: (choice) => {
      setNoteOpen(false)
      setNote('')
      setDeciding(choice)
    },
    noteOpen: waiting && noteOpen,
    setNoteOpen,
    note,
    setNote,
    only,
    setOnly,
    isOpen: (id) => opened.has(id),
    toggleOpen: (id) => setOpened((set) => toggled(set, id, !set.has(id))),
    overviewOpen,
    toggleOverview: () => setOverviewOpen((open) => !open),
    isOwnOpen: (id) => ownOpen.has(id),
    setOwnOpen: (id, open) => setOwnOpen((set) => toggled(set, id, open)),
    flash,
    jump: (target) => {
      setOnly(true)
      if (target === STORY_PLAN_OVERVIEW_TARGET) setOverviewOpen(true)
      if (target === storyPlanFeatureTarget('tests'))
        setOpened((set) => toggled(set, 'tests', true))
      setFlash((prev) => ({ target, key: (prev?.key ?? 0) + 1 }))
    },
    answer: (questionId, answer) =>
      setReading((r) => withPlanQuestionAnswer(r, questionId, answer)),
    keepBuilt: (featureId, keep) => setReading((r) => withPlanBuiltKeep(r, featureId, keep)),
    shows: (id, passes) => storyPlanReviewShows(view, id, only, passes),
    ...(view && only && view.hidden > 0
      ? { hiddenLine: STORY_PLAN_REVIEW_HIDDEN_LINE(view.hidden) }
      : {}),
    error: null,
  }
}
