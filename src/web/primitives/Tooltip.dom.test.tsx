import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import Tooltip from './Tooltip'

afterEach(cleanup)

describe('Tooltip', () => {
  it('hands content given as a function a close that shuts it even while pinned', () => {
    render(
      <Tooltip
        content={(close) => (
          <button type="button" onClick={close}>
            Shut
          </button>
        )}
      >
        Anchor
      </Tooltip>,
    )
    fireEvent.click(screen.getByText('Anchor'))
    fireEvent.click(screen.getByRole('button', { name: 'Shut' }))
    expect(screen.queryByRole('tooltip')).toBeNull()
  })

  it('renders plain content as given', () => {
    render(<Tooltip content="Plain words">Anchor</Tooltip>)
    fireEvent.click(screen.getByText('Anchor'))
    expect(screen.getByRole('tooltip').textContent).toBe('Plain words')
  })
})
