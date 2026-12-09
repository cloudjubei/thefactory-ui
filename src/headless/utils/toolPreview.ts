import { FILE_GREP_DEFAULT_PATH } from 'thefactory-tools/constants'
import type { StoryWriteItem, StoryWriteResult } from 'thefactory-tools/types'
import type { ToolPreviewResult } from '../api/sdkTypes'
import { isStoryStatus } from './status'
import { PROJECT_SCRIPT_TOOL } from './toolAskCardConstants'
import {
  GREP_FILE_LINE,
  GREP_FILE_MATCH_LINE,
  GREP_FOLDER_MATCH_LINE,
  GREP_GAP_LINE,
  GREP_CUT_NOTICE_PATTERN,
  GREP_LIMIT_NOTICE_PATTERN,
  GREP_NOT_SHOWN_NOTICE_PATTERN,
  GREP_NOTICE_LINE,
} from './toolPreviewConstants'
import type {
  GrepFileMatches,
  GrepLineAt,
  GrepQueryView,
  PlainFeatureCardData,
} from './toolPreviewTypes'
import { CHAT_MADE_TEXT } from './chatMadeLinksConstants'
import { cleanCliToolName } from './cliRunner'

/**
 * Defensive accessors used by the tool-call preview registry on both web
 * and native. Tool payloads are loosely-typed — these helpers extract
 * fields the SDK doesn't promise (`result.diff.patch`, etc.) without
 * throwing. Shared between the web and native renderers so a single source
 * of truth governs extraction behaviour across platforms.
 */

export function tryString(v: unknown): string | undefined {
  if (v == null) return undefined
  try {
    if (typeof v === 'string') return v
    return JSON.stringify(v)
  } catch {
    return String(v)
  }
}

/** Default character cap for a rendered tool preview — big enough to be useful, small enough that
 *  serialising + syntax-highlighting it can never block the UI thread. */
export const MAX_TOOL_PREVIEW_CHARS = 20000

/**
 * Serialise a tool value to a display string and CAP it, so a multi-MB result can never freeze the chat UI
 * (a giant DOM node or a synchronous syntax-highlight pass). Strings pass through; everything else becomes
 * pretty JSON. When capped, a truncation marker is appended and `truncated` is set so callers can surface it.
 */
export function safePreviewString(
  v: unknown,
  maxChars: number = MAX_TOOL_PREVIEW_CHARS,
): { text: string; truncated: boolean; omittedChars: number } {
  let full: string
  if (typeof v === 'string') full = v
  else if (v == null) full = ''
  else {
    try {
      full = JSON.stringify(v, null, 2)
    } catch {
      full = String(v)
    }
  }
  if (full.length <= maxChars) return { text: full, truncated: false, omittedChars: 0 }
  const omittedChars = full.length - maxChars
  return {
    text: `${full.slice(0, maxChars)}\n… [${omittedChars.toLocaleString()} more characters truncated]`,
    truncated: true,
    omittedChars,
  }
}

export function extract(obj: unknown, keys: string[]): unknown {
  if (!obj || typeof obj !== 'object') return undefined
  for (const k of keys) {
    const parts = k.split('.')
    let cur: unknown = obj
    let ok = true
    for (const p of parts) {
      if (cur && typeof cur === 'object' && Object.prototype.hasOwnProperty.call(cur, p)) {
        cur = (cur as Record<string, unknown>)[p]
      } else {
        ok = false
        break
      }
    }
    if (ok) return cur
  }
  return undefined
}

export function asArray<T = unknown>(v: unknown): T[] {
  return Array.isArray(v) ? (v as T[]) : []
}

export function asRecord(v: unknown): Record<string, unknown> {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {}
}

export function toLines(value: unknown): string[] {
  if (value == null) return []
  let str: string
  if (typeof value === 'string') str = value
  else {
    try {
      str = JSON.stringify(value, null, 2)
    } catch {
      str = String(value)
    }
  }
  return str.split(/\r?\n/)
}

