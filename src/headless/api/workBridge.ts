import { PROJECT_APP_HOST_READ_MESSAGES } from 'thefactory-tools/constants'
import type { ProjectAppHostReadMessage } from 'thefactory-tools/types'
import {
  projectAppRequestSummary,
  projectAppRunSummaries,
  projectAppStorySummary,
} from 'thefactory-tools/utils'

import { bridgeMessageName, type BridgeRequest } from '../utils/appBridge'
import { listFeatureRequests, listProcessRuns, listStories } from './generated'
import type { WorkBridgeRead, WorkBridgeReads, WorkBridgeStorySource } from './workBridgeTypes'

/**
 * The project's stories: the live StoriesProvider snapshot when loaded. A request during initial
 * loading still reads the backend rather than reporting a false empty state.
 */
const readStories: WorkBridgeRead = async (projectId, storySource) => {
  if (storySource?.loadError) throw storySource.loadError
  const stories = storySource?.isLoaded
    ? storySource.stories
    : (await listStories({ path: { projectId }, throwOnError: true })).data
  return (stories ?? []).map(projectAppStorySummary)
}

const readRuns: WorkBridgeRead = async (projectId) => {
  const { data } = await listProcessRuns({
    query: { projectId, rootOnly: true },
    throwOnError: true,
  })
  return projectAppRunSummaries(projectId, data ?? [])
}

const readRequests: WorkBridgeRead = async (projectId) => {
  const { data } = await listFeatureRequests({
    query: { fromProjectId: projectId },
    throwOnError: true,
  })
  return (data ?? []).map(projectAppRequestSummary)
}

const WORK_READS: WorkBridgeReads = {
  listStories: readStories,
  listRuns: readRuns,
  listRequests: readRequests,
}

function isHostReadMessage(name: string): name is ProjectAppHostReadMessage {
  return Object.hasOwn(PROJECT_APP_HOST_READ_MESSAGES, name)
}

/**
 * Read-only work summaries — the project's stories, its runs, and the feature requests it sent —
 * for the messages thefactory-tools' `PROJECT_APP_HOST_READ_MESSAGES` names, in the shapes every
 * capture host answers. Unowned messages pass through; credentials stay in the host.
 */
export async function dispatchWorkBridge(
  projectId: string | undefined,
  req: BridgeRequest,
  storySource?: WorkBridgeStorySource,
): Promise<unknown> {
  const name = bridgeMessageName(req.type)
  const read = isHostReadMessage(name)
    ? WORK_READS[PROJECT_APP_HOST_READ_MESSAGES[name]]
    : undefined
  if (!read) return undefined
  if (!projectId) return []
  try {
    return await read(projectId, storySource)
  } catch (err) {
    throw workError(err)
  }
}

/** Lift the readable backend message out of an axios error, as projectsError does. */
function workError(err: unknown): Error {
  const e = err as { response?: { data?: { error?: unknown } }; message?: unknown }
  const detail = e?.response?.data?.error
  if (typeof detail === 'string' && detail.trim()) return new Error(detail)
  if (err instanceof Error) return err
  if (typeof e?.message === 'string' && e.message) return new Error(e.message)
  return new Error('Work request failed')
}
