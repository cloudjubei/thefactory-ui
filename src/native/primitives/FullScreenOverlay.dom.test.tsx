import { cleanup, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('react-native', () => {
  type Viewed = {
    children?: ReactNode
    pointerEvents?: string
    accessibilityElementsHidden?: boolean
    importantForAccessibility?: string
  }
  const View = ({
    children,
    pointerEvents,
    accessibilityElementsHidden,
    importantForAccessibility,
  }: Viewed) => (
    <div
      data-testid={pointerEvents ? 'overlay' : undefined}
      data-pointer-events={pointerEvents}
      data-hidden-descendants={importantForAccessibility}
      aria-hidden={accessibilityElementsHidden}
    >
      {children}
    </div>
  )
  return {
    View,
    Text: ({ children }: { children?: ReactNode }) => <span>{children}</span>,
    Pressable: ({ children }: { children?: ReactNode }) => <button>{children}</button>,
    StyleSheet: { absoluteFill: {} },
    BackHandler: { addEventListener: () => ({ remove: () => undefined }) },
    Easing: { out: () => undefined, in: () => undefined, cubic: undefined },
    Animated: {
      View,
      Value: class {
        interpolate() {
          return 0
        }
      },
      timing: () => ({
        start: (done: (result: { finished: boolean }) => void) => done({ finished: true }),
      }),
    },
  }
})
vi.mock('../hooks/useNativeTheme', async () => {
  const tokens = await import('../../tokens/native')
  return { useNativeTheme: () => ({ theme: tokens.nativeLightTheme }) }
})
vi.mock('./Overlay', () => ({
  OverlayPortal: ({ children }: { children: ReactNode }) => <>{children}</>,
}))

import FullScreenOverlay from './FullScreenOverlay'

afterEach(cleanup)

describe('FullScreenOverlay', () => {
  it('drops its children once closed', () => {
    const view = render(
      <FullScreenOverlay isOpen onClose={vi.fn()} hideHeader>
        <span>the file</span>
      </FullScreenOverlay>,
    )
    view.rerender(
      <FullScreenOverlay isOpen={false} onClose={vi.fn()} hideHeader>
        <span>the file</span>
      </FullScreenOverlay>,
    )
    expect(screen.queryByText('the file')).toBeNull()
  })

  it('keeps its children mounted while closed, hidden and untouchable, when asked', () => {
    const view = render(
      <FullScreenOverlay isOpen onClose={vi.fn()} hideHeader keepMounted>
        <span>the file</span>
      </FullScreenOverlay>,
    )
    expect(screen.getByTestId('overlay').getAttribute('data-pointer-events')).toBe('auto')
    expect(screen.getByTestId('overlay').getAttribute('aria-hidden')).toBe('false')
    view.rerender(
      <FullScreenOverlay isOpen={false} onClose={vi.fn()} hideHeader keepMounted>
        <span>the file</span>
      </FullScreenOverlay>,
    )
    expect(screen.getByText('the file')).toBeTruthy()
    expect(screen.getByTestId('overlay').getAttribute('data-pointer-events')).toBe('none')
    expect(screen.getByTestId('overlay').getAttribute('aria-hidden')).toBe('true')
    expect(screen.getByTestId('overlay').getAttribute('data-hidden-descendants')).toBe(
      'no-hide-descendants',
    )
  })
})
