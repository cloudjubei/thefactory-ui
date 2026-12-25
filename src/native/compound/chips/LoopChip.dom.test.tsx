import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('react-native', () => vi.importActual('react-native-web'))
vi.mock('nativewind', () => ({ useColorScheme: () => ({ colorScheme: 'light' }) }))
vi.mock('../../icons', () => ({ IconLoop: () => null }))

import LoopChip from './LoopChip'

afterEach(cleanup)

describe('LoopChip (native)', () => {
  it('goes back to the loop where the host leads there', () => {
    const onOpen = vi.fn()
    render(<LoopChip onOpen={onOpen} />)
    fireEvent.click(screen.getByRole('button', { name: 'Back to the loop' }))
    expect(onOpen).toHaveBeenCalledTimes(1)
  })

  it('is a mark only elsewhere', () => {
    render(<LoopChip />)
    expect(screen.getByText('Loop')).toBeTruthy()
    expect(screen.queryByRole('button')).toBeNull()
  })
})
