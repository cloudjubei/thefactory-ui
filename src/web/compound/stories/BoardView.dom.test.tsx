import { cleanup, render, screen, within } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { GetStoryResponse } from '../../../headless/api'
import BoardView from './BoardView'

afterEach(cleanup)

const story = (id: string, status: GetStoryResponse['status']): GetStoryResponse =>
  ({ id, title: `Story ${id}`, status, features: [] }) as unknown as GetStoryResponse

const STORIES = [story('a', 'pending'), story('b', 'done')]

function board(renderCardFooter?: (s: GetStoryResponse) => ReactNode) {
  return render(
    <BoardView
      stories={STORIES}
      storyDisplayIndex={() => undefined}
      onEdit={vi.fn()}
      onChangeStoryStatus={vi.fn()}
      {...(renderCardFooter ? { renderCardFooter } : {})}
    />,
  )
}

describe('BoardView', () => {
  it('shows what the host renders under each card, in that card', () => {
    board((s) => (s.id === 'a' ? <span>Not ready · 2</span> : null))
    const card = screen.getByText('Story a').closest('li')!
    expect(within(card).getByText('Not ready · 2')).toBeTruthy()
    const done = screen.getByText('Story b').closest('li')!
    expect(within(done).queryByText('Not ready · 2')).toBeNull()
    expect(done.children).toHaveLength(2)
  })

  it('shows nothing more under a card without a footer', () => {
    board()
    expect(screen.getByText('Story a').closest('li')!.children).toHaveLength(2)
  })
})
