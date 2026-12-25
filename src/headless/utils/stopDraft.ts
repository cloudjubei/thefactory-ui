import { STOP_DRAFT_COPY } from './stopDraftConstants'
import type { UnsentStopDraft } from './stopDraftTypes'

/** What a card says of what was not sent, above the words. Pure. */
export function unsentStopLine({ why, words, from }: UnsentStopDraft): string {
  if (!words) return STOP_DRAFT_COPY.nothingSent
  if (why === 'changed') return from ? STOP_DRAFT_COPY.changedFrom(from) : STOP_DRAFT_COPY.changed
  return from ? STOP_DRAFT_COPY.refusedFrom(from) : STOP_DRAFT_COPY.refused
}
