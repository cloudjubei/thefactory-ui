import { cleanup } from '@testing-library/react'
import { afterEach, describe, vi } from 'vitest'

vi.mock('react-native', async () => {
  const web = await vi.importActual<object>('react-native-web')
  return {
    ...web,
    findNodeHandle: () => null,
  }
})
vi.mock('nativewind', () => ({ useColorScheme: () => ({ colorScheme: 'light' }) }))
vi.mock('react-native-svg', () => ({
  default: 'svg',
  Line: 'line',
  Path: 'path',
  Polyline: 'polyline',
}))
vi.mock('../chips/CommitChip', () => ({ default: () => null }))
vi.mock('../git/MergeChecksResult', () => ({ default: () => null }))
vi.mock('./AlreadyMergedOffer', () => ({ default: () => null }))
vi.mock('../../../headless', async (actual) => ({
  ...(await actual<typeof import('../../../headless')>()),
  useProcessRunAlreadyLanded: () => ({}),
  useProcessRunBringInPushed: () => ({}),
  useProcessIntegrationOptions: () => ({ options: CHOOSER_OPTIONS, error: null }),
}))

import {
  CHOOSER_OPTIONS,
  integrationChooserPresses,
  integrationRetryPresses,
} from '../../../testing/integrationChooserPresses'
import IntegrationChooser from './IntegrationChooser'
import IntegrationResult from './IntegrationResult'
import UnsentStopWords from './UnsentStopWords'

afterEach(cleanup)

describe('how the work comes in, as the person wrote it', () => {
  integrationChooserPresses(IntegrationChooser, UnsentStopWords)
})

describe('bringing the work in again', () => {
  integrationRetryPresses(IntegrationResult, UnsentStopWords)
})
