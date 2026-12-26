import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('react-native', () => vi.importActual('react-native-web'))
vi.mock('nativewind', () => ({ useColorScheme: () => ({ colorScheme: 'light' }) }))
vi.mock('react-native-svg', () => ({ default: 'svg', Polyline: 'polyline' }))

import type { ProcessStopCauseView } from '../../../headless/utils/processStopCauseTypes'
import { shownColor } from '../../../testing/shownColor'
import { nativeLightStatus } from '../../../tokens/native'
import RunStopCauseCard from './RunStopCauseCard'

afterEach(cleanup)

describe('RunStopCauseCard', () => {
  it.each([
    ['waiting', 'on_hold'],
    ['delivered', 'done'],
  ] as const)('has a dot while %s that shows on its own card', (state, tone) => {
    const view = {
      state,
      heading: 'Waiting on Recipes API',
      request: { title: 'Return the amounts' },
      detail: 'Goes on by itself.',
    } as ProcessStopCauseView
    render(<RunStopCauseCard view={view} />)
    expect(getComputedStyle(screen.getByTestId('state-dot')).backgroundColor).toBe(
      shownColor(nativeLightStatus[tone].softFg),
    )
  })
})
