import { cleanup, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { GroupStoryView } from '../utils/groupStoryTypes'
import { useGroupStoryPromptLookup } from './useGroupStoryPromptLookup'

const groupStories = vi.hoisted(() => ({ useGroupStories: vi.fn() }))
vi.mock('./useGroupStories', () => groupStories)

const STORY = {
  id: 'gs1',
  title: 'Chats',
  description: 'One each',
  partViews: [
    {
      projectId: 'p1',
      projectTitle: 'P1',
      storyId: 's1',
      storyTitle: 'Context',
      status: 'pending',
      featuresDone: 0,
      featuresTotal: 1,
      needs: [],
      features: [{ id: 'f1', title: 'Kind', status: 'pending' }],
    },
  ],
} as unknown as GroupStoryView

afterEach(() => {
  cleanup()
  vi.resetAllMocks()
})

describe('useGroupStoryPromptLookup', () => {
  it('names a group story chat’s group story as its page shows it', () => {
    groupStories.useGroupStories.mockReturnValue({ stories: [STORY] })
    const { result } = renderHook(() =>
      useGroupStoryPromptLookup({ groupId: 'g1', groupStoryId: 'gs1' }),
    )
    expect(groupStories.useGroupStories).toHaveBeenCalledWith('g1')
    expect(result.current('gs1')).toEqual({
      id: 'gs1',
      title: 'Chats',
      description: 'One each',
      parts: [
        {
          projectId: 'p1',
          storyId: 's1',
          title: 'Context',
          status: 'pending',
          features: [{ id: 'f1', title: 'Kind', status: 'pending' }],
        },
      ],
    })
    expect(result.current('other')).toBeUndefined()
  })

  it('reads no group stories for a chat that is not about one', () => {
    groupStories.useGroupStories.mockReturnValue({ stories: [] })
    const { result } = renderHook(() => useGroupStoryPromptLookup({ groupId: 'g1' }))
    expect(groupStories.useGroupStories).toHaveBeenCalledWith(undefined)
    expect(result.current('gs1')).toBeUndefined()
    renderHook(() => useGroupStoryPromptLookup(undefined))
    expect(groupStories.useGroupStories).toHaveBeenLastCalledWith(undefined)
  })
})
