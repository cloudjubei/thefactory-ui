// @vitest-environment jsdom
import type { ReactNode } from 'react'
import { cleanup } from '@testing-library/react'
import { afterEach, describe, vi } from 'vitest'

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
vi.mock('react-native-markdown-display', () => ({
  default: ({ children }: { children: ReactNode }) => children,
}))
vi.mock('react-native-reanimated', () => ({ default: {} }))
vi.mock('react-native-webview', () => ({ WebView: () => null }))
vi.mock('../../src/native/compound/files/ReferenceTextarea', () => ({
  default: ({
    value,
    onChangeText,
    placeholder,
  }: {
    value: string
    onChangeText: (text: string) => void
    placeholder?: string
  }) => (
    <textarea
      aria-label={placeholder}
      value={value}
      onChange={(e) => onChangeText(e.target.value)}
    />
  ),
}))

import { OverlayProvider } from '../../src/native/primitives/Overlay'
import { managerChipStates } from '../testing/managerChipStates'
import { MANAGER_CHIP_VIEWS } from './managerChipViews'

afterEach(cleanup)

describe('the Manager chip’s states on a phone', () => {
  managerChipStates((which) => (
    <OverlayProvider>
      {MANAGER_CHIP_VIEWS[0]!.render(new URLSearchParams({ chip: which }))}
    </OverlayProvider>
  ))
})
