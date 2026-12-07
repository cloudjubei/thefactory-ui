import type { WorkQueueEntry } from 'thefactory-tools/types'

/** One string per piece of work, whatever the entry says of planning, as the queue keys it. Pure. */
export function fakeWorkKey(entry: WorkQueueEntry): string {
  return entry.kind === 'story'
    ? `story:${entry.projectId}/${entry.storyId}`
    : `groupStory:${entry.groupId}/${entry.groupStoryId}`
}

const clamp = (index: number, length: number) =>
  Number.isFinite(index) ? Math.min(Math.max(Math.trunc(index), 0), length) : length

/** The entries with `entry` at `index`, last when left out, clamped to either end. Pure. */
export function fakeQueueWithAdded(
  entries: readonly WorkQueueEntry[],
  entry: WorkQueueEntry,
  index?: number,
): WorkQueueEntry[] {
  const at = clamp(index ?? entries.length, entries.length)
  return [...entries.slice(0, at), entry, ...entries.slice(at)]
}

/** The entries with `entry`'s work moved to `index`, clamped; unchanged when it is not queued. Pure. */
export function fakeQueueWithMoved(
  entries: readonly WorkQueueEntry[],
  entry: WorkQueueEntry,
  index: number,
): WorkQueueEntry[] {
  const key = fakeWorkKey(entry)
  const from = entries.findIndex((queued) => fakeWorkKey(queued) === key)
  if (from === -1) return [...entries]
  const rest = entries.filter((_, i) => i !== from)
  return fakeQueueWithAdded(rest, entries[from]!, index)
}

/** The entries without `entry`'s work. Pure. */
export function fakeQueueWithRemoved(
  entries: readonly WorkQueueEntry[],
  entry: WorkQueueEntry,
): WorkQueueEntry[] {
  const key = fakeWorkKey(entry)
  return entries.filter((queued) => fakeWorkKey(queued) !== key)
}
