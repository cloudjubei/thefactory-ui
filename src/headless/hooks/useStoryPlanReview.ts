import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import { storyPlanDecisions, storyPlanRunPhase } from '../utils/storyPlanGate'
import {
  storyPlanFeatureTarget,
  storyPlanReviewButtons,
  storyPlanReviewShows,
  storyPlanReviewStage,
  storyPlanReviewView,
} from '../utils/storyPlanReview'
import {
  STORY_PLAN_OVERVIEW_TARGET,
  STORY_PLAN_REVIEW_FLASH_MS,
  STORY_PLAN_REVIEW_HIDDEN_LINE,
  STORY_PLAN_REVIEW_STAGES,
} from '../utils/storyPlanReviewConstants'
import type {
  StoryPlanNote,
  StoryPlanReview,
  StoryPlanReviewFlash,
  StoryPlanReviewRun,
  StoryPlanReviewTarget,
} from '../utils/storyPlanReviewTypes'
import { processStopRef } from '../utils/stopKey'
import { useProcessRun } from './useProcessRun'
import { useStopState } from './useStopState'
import { useStoryPlan } from './useStoryPlan'

const NO_NOTE: StoryPlanNote = { words: '' }

function storyKey(run: StoryPlanReviewRun | undefined): string | undefined {
  return run && JSON.stringify([run.projectId, run.storyId ?? run.id])
}

function toggled(set: ReadonlySet<string>, id: string, on: boolean): Set<string> {
  const next = new Set(set)
  if (on) next.add(id)
  else next.delete(id)
  return next
}

/**
 * A story's plan, reviewed on its page while its planning run waits at the
 * plan gate: the view, what the person opened, jumps that outline what they
 * land on, answers to the planner's questions and keeping or dropping each
 * feature found already built shown at once, and the gate's
 * three answers — shown decided the moment one is sent and held while it goes,
 * the note for the planner kept until a decision goes through.
 * Pass no run to review nothing.
 */
export function useStoryPlanReview(run: StoryPlanReviewRun | undefined): StoryPlanReview {
  const live = useProcessRun(run?.id)
  const current = live.run ?? run
  const phase = current ? storyPlanRunPhase(current) : undefined
  const deciding = live.answering?.choice
  const stage = phase ? storyPlanReviewStage(phase, deciding) : undefined
  const waiting = stage === 'waiting'
  const plan = useStoryPlan(current?.projectId, current?.storyId, current?.updatedAt)
  const reading = plan.reading
  const view = useMemo(
    () => (waiting && reading ? storyPlanReviewView(reading, plan.answering) : undefined),
    [waiting, reading, plan.answering],
  )
  const stop = current ? processStopRef(current) : undefined
  const stopKey = stop?.key
  const story = storyKey(current)
  const [noteOpen, setNoteShown] = useStopState(stopKey, false)
  const [held, setHeld] = useState<StoryPlanNote>(NO_NOTE)
  const note = held.story === story ? held : NO_NOTE
  const setNote = useCallback(
    (words: string) => setHeld({ words, story, stop: stopKey }),
    [story, stopKey],
  )
  const setNoteOpen = useCallback(
    (open: boolean) => {
      setNoteShown(open)
      setHeld((now) => (now.story === story ? { ...now, putAway: !open } : now))
    },
    [setNoteShown, story],
  )
  const [only, setOnly] = useState(true)
  const [opened, setOpened] = useState<ReadonlySet<string>>(new Set())
  const [overviewOpen, setOverviewOpen] = useState(false)
  const [ownOpen, setOwnOpenSet] = useState<ReadonlySet<string>>(new Set())
  const [flash, setFlash] = useState<StoryPlanReviewFlash | undefined>(undefined)
  const flashes = useRef(0)

  useEffect(() => {
    if (!flash) return
    const timer = setTimeout(() => setFlash(undefined), STORY_PLAN_REVIEW_FLASH_MS)
    return () => clearTimeout(timer)
  }, [flash])

  const resume = live.resume
  const openedAt = stop?.parkedAt
  const writtenAt = note.stop
  const decide = useCallback(
    (choice: Parameters<StoryPlanReview['decide']>[0], sent?: string) => {
      const from = openedAt === undefined ? {} : { parkedAt: openedAt }
      void resume(choice, sent, undefined, undefined, undefined, undefined, undefined, from).then(
        (ok) => {
          if (!ok) return
          setNoteShown(false)
          setHeld((now) => (now.story === story && now.stop === writtenAt ? NO_NOTE : now))
        },
      )
    },
    [resume, openedAt, setNoteShown, story, writtenAt],
  )

  const jump = useCallback(
    (target: StoryPlanReviewTarget) => {
      setOnly(true)
      if (target === STORY_PLAN_OVERVIEW_TARGET) setOverviewOpen(true)
      const changed = Object.values(view?.features ?? {}).find(
        (f) => f.mark === 'changed' && storyPlanFeatureTarget(f.id) === target,
      )
      if (changed) setOpened((set) => toggled(set, changed.id, true))
      flashes.current += 1
      setFlash({ target, key: flashes.current })
    },
    [view],
  )

  const answerQuestion = plan.answer
  const keepBuilt = plan.keepBuilt
  const stageCopy = stage ? STORY_PLAN_REVIEW_STAGES[stage] : undefined
  return {
    runId: current?.id,
    stage,
    waiting,
    view,
    title: stageCopy?.title ?? '',
    ...(stageCopy?.line ? { line: stageCopy.line } : {}),
    buttons: phase ? storyPlanReviewButtons(storyPlanDecisions(phase, deciding)) : [],
    decide,
    noteOpen: waiting && noteOpen,
    setNoteOpen,
    note: note.words,
    setNote,
    ...(stopKey ? { stop: stopKey } : {}),
    ...(waiting && !noteOpen && note.words.trim() && !note.putAway && note.stop !== stopKey
      ? { noteUnsent: true as const }
      : {}),
    only,
    setOnly,
    isOpen: (featureId) => opened.has(featureId),
    toggleOpen: (featureId) => setOpened((set) => toggled(set, featureId, !set.has(featureId))),
    overviewOpen,
    toggleOverview: () => setOverviewOpen((open) => !open),
    isOwnOpen: (questionId) => ownOpen.has(questionId),
    setOwnOpen: (questionId, open) => setOwnOpenSet((set) => toggled(set, questionId, open)),
    flash,
    jump,
    answer: (questionId, answer) => void answerQuestion(questionId, answer),
    keepBuilt: (featureId, keep) => void keepBuilt(featureId, keep),
    shows: (featureId, passes) => storyPlanReviewShows(view, featureId, only, passes),
    ...(view && only && view.hidden > 0
      ? { hiddenLine: STORY_PLAN_REVIEW_HIDDEN_LINE(view.hidden) }
      : {}),
    error: plan.error ?? live.actionError,
  }
}
