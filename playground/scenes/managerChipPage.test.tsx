// @vitest-environment jsdom
import { cleanup } from '@testing-library/react'
import { afterEach, describe, vi } from 'vitest'

import ProcessPipeline from '../../src/web/compound/process/ProcessPipeline'
import { managerChipPage } from '../testing/managerChipPage'

vi.stubGlobal(
  'ResizeObserver',
  class {
    observe() {}
    disconnect() {}
    unobserve() {}
  },
)
afterEach(cleanup)

describe('a run’s page: its Manager chip', () => {
  managerChipPage(ProcessPipeline)
})
