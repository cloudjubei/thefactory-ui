// @vitest-environment jsdom
import { cleanup } from '@testing-library/react'
import { afterEach, describe, vi } from 'vitest'

import ProcessGroupPipeline from '../../src/web/compound/process/ProcessGroupPipeline'
import { groupPipelinePresses } from '../testing/groupPipelinePresses'

vi.stubGlobal(
  'ResizeObserver',
  class {
    observe() {}
    disconnect() {}
    unobserve() {}
  },
)
afterEach(cleanup)

describe('a group run’s page, from the press to what is sent and shown', () => {
  groupPipelinePresses(ProcessGroupPipeline)
})
