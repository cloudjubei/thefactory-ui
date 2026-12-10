import type { TicketUpdateAttachment, TicketUpdateCardFile } from './ticketUpdateTypes'

/** A file a post goes out with, as a sign-off shows it: its name, and the filed item to open. Pure. */
export const ticketUpdateCardFile = (file: TicketUpdateAttachment): TicketUpdateCardFile => ({
  key: file.evidenceId,
  name: file.name,
  projectId: file.projectId,
  evidenceId: file.evidenceId,
  link: { kind: 'evidence', projectId: file.projectId, evidenceId: file.evidenceId },
  kind: file.mediaType?.startsWith('image/')
    ? 'image'
    : file.mediaType?.startsWith('video/')
      ? 'video'
      : 'file',
  ...(file.mediaType?.startsWith('image/') ? { thumbnail: { mediaType: file.mediaType } } : {}),
})
