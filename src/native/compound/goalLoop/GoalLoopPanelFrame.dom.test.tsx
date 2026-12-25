import { act, cleanup, render, screen, fireEvent } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

const { back } = vi.hoisted(() => ({ back: { press: [] as (() => boolean)[] } }))

vi.mock('react-native', async () => {
  const web = await vi.importActual<Record<string, unknown>>('react-native-web')
  return {
    ...web,
    BackHandler: {
      addEventListener: (_event: string, press: () => boolean) => {
        back.press.push(press)
        return { remove: () => back.press.splice(back.press.indexOf(press), 1) }
      },
    },
  }
})
vi.mock('react-native-svg', async () => (await import('./goalLoopTestMocks')).svgMock)
vi.mock('nativewind', () => ({ useColorScheme: () => ({ colorScheme: 'light' }) }))

import { OverlayProvider } from '../../primitives/Overlay'
import GoalLoopPanelFrame from './GoalLoopPanelFrame'

afterEach(cleanup)

const frame = (onClose: () => void, contentKey = 15) => (
  <OverlayProvider>
    <GoalLoopPanelFrame title="Round 15" onClose={onClose} contentKey={contentKey}>
      what it tried
    </GoalLoopPanelFrame>
  </OverlayProvider>
)

describe('GoalLoopPanelFrame (native)', () => {
  it('closes on its button and beside it', () => {
    const onClose = vi.fn()
    render(frame(onClose))
    expect(screen.getByText('Round 15')).toBeTruthy()
    fireEvent.click(screen.getByLabelText('Close'))
    fireEvent.click(screen.getByLabelText('Dismiss sheet'))
    expect(onClose).toHaveBeenCalledTimes(2)
  })

  it('starts at the top again with other content, and stays where it was read with the same', () => {
    const scroller = () => screen.getByText('what it tried').parentElement!
    const { rerender } = render(frame(vi.fn()))
    const read = scroller()
    rerender(frame(vi.fn()))
    expect(scroller()).toBe(read)
    rerender(frame(vi.fn(), 14))
    expect(scroller()).not.toBe(read)
  })

  it('takes the system back while it is open, and only then', () => {
    const onClose = vi.fn()
    const { unmount } = render(frame(onClose))
    expect(back.press).toHaveLength(1)
    act(() => {
      expect(back.press[0]!()).toBe(true)
    })
    expect(onClose).toHaveBeenCalledTimes(1)
    unmount()
    expect(back.press).toHaveLength(0)
  })
})
