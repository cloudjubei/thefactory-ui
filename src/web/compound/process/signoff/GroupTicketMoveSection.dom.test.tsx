import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { GroupTicketMovePanel } from './GroupTicketMoveSection'

afterEach(cleanup)

const notMoved = {
  key: 'SHOP-412',
  badge: { label: 'Not moved', tone: 'stuck' as const },
  line: 'SHOP-412 is still In review',
  reason: 'The tracker refused the move.',
  canRetry: true,
}

describe('GroupTicketMovePanel', () => {
  it('shows nothing when no ticket move was tried', () => {
    const { container } = render(
      <GroupTicketMovePanel rows={[]} retrying={false} error={null} onRetry={vi.fn()} />,
    )
    expect(container.textContent).toBe('')
  })

  it('shows the badge, the line, the tracker’s reason and Retry', () => {
    const onRetry = vi.fn()
    render(
      <GroupTicketMovePanel rows={[notMoved]} retrying={false} error={null} onRetry={onRetry} />,
    )
    expect(screen.getByText('Not moved')).toBeTruthy()
    expect(screen.getByText('SHOP-412 is still In review')).toBeTruthy()
    expect(screen.getByText('The tracker refused the move.')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })

  it('says Moving… while a retry waits, and the red line once it failed', () => {
    const { rerender } = render(
      <GroupTicketMovePanel rows={[notMoved]} retrying error={null} onRetry={vi.fn()} />,
    )
    expect((screen.getByRole('button', { name: 'Moving…' }) as HTMLButtonElement).disabled).toBe(
      true,
    )
    rerender(
      <GroupTicketMovePanel
        rows={[notMoved]}
        retrying={false}
        error="Retry failed. SHOP-412 is still In review."
        onRetry={vi.fn()}
      />,
    )
    expect(screen.getByRole('alert').textContent).toBe('Retry failed. SHOP-412 is still In review.')
  })

  it('offers no Retry on a ticket that moved', () => {
    render(
      <GroupTicketMovePanel
        rows={[
          {
            ...notMoved,
            badge: { label: 'Moved', tone: 'done' },
            line: 'SHOP-412 to Ready for QA',
            reason: undefined,
            canRetry: false,
          },
        ]}
        retrying={false}
        error={null}
        onRetry={vi.fn()}
      />,
    )
    expect(screen.queryByRole('button')).toBeNull()
  })
})
