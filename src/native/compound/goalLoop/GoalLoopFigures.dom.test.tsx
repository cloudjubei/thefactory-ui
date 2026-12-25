import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('react-native', () => vi.importActual('react-native-web'))
vi.mock('react-native-svg', async () => (await import('./goalLoopTestMocks')).svgMock)
vi.mock('nativewind', () => ({ useColorScheme: () => ({ colorScheme: 'light' }) }))

import { nativeLightStatus, nativeLightTheme } from '../../../tokens/native'
import GoalLoopFigures from './GoalLoopFigures'
import { colourOnPage } from './goalLoopTestMocks'

afterEach(cleanup)

const BUDGET = { key: 'budget', label: 'Budget', value: '$190', sub: 'of $200', bar: 0.95 } as const

describe('GoalLoopFigures (native)', () => {
  it('draws the bar of a spent budget in a colour of its own', () => {
    const bar = () =>
      getComputedStyle(screen.getByRole('progressbar', { name: 'Budget' }).firstElementChild!)
    render(<GoalLoopFigures tiles={[BUDGET]} />)
    expect(bar().width).toBe('95%')
    expect(bar().backgroundColor).toBe(colourOnPage(nativeLightTheme.accent.primary))
    cleanup()
    render(<GoalLoopFigures tiles={[{ ...BUDGET, spent: true }]} />)
    expect(bar().backgroundColor).toBe(colourOnPage(nativeLightStatus.working.bg))
  })
})
