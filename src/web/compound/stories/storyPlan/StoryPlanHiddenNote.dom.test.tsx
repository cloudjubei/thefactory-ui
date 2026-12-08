import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import StoryPlanHiddenNote from './StoryPlanHiddenNote'

afterEach(cleanup)

describe('StoryPlanHiddenNote', () => {
  it('says how many unchanged features are hidden, and shows them all on a press', () => {
    const setOnly = vi.fn()
    render(
      <StoryPlanHiddenNote
        review={{ hiddenLine: '58 unchanged features hidden · show all', setOnly }}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: '58 unchanged features hidden · show all' }))
    expect(setOnly).toHaveBeenCalledWith(false)
  })

  it('is nothing while every feature shows', () => {
    const { container } = render(<StoryPlanHiddenNote review={{ setOnly: vi.fn() }} />)
    expect(container.innerHTML).toBe('')
  })
})
