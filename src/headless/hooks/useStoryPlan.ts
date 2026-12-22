import { useEffect, useMemo, useSyncExternalStore } from 'react'
import type { StoryPlanReading } from 'thefactory-tools/types'

import { useAuth } from '../api/AuthContext'
import { storyPlanGateView } from '../utils/storyPlanGate'
import type { StoryPlanGateView, StoryPlanState } from '../utils/storyPlanGateTypes'
import { StoryPlanStore } from './storyPlanStore'

export type UseStoryPlan = {
  /** The plan as the host reads it, with the answers on their way shown; undefined until read. */
  reading: StoryPlanReading | undefined
  /** The gate's view of the plan; undefined until read, or while the story is not being planned. */
  view: StoryPlanGateView | undefined
  loaded: boolean
  error: string | null
  answering: Record<string, string>
  /** Pick an answer to a plan question: shown at once, rolled back when refused. */
  answer: (questionId: string, answer: string) => Promise<boolean>
  /** Keep a feature found already built, or drop it again: shown at once, put back when refused. */
  keepBuilt: (featureId: string, keep: boolean) => Promise<boolean>
}

/**
 * A story's plan draft for its gate, read again whenever `revision` moves on —
 * pass the planning run's update time. Pass no story to read nothing.
 */
export function useStoryPlan(
  projectId: string | undefined,
  storyId: string | undefined,
  revision?: string | number,
): UseStoryPlan {
  const { token } = useAuth()
  const store = useMemo(
    () => (projectId && storyId ? new StoryPlanStore(projectId, storyId) : undefined),
    [projectId, storyId],
  )
  const state = useSyncExternalStore(
    store?.subscribe ?? NO_SUBSCRIBE,
    store?.getState ?? NO_STATE,
    store?.getState ?? NO_STATE,
  )
  useEffect(() => {
    if (token && store) void store.refresh()
  }, [token, store, revision])
  return useMemo(
    () => ({
      reading: state?.reading,
      view: state?.reading ? storyPlanGateView(state.reading) : undefined,
      loaded: state?.loaded ?? false,
      error: state?.error ?? null,
      answering: state?.answering ?? NO_ANSWERS,
      answer: store?.answer ?? NO_ANSWER,
      keepBuilt: store?.keepBuilt ?? NO_KEEP,
    }),
    [state, store],
  )
}

const NO_SUBSCRIBE = () => () => undefined
const NO_STATE = (): StoryPlanState | undefined => undefined
const NO_ANSWERS: Record<string, string> = {}
const NO_ANSWER = async () => false
const NO_KEEP = async () => false
