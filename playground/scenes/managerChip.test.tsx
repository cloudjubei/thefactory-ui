// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { managerChipStates } from '../testing/managerChipStates'
import { MANAGER_CHIP_SCENES } from './managerChip'

vi.stubGlobal(
  'ResizeObserver',
  class {
    observe() {}
    disconnect() {}
    unobserve() {}
  },
)
afterEach(cleanup)

const draw = (id: string) => MANAGER_CHIP_SCENES[0]!.states.find((s) => s.id === id)!.render()

describe('the Manager chip’s states', () => {
  managerChipStates(draw)

  it('group-run-ended: Delete is in the ⋯ menu, as its note says', () => {
    render(<>{draw('group-run-ended')}</>)
    fireEvent.click(screen.getByRole('button', { name: 'More actions' }))
    expect(screen.getByText('Delete group run…')).toBeTruthy()
  })
})
