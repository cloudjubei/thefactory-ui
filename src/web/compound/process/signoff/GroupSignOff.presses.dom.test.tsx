import { cleanup } from '@testing-library/react'
import { afterEach, describe, vi } from 'vitest'

vi.mock('../../files/ReferenceTextarea', () => ({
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

import GroupSignOff from './GroupSignOff'
import { groupSignOffPresses } from '../../../../testing/groupSignOffPresses'

afterEach(cleanup)

describe('the group sign-off, from the press to what it shows', () => {
  groupSignOffPresses(GroupSignOff)
})
