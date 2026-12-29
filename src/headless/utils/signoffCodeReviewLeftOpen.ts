import { CODE_REVIEW_LEFT_OPEN_TEXT } from './signoffCodeReviewConstants'
import type {
  CodeReviewLeftOpen,
  CodeReviewLeftOpenRow,
  CodeReviewRecordedVerdict,
} from './signoffCodeReviewTypes'

const FILE_IN_LINE = /(?:\s+in)?\s*`([^`]+)`\s*/

/** A test's line split for its row: the file it names, and the rest of what it says. */
function testRow(line: string, index: number): CodeReviewLeftOpenRow {
  const said = line.replace(FILE_IN_LINE, ' ').trim()
  return {
    key: String(index),
    file: FILE_IN_LINE.exec(line)?.[1],
    text: said.charAt(0).toUpperCase() + said.slice(1),
  }
}

/**
 * What a code review left open: the changed files its agent never read, and the
 * tests it says nothing about though the checks pointed them out. Both come
 * from the run's own record of the review. Absent when it left nothing.
 */
export function codeReviewLeftOpen(
  recorded: CodeReviewRecordedVerdict | undefined,
): CodeReviewLeftOpen | undefined {
  const { opened = 0, inDiff = 0, unread = [] } = recorded?.coverage ?? {}
  const tests = recorded?.testsUnexplained ?? []
  const groups = [
    {
      title: CODE_REVIEW_LEFT_OPEN_TEXT.files,
      rows: unread.map(({ path, why }) => ({
        key: path,
        file: path,
        text: why ? CODE_REVIEW_LEFT_OPEN_TEXT.said(why) : CODE_REVIEW_LEFT_OPEN_TEXT.notSaid,
      })),
    },
    { title: CODE_REVIEW_LEFT_OPEN_TEXT.tests, rows: tests.map(testRow) },
  ].filter(({ rows }) => rows.length > 0)
  if (groups.length === 0) return undefined
  const parts = [
    ...(unread.length > 0
      ? [CODE_REVIEW_LEFT_OPEN_TEXT.filesLeft(unread.length, opened + inDiff + unread.length)]
      : []),
    ...(tests.length > 0 ? [CODE_REVIEW_LEFT_OPEN_TEXT.testsLeft(tests.length)] : []),
  ]
  return { summary: parts.join(', '), groups }
}
