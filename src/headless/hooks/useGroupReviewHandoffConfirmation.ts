import { useState } from 'react'
import type { GroupReviewHandoffView } from '../utils/groupSignOffTypes'

/** Saying you posted it yourself belongs only to the preview and Slack destination shown when opened, while an action still offers it. */
export function useGroupReviewHandoffConfirmation(view: GroupReviewHandoffView) {
  const { action, ownPost, text, destination, previewRefreshing } = view
  const eligible = ownPost === true && action !== undefined
  const [pending, setPending] = useState<{ text: string; url?: string; label?: string }>()
  const isCurrent =
    pending !== undefined &&
    !previewRefreshing &&
    eligible &&
    pending.text === text &&
    pending.url === destination?.url &&
    pending.label === destination?.label

  // Discard the old confirmation, not just its visibility, so a later refresh cannot reopen it.
  if (pending && !isCurrent) setPending(undefined)

  return {
    isCurrent,
    open: () => {
      if (!previewRefreshing && eligible && text !== undefined) {
        setPending({ text, url: destination?.url, label: destination?.label })
      }
    },
    close: () => setPending(undefined),
  }
}
