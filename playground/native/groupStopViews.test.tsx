// @vitest-environment jsdom
import type { ReactNode } from 'react'
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('react-native', () => vi.importActual('react-native-web'))
vi.mock('nativewind', () => ({ useColorScheme: () => ({ colorScheme: 'light' }) }))
vi.mock('react-native-svg', () => ({
  default: 'svg',
  Circle: 'circle',
  Line: 'line',
  Path: 'path',
  Polygon: 'polygon',
  Polyline: 'polyline',
  Rect: 'rect',
}))
vi.mock('react-native-gesture-handler', () => ({
  Gesture: {},
  GestureDetector: ({ children }: { children: ReactNode }) => children,
  GestureHandlerRootView: ({ children }: { children: ReactNode }) => children,
}))
vi.mock('react-native-markdown-display', () => ({ default: () => null }))
vi.mock('react-native-reanimated', () => ({ default: {} }))
vi.mock('react-native-webview', () => ({ WebView: () => null }))

import { GROUP_STOP_HELD_VIEWS } from './groupStopHeldViews'
import { GROUP_STOP_NOTE_VIEWS } from './groupStopNoteViews'

afterEach(cleanup)

const show = (view: (typeof GROUP_STOP_HELD_VIEWS)[number] | undefined, state: string) =>
  render(<>{view?.render(new URLSearchParams({ state }))}</>)

describe('a group stop on a phone', () => {
  it('shows the stop while the manager holds it, and as the person’s once given back', () => {
    show(GROUP_STOP_HELD_VIEWS[0], 'held')
    expect(screen.getAllByText('Manager on it')).toHaveLength(1)
    cleanup()
    show(GROUP_STOP_HELD_VIEWS[0], 'gave-up')
    expect(screen.getAllByText('Needs you')).toHaveLength(1)
    expect(screen.queryByText(/Manager/)).toBeNull()
  })

  it('has Add a note beside each answer', () => {
    show(GROUP_STOP_NOTE_VIEWS[0], 'answers')
    expect(screen.getAllByText('Add a note')).toHaveLength(2)
  })
})
