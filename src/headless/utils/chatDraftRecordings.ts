import type { ChatRecordingRef } from 'thefactory-tools/types'
import { validateChatRecordingRef } from 'thefactory-tools/validations'

/** Recordings read back from a stored draft: what is not a ref is dropped. Pure. */
export function draftRecordingsOf(value: unknown): ChatRecordingRef[] {
  if (!Array.isArray(value)) return []
  return value.filter((entry): entry is ChatRecordingRef => validateChatRecordingRef(entry).valid)
}

/** Two lists of recordings as one: the first's, then refs of the second with bundles it does not hold. Pure. */
export function mergeDraftRecordings(
  first: readonly ChatRecordingRef[] | undefined,
  second: readonly ChatRecordingRef[] | undefined,
): ChatRecordingRef[] {
  const kept = [...(first ?? [])]
  const bundles = new Set(kept.map((ref) => ref.bundle))
  for (const ref of second ?? []) {
    if (bundles.has(ref.bundle)) continue
    bundles.add(ref.bundle)
    kept.push(ref)
  }
  return kept
}
