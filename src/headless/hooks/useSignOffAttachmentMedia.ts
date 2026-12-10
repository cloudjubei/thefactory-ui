import { useMemo, useRef } from 'react'
import { useOptionalApi } from '../api/ApiContext'
import type { EvidenceLink } from '../utils/evidenceReferenceTypes'
import { signOffAttachmentMedia } from '../utils/signOffAttachments'
import type { SignOffAttachmentMedia } from '../utils/signOffAttachmentsTypes'
import type { ChatVideoSource } from '../utils/videoPlaybackTypes'
import { useEvidenceReference } from './useEvidenceReference'

export type UseSignOffAttachmentMedia = {
  media: SignOffAttachmentMedia
  /** Where a recording plays from, read fresh each time it is asked: its link renews. */
  videoSource: ChatVideoSource
}

/**
 * An attached file's filed item, as its tile shows it: a picture's URL, or
 * where a recording plays from, its short-lived link renewed.
 */
export function useSignOffAttachmentMedia(link: EvidenceLink): UseSignOffAttachmentMedia {
  const { state } = useEvidenceReference(link)
  const apiBaseUrl = useOptionalApi()?.apiBaseUrl ?? undefined
  const media = useMemo(() => signOffAttachmentMedia(state, apiBaseUrl), [state, apiBaseUrl])
  const latest = useRef(media)
  latest.current = media
  const videoSource = useMemo<ChatVideoSource>(
    () => ({
      video: async () => (latest.current.kind === 'video' ? latest.current.source : null),
    }),
    [],
  )
  return { media, videoSource }
}
