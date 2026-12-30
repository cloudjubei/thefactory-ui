import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('react-native', () => vi.importActual('react-native-web'))
vi.mock('nativewind', () => ({ useColorScheme: () => ({ colorScheme: 'light' }) }))
vi.mock('../../icons', () => ({ IconClose: () => null }))
vi.mock('../../primitives/Spinner', () => ({ default: () => null }))

import type { BranchCleanUpCardProps } from '../../../headless'
import BranchCleanUpCard from './BranchCleanUpCard'

afterEach(cleanup)

const props = (view: BranchCleanUpCardProps['view']): BranchCleanUpCardProps => ({
  view,
  saving: false,
  onConfirm: vi.fn(),
  onTurnOff: vi.fn(),
  onRetry: vi.fn(),
})
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }))

describe('native BranchCleanUpCard', () => {
  it('lists what goes, shows what stays on request, and passes each press on', () => {
    const card = props({
      kind: 'list',
      remove: [{ branch: 'feature/a', detail: 'On the remote' }],
      keep: [{ branch: 'feature/b', detail: 'Open pull request' }],
      confirm: { label: 'Delete 1 branch', branches: [{ branch: 'feature/a', tip: 'a1' }] },
      canRetry: false,
    })
    render(<BranchCleanUpCard {...card} />)
    expect(screen.getByText('feature/a')).toBeTruthy()
    expect(screen.queryByText('feature/b')).toBeNull()
    press('Show the 1 kept, and why')
    expect(screen.getByText('Open pull request')).toBeTruthy()
    press('Delete 1 branch')
    press('Turn off')
    expect(card.onConfirm).toHaveBeenCalledExactlyOnceWith([{ branch: 'feature/a', tip: 'a1' }])
    expect(card.onTurnOff).toHaveBeenCalledTimes(1)
  })

  it('offers to try again beside why', () => {
    const card = props({
      kind: 'list',
      remove: [],
      keep: [],
      problem: 'No remote.',
      canRetry: true,
    })
    render(<BranchCleanUpCard {...card} />)
    expect(screen.getByText('No remote.')).toBeTruthy()
    press('Try again')
    expect(card.onRetry).toHaveBeenCalledTimes(1)
  })

  it('says why a running clean-up is paused, with only a way to try again', () => {
    const card = props({ kind: 'paused', problem: 'Paused.', retrying: false })
    render(<BranchCleanUpCard {...card} />)
    expect(screen.getByText('Paused.')).toBeTruthy()
    expect(screen.queryByText('First clean-up')).toBeNull()
    expect(screen.getAllByRole('button')).toHaveLength(1)
    press('Try again')
    expect(card.onRetry).toHaveBeenCalledTimes(1)
  })

  it('says it is done, with what stayed', () => {
    const kept = [{ branch: 'feature/b', detail: 'New commits' }]
    render(<BranchCleanUpCard {...props({ kind: 'done', text: 'Done.', kept })} />)
    expect(screen.getByText('Done.')).toBeTruthy()
    expect(screen.getByText('New commits')).toBeTruthy()
    expect(screen.queryByRole('button')).toBeNull()
  })
})
