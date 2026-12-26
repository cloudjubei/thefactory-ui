import { cleanup } from '@testing-library/react'
import { afterEach, describe } from 'vitest'

import { runAnswersPresses } from '../../../testing/runAnswersPresses'
import RunDetails from './RunDetails'

afterEach(cleanup)

describe('RunDetails', () => {
  runAnswersPresses(RunDetails)
})
