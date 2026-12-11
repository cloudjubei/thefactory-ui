import type { FilePreviewKind } from 'thefactory-tools/types'
import { appNoteSourceLabel, filePreviewKindOf } from 'thefactory-tools/utils'
import { attachmentFileOf } from './attachmentPointing'
import { ATTACHMENT_POINTING_TEXT } from './attachmentPointingConstants'
import type { AttachmentTile, AttachmentTilePlays } from './attachmentPointingTypes'
import { ATTACHMENT_AUDIO_EXT } from './ticketUpdateConstants'

function playsOf(
  path: string,
  preview: FilePreviewKind,
  name: string,
): AttachmentTilePlays | undefined {
  const kind = preview === 'video' ? 'video' : ATTACHMENT_AUDIO_EXT.test(path) ? 'audio' : null
  if (!kind) return undefined
  const text = ATTACHMENT_POINTING_TEXT
  return {
    kind,
    play: text.playFile(name),
    pause: text.pauseFile(name),
    mute: text.muteFile(name),
    unmute: text.unmuteFile(name),
  }
}

/**
 * A file as the standard attachment tile shows it, wherever it is (a sent message, the composer,
 * sign-off): its name and kind, and its callout's buttons in order: Point at it (only when the
 * host points and a viewer shows the file), Full screen, and Remove where the host allows it; a
 * video or a sound plays in the callout. Pure.
 */
export function attachmentTileOf(
  path: string,
  options: { pointing: boolean; removable: boolean; title?: string },
): AttachmentTile {
  const attachment = attachmentFileOf(path, options.title)
  const name =
    attachment?.title ??
    (options.title?.trim() ||
      appNoteSourceLabel({ kind: 'attachment', file: path, media: 'document' }))
  const text = ATTACHMENT_POINTING_TEXT
  const preview = filePreviewKindOf(path)
  const plays = playsOf(path, preview, name)
  return {
    path,
    name,
    preview,
    ...(attachment ? { attachment } : {}),
    ...(options.pointing && attachment
      ? { point: { label: text.pointAt(name), title: text.pointAtIt } }
      : {}),
    fullScreen: { label: text.fileFullScreen(name) },
    ...(options.removable ? { remove: { label: text.remove(name) } } : {}),
    ...(plays ? { plays } : {}),
  }
}
