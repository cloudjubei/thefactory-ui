import { useState } from 'react'
import type { GroupReviewHandoffView } from '../utils/groupSignOffTypes'

/** A manual confirmation belongs only to the preview and Slack destination shown when opened. */
export function useGroupReviewHandoffConfirmation(view: GroupReviewHandoffView) {
  const { action, text, destination, previewRefreshing } = view
  const [pending, setPending] = useState<{ text: string; url?: string; label?: string }>()
  const isCurrent =
    pending !== undefined &&
    !previewRefreshing &&
    action === 'confirm-manual' &&
    pending.text === text &&
    pending.url === destination?.url &&
    pending.label === destination?.label

  // Discard the old confirmation, not just its visibility, so a later refresh cannot reopen it.
  if (pending && !isCurrent) setPending(undefined)

  return {
    isCurrent,
    open: () => {
      if (!previewRefreshing && action === 'confirm-manual' && text !== undefined) {
        setPending({ text, url: destination?.url, label: destination?.label })
      }
    },
    close: () => setPending(undefined),
  }
}
