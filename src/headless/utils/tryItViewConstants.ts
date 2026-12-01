import type { ReviewEvidenceRef } from '../api/generated'
import type { TryItPageState } from './tryItViewTypes'
import type { ReviewTone } from './runReviewTypes'

/** The evidence kind of a page to try. */
export const TRY_IT_EVIDENCE_KIND: ReviewEvidenceRef['kind'] = 'try-it'

export const TRY_IT_TEXT = {
  label: 'Try it',
  hint: 'A small page built from the project’s real pieces. Try it yourself.',
  loaded: 'Loaded without errors',
  failed: (error: string) => `Did not load: ${error}`,
  failedNoError: 'Did not load',
  unchecked: 'Not checked',
  untitled: 'Page',
  opening: 'Opening the page…',
  openFailed: 'The page could not be opened.',
  retry: 'Try again',
  fullScreen: 'Full screen',
  close: 'Close',
  noHost: 'This app cannot show the page here.',
  pages: 'Pages',
  frameTitle: (label: string) => `Try ${label}`,
} as const

export const TRY_IT_PAGE_TONES: Record<TryItPageState, ReviewTone> = {
  loaded: 'positive',
  failed: 'danger',
  unchecked: 'absent',
}

/** How high an inline page is drawn, in px: tall enough to use, short enough to scroll past. */
export const TRY_IT_FRAME_HEIGHT = 480
