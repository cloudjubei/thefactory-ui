import type { ProjectAppBridgeHost } from 'thefactory-tools/types'

import type { GetStoryResponse } from './generated'

/** The project's stories as the StoriesProvider holds them. */
export type WorkBridgeStorySource = {
  stories: GetStoryResponse[]
  isLoaded: boolean
  loadError: Error | null
}

/** Reads one kind of the project's work and answers its summaries. */
export type WorkBridgeRead = (
  projectId: string,
  storySource: WorkBridgeStorySource | undefined,
) => Promise<unknown>

/** The work reads, each under the host method that answers it. */
export type WorkBridgeReads = Partial<Record<keyof ProjectAppBridgeHost, WorkBridgeRead>>
