import { cleanup } from '@testing-library/react'
import { afterEach, beforeAll, describe, vi } from 'vitest'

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

beforeAll(() => {
  Element.prototype.scrollIntoView = () => {}
})
afterEach(cleanup)

describe('how the work comes in, as the person wrote it', () => {
  integrationChooserPresses(IntegrationChooser, UnsentStopWords)
})

describe('bringing the work in again', () => {
  integrationRetryPresses(IntegrationResult, UnsentStopWords)
})
