import type {
  GroupSignOffAttachment,
  GroupSignOffAttachmentRow,
  SignOffAttachmentFetch,
} from './groupSignOffTypes'

/** What a run's sign-off attaches to its pull request and Slack post, and whether one can still be removed. */
export interface RunSignOffAttachmentsData {
  attachments: GroupSignOffAttachment[]
  canRemove: boolean
}

/** A run's sign-off attachments as read, with what is being removed or fetched. */
export interface RunSignOffAttachmentsState {
  data?: RunSignOffAttachmentsData
  readError: string | null
  actionError: string | null
  /** Being removed: off the list from the press until the host answers. */
  removing: readonly string[]
  fetches: Readonly<Record<string, SignOffAttachmentFetch>>
}

/** A run's sign-off attachments as its list shows them. */
export interface RunSignOffAttachmentsView {
  rows: GroupSignOffAttachmentRow[]
  /** Each row offers Remove: the run has not ended. */
  canRemove: boolean
}
