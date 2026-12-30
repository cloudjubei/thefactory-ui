import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { BranchCleanUpCardProps } from '../../../headless'
import BranchCleanUpCard from './BranchCleanUpCard'

afterEach(cleanup)

const props = (view: BranchCleanUpCardProps['view'], saving = false): BranchCleanUpCardProps => ({
  view,
  saving,
  onConfirm: vi.fn(),
  onTurnOff: vi.fn(),
  onRetry: vi.fn(),
})
const LIST: BranchCleanUpCardProps['view'] = {
  kind: 'list',
  remove: [{ branch: 'feature/a', detail: 'On the remote' }],
  keep: [{ branch: 'feature/b', detail: 'Open pull request' }],
  confirm: { label: 'Delete 1 branch', branches: [{ branch: 'feature/a', tip: 'a1' }] },
  canRetry: false,
}
const button = (name: string) => screen.getByRole('button', { name }) as HTMLButtonElement

describe('BranchCleanUpCard', () => {
  it('lists what goes, shows what stays on request, and passes each press on', () => {
    const card = props(LIST)
    render(<BranchCleanUpCard {...card} />)
    expect(screen.getByRole('region', { name: 'First clean-up' })).toBeTruthy()
    expect(screen.getByText('feature/a')).toBeTruthy()
    expect(screen.queryByText('feature/b')).toBeNull()
    fireEvent.click(button('Show the 1 kept, and why'))
    expect(screen.getByText('Open pull request')).toBeTruthy()
    expect(button('Hide the 1 kept').getAttribute('aria-expanded')).toBe('true')
    fireEvent.click(button('Delete 1 branch'))
    fireEvent.click(button('Turn off'))
    expect(card.onConfirm).toHaveBeenCalledExactlyOnceWith([{ branch: 'feature/a', tip: 'a1' }])
    expect(card.onTurnOff).toHaveBeenCalledTimes(1)
  })

  it('never submits the form it sits in', () => {
    const onSubmit = vi.fn((event: { preventDefault: () => void }) => event.preventDefault())
    render(
      <form onSubmit={onSubmit}>
        <BranchCleanUpCard {...props({ ...LIST, problem: 'No.', canRetry: true })} />
      </form>,
    )
    for (const each of screen.getAllByRole('button')) fireEvent.click(each)
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('offers to try again beside why, and holds its presses while the setting is saved', () => {
    const { confirm: _none, ...unread } = LIST
    const card = props(
      { ...unread, remove: [], keep: [], problem: 'No remote.', canRetry: true },
      true,
    )
    render(<BranchCleanUpCard {...card} />)
    expect(screen.getByRole('alert').textContent).toBe('No remote.')
    expect(button('Turn off').disabled).toBe(true)
    fireEvent.click(button('Try again'))
    expect(card.onRetry).toHaveBeenCalledTimes(1)
  })

  it('says why a running clean-up is paused, with only a way to try again', () => {
    const card = props({ kind: 'paused', problem: 'Paused.', retrying: false })
    const view = render(<BranchCleanUpCard {...card} />)
    expect(screen.getByRole('alert').textContent).toContain('Paused.')
    expect(screen.queryByRole('region')).toBeNull()
    expect(screen.getAllByRole('button')).toHaveLength(1)
    fireEvent.click(button('Try again'))
    expect(card.onRetry).toHaveBeenCalledTimes(1)
    view.rerender(
      <BranchCleanUpCard {...props({ kind: 'paused', problem: 'Paused.', retrying: true })} />,
    )
    expect((screen.getByRole('button') as HTMLButtonElement).disabled).toBe(true)
  })

  it('says it is done, with what stayed', () => {
    const view = render(<BranchCleanUpCard {...props({ kind: 'done', text: 'Done.', kept: [] })} />)
    expect(screen.getByRole('status').textContent).toBe('Done.')
    expect(screen.queryByRole('region')).toBeNull()
    const kept = [{ branch: 'feature/b', detail: 'New commits' }]
    view.rerender(<BranchCleanUpCard {...props({ kind: 'done', text: 'Done.', kept })} />)
    expect(screen.getByText('New commits')).toBeTruthy()
    expect(screen.queryByRole('button')).toBeNull()
  })
})