export function looksLikeDiffPatchText(text: string): boolean {
  const s = (text || '').trim()
  if (!s) return false
  if (s.includes('@@')) return true
  if (/^Index:\s+/m.test(s)) return true
  if (/^---\s+/m.test(s) && /^\+\+\+\s+/m.test(s)) return true
  return false
}

export function buildUnifiedDiffIfPresent(result: unknown): string | undefined {
  if (!result) return undefined
  const raw =
    (extract(result, ['diff']) as string | undefined) ||
    (extract(result, ['patch']) as string | undefined) ||
    (extract(result, ['unifiedDiff']) as string | undefined) ||
    (extract(result, ['result.patch']) as string | undefined) ||
    (extract(result, ['result.diff']) as string | undefined)
  if (typeof raw === 'string' && raw.trim()) return raw
  const nestedPatch = extract(result, ['diff.patch']) as string | undefined
  if (typeof nestedPatch === 'string' && nestedPatch.trim()) return nestedPatch
  if (typeof result === 'string' && result.includes('@@')) return result
  return undefined
}

/** Tools whose `getToolHeaderPath` value is a single file path string.
 *  Used by native renderers to pick the dir-truncated `PathDisplay` chrome
 *  instead of plain monospace text. `renamePaths` is intentionally absent:
 *  its header is a `src → dst` string, not a single path — and so is
 *  `deletePaths`, which takes a list. Story / feature refs fall through to
 *  text. Every name here is a `*Tools` interface method name as the agent
 *  calls it; `toolPreview.test.ts` pins them against the generated registry,
 *  because a name that has drifted renders no header at all rather than
 *  failing. */
const FILE_PATH_TOOL_NAMES: ReadonlySet<string> = new Set([
  'writeFile',
  'readFile',
  'listContents',
  'astGetOutline',
])

export function isFilePathTool(name?: string): boolean {
  return !!name && FILE_PATH_TOOL_NAMES.has(name)
}

/**
 * Optional "what does this tool operate on" line shown under the tool
 * title (web + mobile) and inside the preview header. For file tools we
 * surface the file path; for story/feature ops we surface the
 * `story <id> / feature <id>` reference. Single source of truth for both
 * platforms — keep in sync with what each client renders.
 */
export function getToolHeaderPath(toolCall: {
  name?: string
  arguments?: unknown
}): string | undefined {
  const args = asRecord(toolCall.arguments)
  switch (toolCall.name) {
    case 'writeFile':
    case 'readFile':
    case 'listContents':
    case 'astGetOutline':
      return tryString(args.path)
    case 'deletePaths': {
      const paths = Array.isArray(args.paths) ? args.paths.map(tryString).filter(Boolean) : []
      return paths.length > 0 ? paths.join(', ') : undefined
    }
    case 'renamePaths': {
      const moves = Array.isArray(args.moves) ? args.moves : []
      const rendered = moves
        .map((move) => {
          const record = asRecord(move)
          const src = tryString(record.src)
          const dst = tryString(record.dst)
          if (src && dst) return `${src} → ${dst}`
          return src ?? dst
        })
        .filter(Boolean)
      return rendered.length > 0 ? rendered.join(', ') : undefined
    }
    case 'addFeature':
    case 'updateStory':
    case 'deleteStory':
    case 'updateFeature':
    case 'deleteFeature':
    case 'reorderFeature':
    case 'completeAssignment':
    case 'blockFeature': {
      const storyId = tryString(args.storyId)
      const featureId = tryString(args.featureId)
      if (storyId && featureId) return `story ${storyId} / feature ${featureId}`
      if (storyId) return `story ${storyId}`
      return undefined
    }
    default:
      return undefined
  }
}

export function isCompletelyNewFile(result: unknown, diff?: string): boolean {
  const before = extract(result, ['before', 'old', 'previous'])
  const after = extract(result, ['after', 'new'])
  if (!before && after) return true
  const isNewFlag = !!(extract(result, ['isNew']) || extract(result, ['newFile']))
  if (isNewFlag) return true
  if (typeof diff === 'string') {
    const lower = diff.toLowerCase()
    if (lower.includes('new file mode') || lower.includes('--- /dev/null')) return true
  }
  return false
}

