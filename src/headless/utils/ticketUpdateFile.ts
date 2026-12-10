import {
  ATTACHMENT_AUDIO_EXT,
  ATTACHMENT_PDF_EXT,
  ATTACHMENT_TEXT_EXT,
} from './ticketUpdateConstants'
import type {
  TicketUpdateAttachment,
  TicketUpdateCardFile,
  TicketUpdateFileKind,
} from './ticketUpdateTypes'

/** What a file is shown as, by its media type, else by its name's extension. Pure. */
export function ticketUpdateFileKind(
  mediaType: string | undefined,
  name: string,
): TicketUpdateFileKind {
  const type = mediaType?.toLowerCase() ?? ''
  if (type.startsWith('image/')) return 'image'
  if (type.startsWith('video/')) return 'video'
  if (type.startsWith('audio/') || ATTACHMENT_AUDIO_EXT.test(name)) return 'audio'
  if (type === 'application/pdf' || ATTACHMENT_PDF_EXT.test(name)) return 'pdf'
  if (type.startsWith('text/') || ATTACHMENT_TEXT_EXT.test(name)) return 'text'
  return 'file'
}

/** A file a post goes out with, as a sign-off shows it: its name, its kind, and the filed item to open. Pure. */
export const ticketUpdateCardFile = (file: TicketUpdateAttachment): TicketUpdateCardFile => ({
  key: file.evidenceId,
  name: file.name,
  projectId: file.projectId,
  evidenceId: file.evidenceId,
  link: { kind: 'evidence', projectId: file.projectId, evidenceId: file.evidenceId },
  kind: ticketUpdateFileKind(file.mediaType, file.name),
  ...(file.mediaType ? { mediaType: file.mediaType } : {}),
  ...(file.mediaType?.startsWith('image/') ? { thumbnail: { mediaType: file.mediaType } } : {}),
})
