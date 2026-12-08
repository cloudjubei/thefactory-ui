import { cleanup, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('react-native', async () => (await import('../supervisor/nativeTestMocks')).reactNativeMock)
vi.mock('../../hooks/useNativeTheme', async () => {
  const tokens = await import('../../../tokens/native')
  return {
    useNativeTheme: () => ({ theme: tokens.nativeLightTheme, status: tokens.nativeLightStatus }),
  }
})
const { none, pass } = vi.hoisted(() => ({
  none: () => null,
  pass: ({ children }: { children?: ReactNode }) => children,
}))
vi.mock('../../icons', () => ({
  IconArrowDown: none,
  IconArrowUp: none,
  IconBoard: none,
  IconList: none,
}))
vi.mock('../../primitives/Button', () => ({ Button: pass }))
vi.mock('../../primitives/Input', () => ({ Input: none }))
vi.mock('../../primitives/SegmentedControl', () => ({ default: none }))
vi.mock('../../primitives/Select', () => ({
  Select: pass,
  SelectContent: pass,
  SelectItem: pass,
  SelectTrigger: pass,
  SelectValue: none,
}))
vi.mock('../chat/signoff/IdChip', () => ({ default: pass }))
vi.mock('../chips/TicketChip', () => ({ default: none }))
vi.mock('../StatusControl', () => ({ default: none, STATUS_DOT_COLOR: {} }))
vi.mock('./GroupStoryBits', () => ({ GroupStoryChip: none, GroupStoryRunStatus: none }))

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

describe('GroupStoriesList slots (native)', () => {
  it('holds the header action, and each row’s chip after its title', () => {
    render(
      <GroupStoriesList
        {...props({
          headerAction: <span>header</span>,
          renderRowChip: (story) => <span>chip {story.id}</span>,
        })}
      />,
    )
    expect(screen.getByText('header')).toBeTruthy()
    expect(screen.getByText('chip gs1')).toBeTruthy()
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
})
