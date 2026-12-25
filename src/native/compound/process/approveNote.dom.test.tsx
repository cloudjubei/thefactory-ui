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
vi.mock('../../../headless', async (actual) =>
  approveNoteReads(await actual<typeof import('../../../headless')>()),
)
vi.mock('../stories/DependencyRef', () => ({ default: () => null }))
vi.mock('./IntegrationChooser', () => import('../../../testing/mergeChooser'))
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

import { approveNoteReads } from '../../../testing/approveNoteReads'
import { approveNotePresses } from '../../../testing/approveNotePresses'
import { RunReportDecision } from './RunReportReview'
import StorySignoffReview from './StorySignoffReview'
import UnsentStopWords from './UnsentStopWords'

afterEach(cleanup)

describe('the native sign-offs, from an approval with words to what is sent', () => {
  approveNotePresses({ RunReportDecision, StorySignoffReview, UnsentStopWords })
})
