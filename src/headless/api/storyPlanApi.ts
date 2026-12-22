import type { StoryPlanReading } from 'thefactory-tools/types'

import { answerStoryPlanQuestion, getStoryPlan, keepStoryPlanBuilt } from './generated'

/** A story's plan draft with the story as it would be after it; `undefined` while it is not being planned. */
export async function readStoryPlan(
  projectId: string,
  storyId: string,
): Promise<StoryPlanReading | undefined> {
  try {
    const { data } = await getStoryPlan({ path: { projectId, storyId }, throwOnError: true })
    return data as StoryPlanReading
  } catch (err) {
    if ((err as { response?: { status?: number } }).response?.status === 404) return undefined
    throw err
  }
}

/** Answer one of the plan's questions; the answer is the plan as it is now. */
export async function saveStoryPlanAnswer(
  projectId: string,
  storyId: string,
  questionId: string,
  answer: string,
): Promise<StoryPlanReading> {
  const { data } = await answerStoryPlanQuestion({
    path: { projectId, storyId, questionId },
    body: { answer },
    throwOnError: true,
  })
  return data as StoryPlanReading
}

/** Keep a feature found already built, to build it as planned, or drop it on approval; the answer is the plan as it is now. */
export async function saveStoryPlanBuiltKeep(
  projectId: string,
  storyId: string,
  featureId: string,
  keep: boolean,
): Promise<StoryPlanReading> {
  const { data } = await keepStoryPlanBuilt({
    path: { projectId, storyId, featureId },
    body: { keep },
    throwOnError: true,
  })
  return data as StoryPlanReading
}