/**
 * The salient input for a tool call's collapsed one-line preview, so the card
 * shows the meaningful argument instead of a `{…}` JSON wrapper:
 * - `command` — a shell command/script (rendered as a code snippet),
 * - `path` — a single file path (rendered with the nice dir+filename display),
 * - `paths` — several file paths (rendered one after another),
 * - `text` — a single salient string (search pattern / query / prompt).
 * Returns `null` when no single field stands in for the call (JSON fallback).
 */
export type ToolArgDisplay =
  | { kind: 'command'; text: string }
  | { kind: 'text'; text: string }
  | { kind: 'path'; path: string }
  | { kind: 'paths'; paths: string[] }

const COMMAND_ARG_FIELDS = ['command', 'cmd', 'script']
const PATH_ARG_FIELDS = ['path', 'file_path', 'filePath', 'filename', 'file']
const PATTERN_ARG_FIELDS = ['globPattern', 'pattern', 'glob']
const TEXT_ARG_FIELDS = ['query', 'search', 'q', 'prompt', ...PATTERN_ARG_FIELDS, 'answer']
// Native search tools whose headline is the pattern, not a path (our `grepFile`,
// which also carries a `path`, is intentionally NOT here — it shows its path).
const PATTERN_FIRST_TOOLS = new Set(['glob', 'grep', 'ripgrep', 'search'])
const DESIGN_PROPOSE_TOOLS = ['proposeDesign', 'proposeDesignDraft']
const DESIGN_PROPOSE_NAME_FIELDS = ['title', 'screenName']

function firstStringField(record: Record<string, unknown>, fields: string[]): string | undefined {
  for (const field of fields) {
    const v = record[field]
    if (typeof v === 'string' && v.trim()) return v
  }
  return undefined
}

function nonEmptyStringArray(v: unknown): string[] | null {
  if (!Array.isArray(v)) return null
  const out = v.filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
  return out.length > 0 ? out : null
}

/** Where a `files: [{ from, to }]` batch puts each file (saveFilesToProject). */
function destinationsFromCopies(v: unknown): string[] | null {
  if (!Array.isArray(v)) return null
  const out: string[] = []
  for (const copy of v) {
    const to = copy && typeof copy === 'object' ? (copy as { to?: unknown }).to : undefined
    if (typeof to === 'string' && to.trim()) out.push(to)
  }
  return out.length > 0 ? out : null
}

/** Paths pulled from a `queries: [{ path, … }]` batch (grepFiles, readFileRanges). */
function pathsFromQueries(v: unknown): string[] | null {
  if (!Array.isArray(v)) return null
  const out: string[] = []
  for (const q of v) {
    const p = q && typeof q === 'object' ? (q as { path?: unknown }).path : undefined
    if (typeof p === 'string' && p.trim()) out.push(p)
  }
  return out.length > 0 ? out : null
}

export function toolArgDisplay(toolCall: {
  name?: string
  arguments?: unknown
}): ToolArgDisplay | null {
  const args = toolCall.arguments
  if (typeof args === 'string') return args.trim() ? { kind: 'text', text: args } : null
  if (!args || typeof args !== 'object') return null
  const record = args as Record<string, unknown>

  if (DESIGN_PROPOSE_TOOLS.includes(cleanCliToolName(toolCall.name ?? ''))) {
    const named = firstStringField(record, DESIGN_PROPOSE_NAME_FIELDS)
    if (named) return { kind: 'text', text: named }
    const file = firstStringField(record, PATH_ARG_FIELDS)
    return file ? { kind: 'path', path: file } : { kind: 'text', text: CHAT_MADE_TEXT.draftFile }
  }

  const command = firstStringField(record, COMMAND_ARG_FIELDS)
  if (command) {
    const passed = record.script === command ? nonEmptyStringArray(record.args) : null
    return { kind: 'command', text: passed ? [command, ...passed].join(' ') : command }
  }

  const paths =
    nonEmptyStringArray(record.paths) ??
    pathsFromQueries(record.queries) ??
    destinationsFromCopies(record.files)
  if (paths) return { kind: 'paths', paths }

  if (PATTERN_FIRST_TOOLS.has((toolCall.name ?? '').toLowerCase())) {
    const pattern = firstStringField(record, PATTERN_ARG_FIELDS)
    if (pattern) return { kind: 'text', text: pattern }
  }

  const path = firstStringField(record, PATH_ARG_FIELDS)
  if (path) return { kind: 'path', path }

  const text = firstStringField(record, TEXT_ARG_FIELDS)
  if (text) return { kind: 'text', text }

  return null
}

