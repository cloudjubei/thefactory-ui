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

vi.mock('thefactory-tools/utils', async (actual) =>
  (await import('../../src/testing/offeredChoices')).offeredChoices(
    await actual<typeof import('thefactory-tools/utils')>(),
  ),
)

import ColleagueReviewDecisionCard from '../../src/native/compound/chat/ColleagueReviewDecisionCard'
import GroupPlanActions from '../../src/native/compound/process/GroupPlanActions'
import GroupPlanGate from '../../src/native/compound/process/GroupPlanGate'
import GroupPlanGatePanel from '../../src/native/compound/process/GroupPlanGatePanel'
import PlanGateDecisions from '../../src/native/compound/process/PlanGateDecisions'
import { ParkBlock } from '../../src/native/compound/process/ProcessPipeline'
import { OverlayProvider } from '../../src/native/primitives/Overlay'
import UnsentStopWords from '../../src/native/compound/process/UnsentStopWords'
import { stopChangePresses } from '../testing/stopChangePresses'

afterEach(cleanup)

describe('a stop that changes under what is open on a phone', () => {
  stopChangePresses({
    ParkBlock: (props) => (
      <OverlayProvider>
        <ParkBlock {...props} />
      </OverlayProvider>
    ),
    UnsentStopWords,
    PlanGateDecisions,
    GroupPlanActions,
    GroupPlanGate,
    GroupPlanGatePanel,
    ColleagueReviewDecisionCard,
  })
})
