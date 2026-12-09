import {
  FILE_GREP_CUT_NOTICE,
  FILE_GREP_DEFAULT_PATH,
  FILE_GREP_LIMIT_NOTICE,
  FILE_GREP_NOT_SHOWN_NOTICE,
} from 'thefactory-tools/constants'
import { grepTextLines, joinGrepGroups, limitGrepLines } from 'thefactory-tools/utils'
import type { GrepFilesQuery, GrepFilesResult, GrepLine } from 'thefactory-tools/types'

/** Made-up project files the grepFiles calls below search, keyed by project path. */
const FAKE_FILES: Record<string, string> = {
  'src/auth/passkey.ts': [
    "import { startRegistration } from './webauthn'",
    '',
    'export async function registerPasskey(userId: string) {',
    '  const options = await passkeyOptions(userId)',
    '  return startRegistration(options)',
    '}',
    '',
    'export async function passkeyOptions(userId: string) {',
    '  return { userId, timeout: 60000 }',
    '}',
  ].join('\n'),
  'src/auth/session.ts': [
    "import { passkeyOptions } from './passkey'",
    '',
    'export function signIn() {',
    '  return passkeyOptions(currentUser())',
    '}',
  ].join('\n'),
  'src/settings/AddPasskey.tsx': [
    "import { registerPasskey } from '../auth/passkey'",
    '',
    'export function AddPasskey() {',
    '  return <button onClick={() => registerPasskey(me)}>Add a passkey</button>',
    '}',
  ].join('\n'),
  'README.md': [
    '# Sign in',
    '',
    'TODO: passkeys on Android',
    'People sign in with a passkey.',
    'TODO: recovery codes',
  ].join('\n'),
  'src/auth/log.ts': Array.from(
    { length: 12 },
    (_, i) => `log.debug('passkey step ${i + 1}')`,
  ).join('\n'),
}

/** The lines grepFiles finds for one query over the made-up files, before any limit, or its error. */
function searched(
  query: GrepFilesQuery,
): { path: string; context: number; lines: GrepLine[] } | { path: string; error: string } {
  const path = query.path ?? FILE_GREP_DEFAULT_PATH
  let re: RegExp
  try {
    re = new RegExp(query.pattern)
  } catch (error) {
    return { path, error: (error as Error).message }
  }
  const context = query.context ?? 0
  const inFolder = !(path in FAKE_FILES)
  const files = Object.keys(FAKE_FILES).filter(
    (file) => path === FILE_GREP_DEFAULT_PATH || file === path || file.startsWith(`${path}/`),
  )
  const groups = files.map(
    (file) => grepTextLines(FAKE_FILES[file]!, re, { context }, inFolder ? file : undefined).lines,
  )
  return { path, context, lines: joinGrepGroups(groups, context) }
}

/** What grepFiles answers for one query over the made-up files, built the way the tool builds it. */
function answer(query: GrepFilesQuery): GrepFilesResult {
  const found = searched(query)
  if ('error' in found) return { path: found.path, pattern: query.pattern, error: found.error }
  const { path, context, lines } = found
  const total = lines.filter((line) => line.match).length
  const shown = limitGrepLines(lines, query.limit, context)
  const text = shown.map((line) => line.text).join('\n')
  const limited = query.limit !== undefined && total > query.limit
  return {
    path,
    pattern: query.pattern,
    matches: limited ? `${text}\n${FILE_GREP_LIMIT_NOTICE(query.limit!, total)}` : text,
  }
}

const CALL_ROOM = 20000

type RoomCut = 'until-last-match' | 'none'

/**
 * What grepFiles answers for one query when the call runs out of room: cut just before its last
 * match, or not shown at all, with the notices the tool writes.
 */
function roomCutAnswer(query: GrepFilesQuery, shown: RoomCut): GrepFilesResult {
  const found = searched(query)
  if ('error' in found) return { path: found.path, pattern: query.pattern, error: found.error }
  const { path, lines } = found
  const matches = lines.filter((line) => line.match)
  const whole = {
    path,
    limit: CALL_ROOM,
    totalMatches: matches.length,
    shownMatches: matches.length,
    shownLastLine: matches.at(-1)?.line ?? 0,
  }
  if (shown === 'none')
    return { path, pattern: query.pattern, matches: FILE_GREP_NOT_SHOWN_NOTICE(whole) }
  const kept = lines.slice(0, lines.lastIndexOf(matches.at(-1)!))
  const keptMatches = kept.filter((line) => line.match)
  const notice = FILE_GREP_CUT_NOTICE({
    ...whole,
    shownMatches: keptMatches.length,
    shownLastLine: keptMatches.at(-1)?.line ?? 0,
  })
  return {
    path,
    pattern: query.pattern,
    matches: `${kept.map((line) => line.text).join('\n')}\n\n${notice}`,
  }
}

export type GrepFilesCall = {
  id: string
  title: string
  description: string
  args: { queries: GrepFilesQuery[] }
  result: GrepFilesResult[]
}

function call(
  id: string,
  title: string,
  description: string,
  queries: GrepFilesQuery[],
): GrepFilesCall {
  return { id, title, description, args: { queries }, result: queries.map(answer) }
}

function roomCutCall(
  id: string,
  title: string,
  description: string,
  cuts: [GrepFilesQuery, RoomCut][],
): GrepFilesCall {
  return {
    id,
    title,
    description,
    args: { queries: cuts.map(([query]) => query) },
    result: cuts.map(([query, shown]) => roomCutAnswer(query, shown)),
  }
}

/** Each grepFiles card state: matches across several files, lines around them, a limit, the call's room, and nothing found. */
export const GREP_FILES_CALLS: GrepFilesCall[] = [
  call(
    'several-files',
    'Several files',
    'A folder search lists each file with its matching lines; a one-file search shows its lines alone.',
    [
      { path: 'src', pattern: 'passkeyOptions|registerPasskey' },
      { path: 'README.md', pattern: 'TODO' },
    ],
  ),
  call(
    'context-lines',
    'Lines around each match',
    'Lines around a match come with it; -- parts the groups of one file.',
    [{ path: 'src/auth', pattern: 'passkeyOptions\\(', context: 1 }],
  ),
  call(
    'limited',
    'Limited',
    'A query cut at its limit says how many of all its matches it shows.',
    [{ path: 'src/auth/log.ts', pattern: 'passkey step', limit: 3 }],
  ),
  roomCutCall(
    'room-cut',
    "Out of the call's room",
    "A query the call's room cut short says how many of all its matches it shows; one it had no room for says none were shown.",
    [
      [{ path: 'src/auth', pattern: 'passkeyOptions\\(', context: 1 }, 'until-last-match'],
      [{ path: 'src', pattern: 'registerPasskey' }, 'none'],
    ],
  ),
  call(
    'no-matches',
    'No matches',
    'A query that finds nothing says so; a bad pattern shows its error.',
    [
      { path: 'src', pattern: 'faceId' },
      { path: 'src', pattern: '(passkey' },
    ],
  ),
]
