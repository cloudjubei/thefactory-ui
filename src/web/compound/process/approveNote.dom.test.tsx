import { cleanup } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, vi } from 'vitest'

vi.mock('../../../headless', async (actual) =>
  approveNoteReads(await actual<typeof import('../../../headless')>()),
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
vi.mock('../stories/DependencyBullet', () => ({ default: () => null }))
vi.mock('./IntegrationChooser', () => import('../../../testing/mergeChooser'))

import { approveNoteReads } from '../../../testing/approveNoteReads'
import { approveNotePresses } from '../../../testing/approveNotePresses'
import { RunReportDecision } from './RunReportReview'
import StorySignoffReview from './StorySignoffReview'
import UnsentStopWords from './UnsentStopWords'

afterEach(cleanup)

describe('the sign-offs, from an approval with words to what is sent', () => {
  approveNotePresses({
    RunReportDecision,
    UnsentStopWords,
    StorySignoffReview: (props) => (
      <MemoryRouter>
        <StorySignoffReview {...props} />
      </MemoryRouter>
    ),
  })
})
