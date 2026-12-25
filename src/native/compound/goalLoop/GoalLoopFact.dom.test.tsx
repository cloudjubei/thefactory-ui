import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('react-native', () => vi.importActual('react-native-web'))
vi.mock('react-native-svg', async () => (await import('./goalLoopTestMocks')).svgMock)
vi.mock('nativewind', () => ({ useColorScheme: () => ({ colorScheme: 'light' }) }))

import { nativeLightStatus, nativeLightTheme } from '../../../tokens/native'
import { GoalTests, type GoalTestsProps } from './GoalLoopFact'
import { colourOnPage } from './goalLoopTestMocks'

afterEach(cleanup)

describe('GoalTests (native)', () => {
  it.each<[GoalTestsProps['tone'], string]>([
    ['good', nativeLightStatus.done.bg],
    ['bad', nativeLightStatus.stuck.bg],
    ['plain', nativeLightTheme.border.strong],
  ])('draws tests that are %s in their own tone', (tone, colour) => {
    render(<GoalTests title="1 test" tests={[{ id: 'a › b', name: 'b', file: 'a' }]} tone={tone} />)
    const edge = getComputedStyle(screen.getByText('b').parentElement!).borderLeftColor
    expect(edge).toBe(colourOnPage(colour))
  })
})
