import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { GROUP_STORY_LIST_FILTER_DEFAULT } from '../../../headless/utils/groupStoryConstants'
import type { GroupStoryView } from '../../../headless/utils/groupStoryTypes'
import GroupStoriesList, { type GroupStoriesListProps } from './GroupStoriesList'

afterEach(cleanup)

const STORY: GroupStoryView = {
  id: 'gs1',
  groupId: 'factory',
  title: 'Conflict-safe editing',
  description: '',
  parts: [],
  createdAt: 'a',
  updatedAt: 'b',
  partViews: [],
  linkViews: [],
  steps: [],
  problems: [],
}

const props = (over: Partial<GroupStoriesListProps> = {}): GroupStoriesListProps => ({
  stories: [STORY],
  filter: GROUP_STORY_LIST_FILTER_DEFAULT,
  onFilterChange: vi.fn(),
  onOpenStory: vi.fn(),
  onRun: vi.fn(),
  onOpenRun: vi.fn(),
  ...over,
})

describe('GroupStoriesList slots', () => {
  it('holds the header action beside New, and each row’s chip after its title', () => {
    const onOpenStory = vi.fn()
    const chip = vi.fn((story: GroupStoryView) => <span>chip {story.id}</span>)
    render(
      <GroupStoriesList
        {...props({
          onOpenStory,
          onNew: vi.fn(),
          headerAction: <span>header</span>,
          renderRowChip: chip,
        })}
      />,
    )
    expect(screen.getByText('header')).toBeTruthy()
    expect(screen.getByText('chip gs1')).toBeTruthy()
    fireEvent.click(screen.getByText('Conflict-safe editing'))
    expect(onOpenStory).toHaveBeenCalledWith('gs1')
  })

  it('holds each card’s chip on the board', () => {
    render(
      <GroupStoriesList
        {...props({
          filter: { ...GROUP_STORY_LIST_FILTER_DEFAULT, layout: 'board' },
          renderRowChip: () => <span>card chip</span>,
        })}
      />,
    )
    expect(screen.getByText('card chip')).toBeTruthy()
  })

  it('shows no chip without the slot', () => {
    render(<GroupStoriesList {...props()} />)
    expect(screen.queryByText(/chip/)).toBeNull()
  })
})
