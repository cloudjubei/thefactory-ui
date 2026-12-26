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

import ProcessPipeline from '../../src/native/compound/process/ProcessPipeline'
import { OverlayProvider } from '../../src/native/primitives/Overlay'
import { managerChipPage } from '../testing/managerChipPage'

afterEach(cleanup)

describe('a phone run’s page: its Manager chip', () => {
  managerChipPage(({ runId }) => (
    <OverlayProvider>
      <ProcessPipeline runId={runId} />
    </OverlayProvider>
  ))
})
