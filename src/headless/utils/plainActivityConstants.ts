export const PLAIN_LINE_MAX = 160

export const PLAIN_ACTIVITY_COPY = {
  reading: (host: string) => `Reading a page on ${host}`,
  lookingUp: (query: string) => `Looking up: ${query}`,
} as const

/** Tools that read a page, by the start of their name in lower case. */
export const PAGE_READING_TOOLS: readonly string[] = [
  'webfetch',
  'web_fetch',
  'webread',
  'webinteract',
  'requestexternalfetch',
  'fetchurl',
]

/** Tools that search the web, the same way. */
export const WEB_SEARCH_TOOLS: readonly string[] = [
  'websearch',
  'web_search',
  'researchweb',
  'google_web_search',
]

/** Words written with a capital inside that are not code. */
export const PLAIN_CAMEL_WORDS: ReadonlySet<string> = new Set(['macOS', 'iPhone', 'iPad', 'eBay'])

/** What marks a line as one for the technical details rather than the person. */
export const TECHNICAL_PATTERNS: readonly RegExp[] = [
  /[`{}<>\\|=]|\$[A-Za-z(]|::|\(\)|\[\]|#[a-z]/i,
  /\b\w+_\w+\b/,
  /(^|\s)(~|\.{1,2})?\/[\w.-]+/,
  /\b[\w.-]+\/[\w.-]+\/[\w./-]*/,
  /\b[\w-]+\.(jsonl?|[cm]?[jt]sx?|md|py|csv|html?|css|ya?ml|toml|txt|sh|sql|log|lock)\b/i,
  /(^|\s)--?[a-z][\w-]*/,
  /\b(?=[0-9a-f-]*\d)(?=[0-9a-f-]*[a-f])[0-9a-f]{7,}(-[0-9a-f]+)*\b/i,
  /\b(json|yaml|api|mcp|cli|sdk|repo|repository|git|schema|stdout|stderr|typescript|javascript|npm|bash|shell|regex|endpoint|sandbox|subagent|worktree|localhost|codebase|payload|boolean|typecheck|changelog)s?\b/i,
  /\btool(s|ing| calls?)?\b/i,
  /\b(HTTP|exit code|error code|status code)\b/i,
]
