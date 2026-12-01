import { describe, expect, it } from 'vitest'

import { launchGroupStoryOptions } from './launchGroupStory'
import { LAUNCH_GROUP_STORY_COPY } from './launchGroupStoryConstants'

const part = (projectId: string) => ({ projectId, storyId: `${projectId}-s` })

describe('launchGroupStoryOptions', () => {
  it('lists the group stories with parts, in order, each with how many parts', () => {
    expect(
      launchGroupStoryOptions([
        { id: 'a', title: 'ZNR-1 Messaging', parts: [part('be'), part('admin')] },
        { id: 'b', title: 'Empty', parts: [] },
        { id: 'c', title: 'Logs', parts: [part('be')] },
      ]),
    ).toEqual([
      { id: 'a', label: 'ZNR-1 Messaging', detail: '2 parts' },
      { id: 'c', label: 'Logs', detail: '1 part' },
    ])
    expect(launchGroupStoryOptions([])).toEqual([])
  })
})

describe('LAUNCH_GROUP_STORY_COPY.hint', () => {
  it('names each step run as legs', () => {
    expect(LAUNCH_GROUP_STORY_COPY.hint(['Build', 'Fix'])).toBe(
      "“Build”, “Fix” runs once per part, in that part's project. Pick a group story, or let the run's planning step write one.",
    )
  })
})
