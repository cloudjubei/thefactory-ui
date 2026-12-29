import { describe, expect, it } from 'vitest'

import { codeReviewLeftOpen } from './signoffCodeReviewLeftOpen'
import { ledgerCodeReview } from './storySignoff'

const approved = { verdict: 'approved' as const }
const unread = [
  { path: 'src/export/csvWriter.ts' },
  { path: 'src/views/saved.ts', why: '`saved.ts` only moved.' },
]

describe('codeReviewLeftOpen', () => {
  it('names each file never read, with what the review says of it', () => {
    expect(
      codeReviewLeftOpen({ ...approved, coverage: { opened: 10, inDiff: 2, unread } }),
    ).toEqual({
      summary: '2 of 14 changed files not read',
      groups: [
        {
          title: 'Files not read',
          rows: [
            {
              key: 'src/export/csvWriter.ts',
              file: 'src/export/csvWriter.ts',
              text: 'The review does not mention it',
            },
            {
              key: 'src/views/saved.ts',
              file: 'src/views/saved.ts',
              text: 'The review says: `saved.ts` only moved.',
            },
          ],
        },
      ],
    })
  })

  it('names each test left unexplained by its file, and says what is wrong with it', () => {
    const left = codeReviewLeftOpen({
      ...approved,
      coverage: { opened: 0, inDiff: 0, unread: [unread[0]!] },
      testsUnexplained: [
        'New test “keeps the order” in `src/a.test.ts` already passes on the code before the change.',
        '`src/b.test.ts` checks less: 1 fewer assertion.',
        'A line that names no file.',
      ],
    })
    expect(left?.summary).toBe('1 of 1 changed file not read, 3 tests not explained')
    expect(left?.groups[1]).toEqual({
      title: 'Tests not explained',
      rows: [
        {
          key: '0',
          file: 'src/a.test.ts',
          text: 'New test “keeps the order” already passes on the code before the change.',
        },
        { key: '1', file: 'src/b.test.ts', text: 'Checks less: 1 fewer assertion.' },
        { key: '2', file: undefined, text: 'A line that names no file.' },
      ],
    })
  })

  it('says one test by itself', () => {
    const left = codeReviewLeftOpen({
      ...approved,
      testsUnexplained: ['`a.test.ts` skipped: “x”.'],
    })
    expect(left).toMatchObject({ summary: '1 test not explained', groups: [{ rows: [{}] }] })
    expect(left?.groups).toHaveLength(1)
  })

  it('is nothing when all was read and explained, and for a review that kept no reading', () => {
    expect(codeReviewLeftOpen(undefined)).toBeUndefined()
    expect(codeReviewLeftOpen(approved)).toBeUndefined()
    expect(
      codeReviewLeftOpen({
        ...approved,
        coverage: { opened: 3, inDiff: 0, unread: [] },
        testsUnexplained: [],
      }),
    ).toBeUndefined()
  })

  it('reads what a run’s own record of the review kept', () => {
    const entry = {
      id: 'e',
      stepId: 'code-review',
      iteration: 1,
      status: 'done',
      startedAt: 1,
      review: { ...approved, coverage: { opened: 1, inDiff: 0, unread: [unread[0]!] } },
    } as unknown as Parameters<typeof ledgerCodeReview>[0]
    expect(codeReviewLeftOpen(ledgerCodeReview(entry))?.summary).toBe(
      '1 of 2 changed files not read',
    )
  })
})
