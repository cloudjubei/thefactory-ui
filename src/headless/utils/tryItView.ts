import type { ReviewEvidenceRef, ReviewEvidenceTryItCheck } from '../api/generated'
import type { CheckMethodState } from './checkMethodTypes'
import type { EvidenceTile } from './reviewEvidenceViewTypes'
import { isSupersededFiling } from './supersededFilings'
import { TRY_IT_EVIDENCE_KIND, TRY_IT_PAGE_TONES, TRY_IT_TEXT } from './tryItViewConstants'
import type { TryItPageState, TryItPageView, TryItView } from './tryItViewTypes'

/** Whether a filing is a page to try. Pure. */
export function isTryItFiling(ref: Pick<ReviewEvidenceRef, 'kind'>): boolean {
  return ref.kind === TRY_IT_EVIDENCE_KIND
}

function text(value: string | undefined): string | undefined {
  const trimmed = value?.trim()
  return trimmed || undefined
}

/** The errors the host saw, blank ones dropped. */
function errorsOf(check: ReviewEvidenceTryItCheck): string[] {
  return check.errors.flatMap((error) => text(error) ?? [])
}

function pageState(check: ReviewEvidenceTryItCheck | undefined): TryItPageState {
  if (!check) return 'unchecked'
  return check.loaded && errorsOf(check).length === 0 ? 'loaded' : 'failed'
}

function checkLine(state: TryItPageState, check: ReviewEvidenceTryItCheck | undefined): string {
  if (state === 'loaded') return TRY_IT_TEXT.loaded
  if (state === 'unchecked') return TRY_IT_TEXT.unchecked
  const first = check ? errorsOf(check)[0] : undefined
  return first ? TRY_IT_TEXT.failed(first) : TRY_IT_TEXT.failedNoError
}

function pageView(tile: EvidenceTile): TryItPageView {
  const check = tile.ref.tryItCheck
  const state = pageState(check)
  const label = text(tile.ref.label) ?? text(tile.ref.subject) ?? TRY_IT_TEXT.untitled
  const subject = text(tile.ref.subject)
  return {
    id: tile.ref.id,
    label,
    subject: subject && subject !== label ? subject : undefined,
    state,
    checkLine: checkLine(state, check),
    tone: TRY_IT_PAGE_TONES[state],
    tile,
  }
}

function chipState(pages: readonly TryItPageView[]): CheckMethodState {
  if (pages.some((page) => page.state === 'failed')) return 'failed'
  if (pages.some((page) => page.state === 'unchecked')) return 'unchecked'
  return 'passed'
}

/**
 * The pages a run filed to try, newest first, each with what the host's load
 * check found. A page a later try replaced is not offered, and a page seen
 * under several sections is listed once. Absent when there is none. Pure.
 */
export function tryItView(tiles: readonly EvidenceTile[]): TryItView | undefined {
  const byId = new Map(
    tiles
      .filter((tile) => isTryItFiling(tile.ref) && !isSupersededFiling(tile.ref))
      .map((tile) => [tile.ref.id, tile] as const),
  )
  const pages = [...byId.values()].sort((a, b) => b.ref.createdAt - a.ref.createdAt).map(pageView)
  return pages.length > 0 ? { pages, state: chipState(pages) } : undefined
}
