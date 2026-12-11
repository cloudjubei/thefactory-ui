import { attachmentRow } from './groupSignOff'
import type {
  RunSignOffAttachmentsState,
  RunSignOffAttachmentsView,
} from './runSignOffAttachmentsTypes'

/**
 * A run's sign-off attachments as its list shows them: one being removed gone
 * at once, Remove offered while the run has not ended. Nothing before the
 * first read. Pure.
 */
export function runSignOffAttachmentsView(
  state: RunSignOffAttachmentsState,
  nameOf: (projectId: string) => string,
): RunSignOffAttachmentsView {
  const data = state.data
  if (!data) return { rows: [], canRemove: false }
  return {
    rows: data.attachments
      .filter((attachment) => !state.removing.includes(attachment.evidenceId))
      .map((attachment) => attachmentRow(attachment, state, nameOf)),
    canRemove: data.canRemove,
  }
}
