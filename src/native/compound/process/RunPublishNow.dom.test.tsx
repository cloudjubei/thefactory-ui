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
vi.mock('react-native-gesture-handler', () => ({}))
vi.mock('react-native-markdown-display', () => ({ default: () => null }))
vi.mock('react-native-reanimated', () => ({ default: {} }))
vi.mock('react-native-webview', () => ({ WebView: () => null }))
vi.mock('../../../headless/api/processDeliveryApi', async (load) => ({
  ...(await load<object>()),
  publishProcessRunNow: vi.fn(),
}))

import { namedStopPresses } from '../../../testing/namedStopPresses'
import RunPublishNow from './RunPublishNow'
import RunSignoffBase from './RunSignoffBase'

afterEach(cleanup)

describe('RunPublishNow and RunSignoffBase', () => {
  namedStopPresses(RunPublishNow, RunSignoffBase)
})
