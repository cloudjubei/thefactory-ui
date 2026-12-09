import {
  FILE_GREP_CUT_NOTICE,
  FILE_GREP_LIMIT_NOTICE,
  FILE_GREP_NOT_SHOWN_NOTICE,
  GREP_GROUP_SEPARATOR,
} from 'thefactory-tools/constants'

const LIMIT_PROBE = 1234567
const TOTAL_PROBE = 7654321
const SHOWN_PROBE = 2345678
const LAST_LINE_PROBE = 3456789
const CHARS_PROBE = 4567891
const PATH_PROBE = 'probe/path.ts'

const escaped = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const GREP_CUT_PROBE = {
  path: PATH_PROBE,
  limit: CHARS_PROBE,
  totalMatches: TOTAL_PROBE,
  shownMatches: SHOWN_PROBE,
  shownLastLine: LAST_LINE_PROBE,
}

function noticePattern(notice: string): RegExp {
  return new RegExp(
    `^${escaped(notice)
      .replace(escaped(PATH_PROBE), '.*')
      .replace(String(CHARS_PROBE), '\\d+')
      .replace(String(LAST_LINE_PROBE), '\\d+')
      .replace(String(LIMIT_PROBE), '(?<limit>\\d+)')
      .replace(String(SHOWN_PROBE), '(?<shown>\\d+)')
      .replace(String(TOTAL_PROBE), '(?<total>\\d+)')}$`,
  )
}

/** The notice that ends a `grepFiles` query cut at its limit, capturing the limit and all the matches. */
export const GREP_LIMIT_NOTICE_PATTERN = noticePattern(
  FILE_GREP_LIMIT_NOTICE(LIMIT_PROBE, TOTAL_PROBE),
)

/** The notice that ends a `grepFiles` query the call's room cut short, capturing the matches shown and all of them. */
export const GREP_CUT_NOTICE_PATTERN = noticePattern(FILE_GREP_CUT_NOTICE(GREP_CUT_PROBE))

/** The notice that stands for a `grepFiles` query the call had no room left for, capturing all its matches. */
export const GREP_NOT_SHOWN_NOTICE_PATTERN = noticePattern(
  FILE_GREP_NOT_SHOWN_NOTICE(GREP_CUT_PROBE),
)

/** The line between groups of matches when a search shows lines around them. */
export const GREP_GAP_LINE = GREP_GROUP_SEPARATOR

/** A matching line of one file's search: its number, then `:`. */
export const GREP_FILE_MATCH_LINE = /^\d+:/

/** A line of one file's search: its number, then `:` for a match or `-` for a line around one. */
export const GREP_FILE_LINE = /^\d+[:-]/

/** A matching line of a folder search: the file's path, its line number, then `:`. */
export const GREP_FOLDER_MATCH_LINE = /^(.+?):(\d+):/

/** A notice a search's answer carries in place of, or after, its lines. */
export const GREP_NOTICE_LINE = /^\[.*\]$/
