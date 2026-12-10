import { useCallback, useMemo, useRef } from 'react'
import { useOptionalApi } from '../api/ApiContext'
import type { EvidenceLink } from '../utils/evidenceReferenceTypes'
import { signOffAttachmentMedia } from '../utils/signOffAttachments'
import type { SignOffAttachmentMedia } from '../utils/signOffAttachmentsTypes'
import type { ChatVideoSource } from '../utils/videoPlaybackTypes'
import { useEvidenceReference } from './useEvidenceReference'

export type UseSignOffAttachmentMedia = {
  media: SignOffAttachmentMedia
  /** A picture's URL as the chat's image card reads it. */
  previewUrl: (path: string) => Promise<string | null>
  /** Where a recording plays from, read fresh each time it is asked: its link renews. */
  videoSource: ChatVideoSource
}

/**
 * An attached file's filed item, as the chat's image and video cards take it:
 * read once for every place showing it, its short-lived link renewed.
 */
export function useSignOffAttachmentMedia(link: EvidenceLink): UseSignOffAttachmentMedia {
  const { state } = useEvidenceReference(link)
  const apiBaseUrl = useOptionalApi()?.apiBaseUrl ?? undefined
  const media = useMemo(() => signOffAttachmentMedia(state, apiBaseUrl), [state, apiBaseUrl])
  const latest = useRef(media)
  latest.current = media
  const imageUrl = media.kind === 'image' ? media.url : undefined
  const previewUrl = useCallback(async () => imageUrl ?? null, [imageUrl])
  const videoSource = useMemo<ChatVideoSource>(
    () => ({
      video: async () => (latest.current.kind === 'video' ? latest.current.source : null),
    }),
    [],
  )
  return { media, previewUrl, videoSource }
}
