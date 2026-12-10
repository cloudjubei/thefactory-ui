/** A span a message writes in backticks: where it names a file or cites a filed item. */
export const SIGN_OFF_MESSAGE_CODE_SPAN = /`([^`\n]+)`/g

/** A line holding citations and nothing else: a bullet or a dash at most. */
export const SIGN_OFF_MESSAGE_CITATION_LINE = /^[\s•*\-–—]*(?:`[^`\n]+`[\s,]*)+$/