const SHELL_TOOL_NAMES: ReadonlySet<string> = new Set(['bash', 'runShellCommand', 'shell'])

/** What a shell-like call's expanded row shows. */
export interface ShellToolPreview {
  command: string
  stdout: string
  stderr: string
}

/**
 * A shell-like call as its expanded row shows it — the command line and what
 * it printed: a CLI agent's own shell, or a project script any agent ran on
 * the host, which reads the same whichever agent ran it. A script not run yet
 * is named by its name and arguments. `undefined` for any other tool. Pure.
 */
export function shellToolPreview(
  name: string,
  args: unknown,
  result: unknown,
): ShellToolPreview | undefined {
  const output = {
    stdout: tryString(extract(result, ['stdout'])) || '',
    stderr: tryString(extract(result, ['stderr'])) || '',
  }
  if (SHELL_TOOL_NAMES.has(name)) {
    return { command: tryString(extract(args, ['command'])) || '', ...output }
  }
  if (name !== PROJECT_SCRIPT_TOOL) return undefined
  const ran = extract(result, ['command'])
  if (typeof ran === 'string' && ran) return { command: ran, ...output }
  const record = asRecord(args)
  const script = typeof record.script === 'string' ? [record.script] : []
  return { command: [...script, ...(nonEmptyStringArray(record.args) ?? [])].join(' '), ...output }
}

/**
 * Aliases from a CLI agent's built-in tool names to our registry's canonical
 * preview keys. Lower-cased on both sides so casing alone never loses a match.
 */
const TOOL_PREVIEW_ALIASES: Readonly<Record<string, string>> = {
  bash: 'bash',
  shell: 'bash',
  runshellcommand: 'bash',
}

/**
 * The canonical preview key for a tool name.
 *
 * A CLI agent names its built-ins differently from our registry — claude-code
 * emits `Bash`, ours is `bash` — and the registry lookup is an exact-match Set.
 * So the custom shell preview was silently lost and a 250-character command fell
 * through to the raw-JSON dump, which is what breaks the row's layout. Anything
 * without an alias passes through untouched.
 */
export function canonicalToolPreviewName(name: string | undefined): string {
  if (!name) return 'tool'
  return TOOL_PREVIEW_ALIASES[name.toLowerCase()] ?? name
}

/**
 * Why a call did not run, for its row: the reason a decided ask records (you
 * declined it, it expired), else what the host told the agent (a call left
 * waiting for approval, stopped), else the raw result.
 */
export function toolNotRunReason(result: unknown): string {
  const body =
    typeof result === 'object' && result !== null
      ? (result as { reason?: unknown; agentInstruction?: unknown })
      : undefined
  if (typeof body?.reason === 'string') return body.reason
  if (typeof body?.agentInstruction === 'string') return body.agentInstruction
  return safePreviewString(result).text
}

function failureWords(result: unknown): string | undefined {
  if (typeof result === 'string') return result
  const body = asRecord(result)
  const error = body.error
  if (typeof error === 'string') return error
  const nested = asRecord(error).message
  if (typeof nested === 'string') return nested
  for (const key of ['message', 'reason', 'agentInstruction'] as const) {
    const value = body[key]
    if (typeof value === 'string') return value
  }
  return undefined
}

/**
 * Why a failed or refused call ended as it did, as one line its row shows in
 * place — the failure's own words, whitespace folded. Undefined for any other
 * call, or a failure with no words to read. Pure.
 */
