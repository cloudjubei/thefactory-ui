const nameOf = (path: string): string => path.split('/').pop() ?? path

/** What a chat's changes say of the places a discard left behind in them. */
export const DISCARD_NOTES_COPY = {
  left: (count: number): string =>
    `${count} discarded ${count === 1 ? 'line' : 'lines'} still here`,
  out: (count: number): string => `${count} ${count === 1 ? 'edit' : 'edits'} taken out`,
  leftLine: 'From the discarded change',
  outLine: 'This chat’s edit, taken out',
  leftIn: (path: string, line: number): string =>
    `From the discarded change, still in ${nameOf(path)} line ${line}`,
  outOf: (path: string, line: number): string =>
    `An edit to ${nameOf(path)} line ${line}, taken out with the discarded change`,
  remove: 'Remove',
  putBack: 'Put back',
  undo: 'Undo',
  removed: (path: string, count: number): string =>
    `${count === 1 ? 'Line' : `${count} lines`} removed from ${nameOf(path)}`,
  restored: (path: string): string => `Edit put back in ${nameOf(path)}`,
  error: 'That could not be changed. Try again.',
} as const
