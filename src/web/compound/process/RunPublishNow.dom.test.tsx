import { cleanup } from '@testing-library/react'
import { afterEach, describe, vi } from 'vitest'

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
