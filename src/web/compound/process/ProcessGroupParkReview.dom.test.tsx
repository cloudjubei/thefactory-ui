import { cleanup } from '@testing-library/react'
import { afterEach, describe, vi } from 'vitest'

vi.mock('../files/ReferenceTextarea', () => import('../../../testing/plainReferenceField'))

import { groupStopPresses } from '../../../testing/groupStopPresses'
import ProcessGroupParkReview from './ProcessGroupParkReview'

afterEach(cleanup)

describe('ProcessGroupParkReview', () => {
  groupStopPresses(ProcessGroupParkReview)
})
