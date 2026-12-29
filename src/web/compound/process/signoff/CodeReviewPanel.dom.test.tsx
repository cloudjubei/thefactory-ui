import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import type { CodeReviewRecordedVerdict, EvidenceTile } from '../../../../headless'
import CodeReviewPanel from './CodeReviewPanel'

const sections = {
  verdict: { headline: 'Exports keep their order.' },
  findings: [],
  criteria: [],
  evidence: { shows: 'Both exports.', unproven: 'None' },
}
const tile = (ref: object, text?: string) =>
  ({ caption: 'Code review', text, ref: { id: 'r', ...ref } }) as unknown as EvidenceTile

const left: CodeReviewRecordedVerdict = {
  verdict: 'approved',
  coverage: { opened: 11, inDiff: 2, unread: [{ path: 'src/export/csvWriter.ts' }] },
  testsUnexplained: ['`src/a.test.ts` skipped: “keeps the order”.'],
}

afterEach(cleanup)

describe('CodeReviewPanel, what the review left open', () => {
  it('names it before the findings, opened', () => {
    render(<CodeReviewPanel review={tile({ reviewSections: sections })} verdict={left} />)
    const file = screen.getByText('src/export/csvWriter.ts')
    expect(file.closest('details')?.open).toBe(true)
    expect(screen.getByText('src/a.test.ts')).toBeTruthy()
    expect(screen.getByText('1 of 14 changed files not read, 1 test not explained')).toBeTruthy()
    const after = file.compareDocumentPosition(screen.getByText('Findings'))
    expect(after & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('names it over a review shown as the markdown it is', () => {
    render(<CodeReviewPanel review={tile({}, 'All fine.')} verdict={left} />)
    expect(screen.getByText('src/export/csvWriter.ts')).toBeTruthy()
  })

  it('draws nothing when the review left nothing', () => {
    render(
      <CodeReviewPanel
        review={tile({ reviewSections: sections })}
        verdict={{ verdict: 'approved', coverage: { opened: 3, inDiff: 0, unread: [] } }}
      />,
    )
    expect(screen.queryByText('Left open')).toBeNull()
    expect(screen.getByText('Findings')).toBeTruthy()
  })
})
