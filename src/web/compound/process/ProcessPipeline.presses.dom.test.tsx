import { cleanup } from '@testing-library/react'
import { afterEach, describe, vi } from 'vitest'

vi.mock('thefactory-tools/utils', async (actual) =>
  (await import('../../../testing/offeredChoices')).offeredChoices(
    await actual<typeof import('thefactory-tools/utils')>(),
  ),
)
vi.mock('../files/ReferenceTextarea', () => ({
  default: ({
    value,
    onChange,
    ariaLabel,
  }: {
    value: string
    onChange: (text: string) => void
    ariaLabel?: string
  }) => (
    <textarea aria-label={ariaLabel} value={value} onChange={(e) => onChange(e.target.value)} />
  ),
}))

import { parkCardPresses } from '../../../testing/parkCardPresses'
import { ParkBlock, WaitingCard } from './ProcessPipeline'

afterEach(cleanup)

describe('the stop cards, from the press to what is sent', () => {
  parkCardPresses({ ParkBlock, WaitingCard })
})