export function toolRowReason(resultType: string | undefined, result: unknown): string | undefined {
  if (resultType !== 'errored' && resultType !== 'not_allowed') return undefined
  const words = failureWords(result)?.replace(/\s+/g, ' ').trim()
  return words ? words : undefined
}

function searchHitLine(hit: unknown): string | undefined {
  if (typeof hit === 'string') return hit
  const h = asRecord(hit)
  if (typeof h.path === 'string') {
    return typeof h.startLine === 'number' && typeof h.endLine === 'number'
      ? `${h.path}:${h.startLine}-${h.endLine}`
      : h.path
  }
  const record = asRecord(h.record)
  if (typeof record.kind !== 'string' || typeof h.reference !== 'string') return undefined
  return typeof record.title === 'string'
    ? `${record.kind} ${h.reference} — ${record.title}`
    : `${record.kind} ${h.reference}`
}

/**
 * One line per hit of a file search: a path (with the lines a passage matched), a note, story or
 * feature by its reference and title, or — for a search-and-read's content map — its keys.
 */
export function searchResultLines(result: unknown): string[] {
  const hits = Array.isArray(result) ? result : Object.keys(asRecord(result))
  return hits.flatMap((hit) => {
    const line = searchHitLine(hit)
    return line === undefined ? [] : [line]
  })
}

/**
 * A story write's short answer — what went through, the story and the feature it changed —
 * or undefined for anything else, such as the whole story older calls answered with. Pure.
 */
export function storyWriteAnswer(result: unknown): StoryWriteResult | undefined {
  const answer = asRecord(result)
  const answered =
    typeof answer.done === 'string' &&
    typeof answer.storyId === 'string' &&
    typeof asRecord(answer.story).id === 'string'
  return answered ? (result as StoryWriteResult) : undefined
}

function isWholeStory(result: unknown): boolean {
  return typeof asRecord(result).id === 'string'
}

/**
 * The story an `updateStory` call leaves behind: the one the call returned or
 * proposed, or — before one comes back, or when something else did — the
 * current story with the patch applied; with neither, the story a write's
 * short answer names. Pure.
 */
export function storyAfterPatch<T extends object>(
  story: T | undefined,
  patch: Record<string, unknown>,
  result: unknown,
): T | StoryWriteItem | undefined {
  if (isWholeStory(result)) return result as T
  if (story) return { ...story, ...patch } as T
  return storyWriteAnswer(result)?.story
}

/**
 * The story a story write leaves behind: the whole story an older call
 * answered with, else the one its short answer names as `storyOf` knows it —
 * kept current by story events — else the answer's own id, title and status.
 * Pure.
 */
export function writtenStory<T extends object>(
  result: unknown,
  storyOf: (storyId: string) => T | undefined,
): T | StoryWriteItem | undefined {
  if (isWholeStory(result)) return result as T
  const answer = storyWriteAnswer(result)
  return answer && (storyOf(answer.storyId) ?? answer.story)
}

/**
 * The feature a story write changed: the one the answer names, else
 * `featureId`, found in the story the write left behind — with no id at all,
 * the last one an older call's whole story holds — else the answer's own id,
 * title and status. Pure.
 */
export function writtenFeature<F extends { id: string }>(
  result: unknown,
  featureId: string | undefined,
  storyOf: (storyId: string) => { features?: F[] } | undefined,
): F | StoryWriteItem | undefined {
  const answered = storyWriteAnswer(result)?.feature
  const id = answered?.id ?? featureId
  const features = asRecord(writtenStory(result, storyOf)).features
  const held = Array.isArray(features) ? (features as F[]) : []
  const found = id
    ? held.find((feature) => feature.id === id)
    : isWholeStory(result)
      ? held[held.length - 1]
      : undefined
  return found ?? answered
}

/**
 * A written feature as a plain card draws it when the host has no richer card for it: its title,
 * else its id, and its status, else pending. Pure.
 */
export function plainFeatureCard(feature: {
  id: string
  title?: string
  description?: string
  status?: string
}): PlainFeatureCardData {
  return {
    id: feature.id,
    title: feature.title || feature.id,
    ...(feature.description ? { description: feature.description } : {}),
    status: feature.status && isStoryStatus(feature.status) ? feature.status : 'pending',
  }
}

