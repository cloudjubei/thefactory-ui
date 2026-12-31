import type { PressableProps } from 'react-native'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('react-native', async () => {
  const { createElement } = await import('react')
  const web = await vi.importActual<typeof import('react-native')>('react-native-web')
  return {
    ...web,
    /** With `selected` on the page, which react-native-web does not read from the state. */
    Pressable: ({ accessibilityState, ...props }: PressableProps) =>
      createElement(web.Pressable, {
        ...props,
        ...{ 'aria-selected': accessibilityState?.selected },
      }),
  }
})
vi.mock('react-native-svg', async () => (await import('./goalLoopTestMocks')).svgMock)
vi.mock('nativewind', () => ({ useColorScheme: () => ({ colorScheme: 'light' }) }))

import type { UseGoalLoop } from '../../../headless'
import { nativeLightTheme } from '../../../tokens/native'
import { OverlayProvider } from '../../primitives/Overlay'
import GoalLoopStartCard from './GoalLoopStartCard'
import { colourOnPage } from './goalLoopTestMocks'

afterEach(cleanup)

type Start = UseGoalLoop['start']
const goal = (id: string, chosen: boolean): Start['goals'][number] => ({
  id,
  chosen,
  version: 1,
  name: `Goal ${id}`,
  line: 'Counted tests failing: down to 0',
  approvedAt: 0,
})

function show(over: Partial<Start> = {}): Start {
  const start: Start = {
    goals: [goal('one', true), goal('two', false)],
    busy: false,
    choose: vi.fn(),
    budget: '250',
    setBudget: vi.fn(),
    agents: {
      rows: [],
      add: vi.fn(),
      move: vi.fn(),
      step: vi.fn(),
      choose: vi.fn(),
      takeLimit: vi.fn(),
      settle: vi.fn(),
    },
    canStart: true,
    go: vi.fn(async () => true),
    back: vi.fn(),
    ...over,
  }
  render(
    <OverlayProvider>
      <GoalLoopStartCard start={start} />
    </OverlayProvider>,
  )
  return start
}

const budget = () => screen.getByLabelText('Budget (required)')
const goalNamed = (name: string) => screen.getByText(name).closest('[role="button"]')!

describe('GoalLoopStartCard (native)', () => {
  it('says there is no loop yet only where there is none', () => {
    show()
    expect(screen.getByRole('heading', { name: 'New loop' })).toBeTruthy()
    expect(screen.queryByText('No loop yet')).toBeNull()
    cleanup()

    show({ back: undefined })
    expect(screen.getByRole('heading', { name: 'No loop yet' })).toBeTruthy()
  })

  it('starts from the keyboard once it can, and not before', () => {
    const early = show({ canStart: false })
    fireEvent.keyDown(budget(), { key: 'Enter' })
    expect(early.go).not.toHaveBeenCalled()
    cleanup()

    const ready = show()
    fireEvent.keyDown(budget(), { key: 'Enter' })
    expect(ready.go).toHaveBeenCalledTimes(1)
  })

  it('names the list by what its order means once there are several, and says what a budget must cover', () => {
    const calm = show()
    expect(screen.getByText('Agent')).toBeTruthy()
    cleanup()

    const rule = 'Each round goes to the first that can work.'
    show({ agents: { ...calm.agents, rule }, budgetHint: 'Type an amount above $0.' })
    expect(screen.getByText(`Agents. ${rule}`)).toBeTruthy()
    expect(screen.getByText('Type an amount above $0.')).toBeTruthy()
  })

  it('marks the chosen goal, and only that one', () => {
    show()
    const [chosen, other] = [goalNamed('Goal one'), goalNamed('Goal two')]
    expect([chosen, other].map((el) => el.getAttribute('aria-selected'))).toEqual(['true', 'false'])
    const edge = (el: Element) => getComputedStyle(el).borderTopColor
    expect(edge(chosen)).toBe(colourOnPage(nativeLightTheme.accent.primary))
    expect(edge(other)).toBe(colourOnPage(nativeLightTheme.border.default))
  })

  it('changes nothing of a start that is on its way', () => {
    const busy = show({ busy: true, canStart: false })
    expect(getComputedStyle(screen.getByText('Add agent')).pointerEvents).toBe('none')
    fireEvent.click(goalNamed('Goal two'))
    expect(busy.choose).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Back' }))
    expect(busy.back).not.toHaveBeenCalled()
    expect(budget()).toHaveProperty('readOnly', true)
    cleanup()

    const calm = show()
    fireEvent.click(goalNamed('Goal two'))
    expect(calm.choose).toHaveBeenCalledWith('two')
    fireEvent.click(screen.getByRole('button', { name: 'Back' }))
    expect(calm.back).toHaveBeenCalledTimes(1)
    expect(budget()).toHaveProperty('readOnly', false)
  })
})
