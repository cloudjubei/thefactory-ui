// @vitest-environment jsdom
import { cleanup } from '@testing-library/react'
import { afterEach, describe, vi } from 'vitest'

import ProcessPipeline from '../../src/web/compound/process/ProcessPipeline'
import { loopRoundPage } from '../testing/loopRoundPage'

vi.stubGlobal(
  'ResizeObserver',
  class {
    observe() {}
    disconnect() {}
    unobserve() {}
  },
)
afterEach(cleanup)

describe('the run’s page of a goal loop’s round', () => {
  loopRoundPage(ProcessPipeline)
})
