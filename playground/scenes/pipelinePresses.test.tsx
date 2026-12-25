// @vitest-environment jsdom
import { cleanup } from '@testing-library/react'
import { afterEach, describe, vi } from 'vitest'

import ProcessPipeline from '../../src/web/compound/process/ProcessPipeline'
import { pipelinePresses } from '../testing/pipelinePresses'

vi.stubGlobal(
  'ResizeObserver',
  class {
    observe() {}
    disconnect() {}
    unobserve() {}
  },
)
afterEach(cleanup)

describe('a run’s page, from the press to what is sent and shown', () => {
  pipelinePresses(ProcessPipeline)
})
