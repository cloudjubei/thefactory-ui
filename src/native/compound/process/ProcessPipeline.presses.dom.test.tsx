import type { ReactNode } from 'react'
import { cleanup } from '@testing-library/react'
import { afterEach, describe, vi } from 'vitest'

vi.mock('react-native', () => vi.importActual('react-native-web'))
vi.mock('nativewind', () => ({ useColorScheme: () => ({ colorScheme: 'light' }) }))
vi.mock('react-native-svg', () => ({
  default: 'svg',
  Circle: 'circle',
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
vi.mock('thefactory-tools/utils', async (actual) =>
  (await import('../../../testing/offeredChoices')).offeredChoices(
    await actual<typeof import('thefactory-tools/utils')>(),
  ),
)
vi.mock('../files/ReferenceTextarea', () => ({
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

import { parkCardPresses } from '../../../testing/parkCardPresses'
import { ParkBlock, WaitingCard } from './ProcessPipeline'

afterEach(cleanup)

describe('the native stop cards, from the press to what is sent', () => {
  parkCardPresses({ ParkBlock, WaitingCard })
})
