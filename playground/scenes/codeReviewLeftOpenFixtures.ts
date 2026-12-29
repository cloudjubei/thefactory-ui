import type { CodeReviewRecordedVerdict, EvidenceTile } from 'thefactory-ui/headless'

/** A review that approves the change, as its reviewer filed it. */
export const LEFT_OPEN_REVIEW = {
  caption: 'Code review of the whole story',
  text: undefined,
  ref: {
    id: 'left-open-review',
    kind: 'report',
    approach: 'code-review',
    verdict: 'approved',
    reviewSections: {
      verdict: {
        headline: 'Exports keep their column order, with one small fix to follow',
        detail:
          'The order is saved with the view and read back by both exports. One label is not translated.',
        worthALook: 'the export of a view saved before this change',
      },
      findings: [
        {
          severity: 'minor',
          where: 'ExportMenu.tsx:42',
          title: 'The new label is English only',
          text: 'The other entries of the menu come from the translations.',
        },
      ],
      criteria: [
        { text: 'A CSV export keeps the order', status: 'met' },
        { text: 'An Excel export keeps the order', status: 'met' },
      ],
      evidence: { shows: 'Both exports in the saved order.', unproven: 'None' },
    },
  },
} as unknown as EvidenceTile

const GENERATED = {
  path: 'src/views/savedView.generated.ts',
  why: '`savedView.generated.ts` is written by the build.',
}

const FILES: CodeReviewRecordedVerdict = {
  verdict: 'approved',
  coverage: {
    opened: 9,
    inDiff: 2,
    unread: [{ path: 'src/export/csvWriter.ts' }, { path: 'src/export/xlsxWriter.ts' }, GENERATED],
  },
}

/** What the review left, by the state that shows it. */
export const LEFT_OPEN_VERDICTS = {
  files: FILES,
  one: { verdict: 'approved', coverage: { opened: 11, inDiff: 2, unread: [GENERATED] } },
  tests: {
    ...FILES,
    testsUnexplained: [
      'New test “keeps the order after a reload” in `src/views/savedView.test.ts` already passes on the code before the change.',
    ],
  },
  nothing: { verdict: 'approved', coverage: { opened: 12, inDiff: 2, unread: [] } },
} satisfies Record<string, CodeReviewRecordedVerdict>

export type LeftOpenCase = keyof typeof LEFT_OPEN_VERDICTS