function isFolderQuery(path: string): boolean {
  return path === '' || path === FILE_GREP_DEFAULT_PATH || path.endsWith('/')
}

function isOneFileSearch(lines: string[], path: string): boolean {
  return (
    !isFolderQuery(path) &&
    lines.some((line) => GREP_FILE_MATCH_LINE.test(line)) &&
    lines.every((line) => GREP_FILE_LINE.test(line) || GREP_NOTICE_LINE.test(line))
  )
}

function oneFileLine(line: string, path: string): GrepLineAt | undefined {
  if (!GREP_FILE_LINE.test(line)) return undefined
  return { path, text: line, match: GREP_FILE_MATCH_LINE.test(line) }
}

function folderLine(line: string, paths: string[]): GrepLineAt | undefined {
  const around = paths.find(
    (path) => line.startsWith(`${path}-`) && /^\d+-/.test(line.slice(path.length + 1)),
  )
  if (around) return { path: around, text: line.slice(around.length + 1), match: false }
  const match = GREP_FOLDER_MATCH_LINE.exec(line)
  if (!match) return undefined
  return { path: match[1]!, text: line.slice(match[1]!.length + 1), match: true }
}

function folderMatchPaths(lines: string[]): string[] {
  const paths = new Set<string>()
  for (const line of lines) {
    const match = GREP_FOLDER_MATCH_LINE.exec(line)
    if (match) paths.add(match[1]!)
  }
  return [...paths].sort((a, b) => b.length - a.length)
}

function folderMatchCount(lines: string[]): number {
  const paths = folderMatchPaths(lines)
  return lines.filter((line) => folderLine(line, paths)?.match).length
}

function isDanglingFolderLine(line: string, lines: string[]): boolean {
  if (line === GREP_GAP_LINE) return true
  return !GREP_NOTICE_LINE.test(line) && !folderLine(line, folderMatchPaths(lines))
}

/**
 * A folder search's lines before the call's room cut it short, without the lines around a match
 * the cut left out: those name a file no shown match is in, or read as more matches than were shown.
 */
function withoutCutTail(lines: string[], shownMatches: number): string[] {
  const kept = [...lines]
  while (
    kept.length > 0 &&
    (isDanglingFolderLine(kept[kept.length - 1]!, kept) || folderMatchCount(kept) > shownMatches)
  ) {
    kept.pop()
  }
  return kept
}

function shownLines(lines: string[], oneFile: boolean): string[] {
  const cutAt = lines.findIndex((line) => GREP_CUT_NOTICE_PATTERN.test(line))
  if (oneFile || cutAt < 0) return lines
  const shown = Number(GREP_CUT_NOTICE_PATTERN.exec(lines[cutAt]!)!.groups!.shown)
  return [...withoutCutTail(lines.slice(0, cutAt), shown), ...lines.slice(cutAt)]
}

function noticeTotal(lines: string[], pattern: RegExp): number | undefined {
  for (const line of lines) {
    const total = pattern.exec(line)?.groups?.total
    if (total !== undefined) return Number(total)
  }
  return undefined
}

/**
 * What the `grepFiles` query at `index` answered: its error, or its matching lines split by the
 * file they are in (a folder search leads each line with the file's path), all the matches there
 * were when its limit or the call's room cut them short, and any other notice; none when it has no
 * answer. Pure.
 */
