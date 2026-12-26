import { cleanup } from '@testing-library/react'
import { afterEach, describe, vi } from 'vitest'

vi.mock('react-native', () => vi.importActual('react-native-web'))
vi.mock('nativewind', () => ({ useColorScheme: () => ({ colorScheme: 'light' }) }))
vi.mock('react-native-svg', () => ({ default: 'svg', Polyline: 'polyline' }))
vi.mock('../files/ReferenceTextarea', () => import('../../../testing/plainReferenceField'))

import { groupStopPresses } from '../../../testing/groupStopPresses'
import ProcessGroupParkReview from './ProcessGroupParkReview'

afterEach(cleanup)

describe('ProcessGroupParkReview', () => {
  groupStopPresses(ProcessGroupParkReview)
})