export function grepQueryView(result: unknown, index: number): GrepQueryView | undefined {
  if (!Array.isArray(result)) return undefined
  const answer = asRecord(result[index])
  if (typeof answer.error === 'string') return { kind: 'error', error: answer.error }
  if (typeof answer.matches !== 'string') return undefined
  const path = typeof answer.path === 'string' ? answer.path : ''
  const all = answer.matches.split(/\r?\n/).filter((line) => line.trim() !== '')
  const oneFile = isOneFileSearch(
    all.filter((line) => line !== GREP_GAP_LINE),
    path,
  )
  const lines = shownLines(all, oneFile)
  const paths = oneFile ? [] : folderMatchPaths(lines)
  const totalMatches =
    noticeTotal(lines, GREP_LIMIT_NOTICE_PATTERN) ??
    noticeTotal(lines, GREP_CUT_NOTICE_PATTERN) ??
    noticeTotal(lines, GREP_NOT_SHOWN_NOTICE_PATTERN)
  const files = new Map<string, GrepFileMatches>()
  const notes: string[] = []
  let last: string | undefined
  let gap = false
  for (const line of lines) {
    if (line === GREP_GAP_LINE) {
      gap = true
      continue
    }
    const at = oneFile ? oneFileLine(line, path) : folderLine(line, paths)
    if (!at) {
      if (!GREP_LIMIT_NOTICE_PATTERN.test(line)) notes.push(line)
      continue
    }
    const file = files.get(at.path) ?? { path: at.path, matches: 0, lines: [] }
    files.set(at.path, file)
    if (gap && last === at.path) file.lines.push(GREP_GAP_LINE)
    file.lines.push(at.text)
    if (at.match) file.matches += 1
    last = at.path
    gap = false
  }
  const shown = [...files.values()]
  return {
    kind: 'found',
    files: shown,
    matches: shown.reduce((sum, file) => sum + file.matches, 0),
    ...(totalMatches === undefined ? {} : { totalMatches }),
    notes,
  }
}

const countOf = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

/** One `grepFiles` query's outcome in a few words: its matches and files, or its error. Pure. */
export function grepQuerySummary(view: GrepQueryView): string {
  if (view.kind === 'error') return view.error
  if (view.matches === 0) {
    return view.totalMatches ? `None of ${view.totalMatches} matches shown` : 'No matches'
  }
  const matches =
    view.totalMatches === undefined
      ? countOf(view.matches, 'match', 'matches')
      : `${view.matches} of ${view.totalMatches} matches`
  return view.files.length > 1 ? `${matches} in ${view.files.length} files` : matches
}

/**
 * The features in the order a `reorderFeature` call left them: the order an
 * older call answered with, else the features of the story a write's short
 * answer names, as `storyOf` knows it. Pure.
 */
export function reorderedFeatures(
  result: unknown,
  storyOf: (storyId: string) => { features?: unknown[] } | undefined,
): unknown[] | undefined {
  const answer = storyWriteAnswer(result)
  if (answer) return storyOf(answer.storyId)?.features
  const feature = extract(result, ['feature']) || result
  const order =
    extract(result, ['order']) || extract(feature, ['order']) || extract(feature, ['features'])
  return Array.isArray(order) ? order : undefined
}

/** A read's line range as its row names it: an open start is line 1, an open end the end. Pure. */
export function lineRangeLabel(startLine: unknown, endLine: unknown): string {
  return `L${String(startLine ?? 1)}:L${String(endLine ?? 'end')}`
}

/** How many characters the read at `index` of a `readFileRanges` batch brought back; none when it failed. Pure. */
export function readRangeChars(result: unknown, index: number): number | undefined {
  if (!Array.isArray(result)) return undefined
  const content = extract(result[index], ['content'])
  return typeof content === 'string' ? content.length : undefined
}

/**
 * The preview a chat shows for a call waiting on approval, from the host's
 * answer: the proposed result as text, or nothing for a tool that cannot
 * preview. Pure.
 */
export function chatToolPreviewOf(
  answer: ToolPreviewResult,
): { status: 'ready'; patch: string } | undefined {
  if (answer.kind === 'not_supported') return undefined
  const { preview } = answer
  return {
    status: 'ready',
    patch: typeof preview === 'string' ? preview : JSON.stringify(preview, null, 2),
  }
}

/** The id of the feature a `reorderFeature` call moved: the one now at its target index. Pure. */
export function reorderedFeatureId(args: unknown, order: readonly unknown[]): string | undefined {
  const toIndex = extract(extract(args, ['payload']), ['toIndex'])
  if (typeof toIndex !== 'number') return undefined
  const id = extract(order[toIndex], ['id'])
  return typeof id === 'string' ? id : undefined
}
