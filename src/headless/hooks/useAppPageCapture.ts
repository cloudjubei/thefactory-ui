import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { appNoteSourceLabel } from 'thefactory-tools/utils'
import type { ChatContext } from '../api/generated'
import type { AppDeepLink } from '../utils/appDeepLink'
import { appViewTitle, withAppNote } from '../utils/appNotes'
import { APP_POINTING_TEXT } from '../utils/appNotesConstants'
import type {
  AppNote,
  AppNoteSource,
  AppPageCapture,
  AppPointingCaptureHost,
} from '../utils/appNotesTypes'
import { previewCropMapping, screenshotUnavailableReason } from '../utils/screenshotAnnotation'
import { SCREENSHOT_ANNOTATION_IDLE } from '../utils/screenshotAnnotationConstants'
import { ScreenshotAnnotationDraft } from '../utils/screenshotAnnotationDraft'
import type { ScreenshotAnnotationSnapshot } from '../utils/screenshotAnnotationTypes'

export type UseAppPageCaptureOptions = {
  /** How the host takes the page's picture; absent, there is no Capture. */
  host: AppPointingCaptureHost | undefined
  context: ChatContext
  projectId: string
  /** The app view the page shows. */
  deepLink?: AppDeepLink | null
  /** The page open beside the chat. */
  source: AppNoteSource
  /** The composer's notes. */
  notes: readonly AppNote[]
  onChangeNotes: (notes: AppNote[]) => void
  /** Capture ended: with a note added, or cancelled. */
  onEnd: (added: boolean) => void
}

export type UseAppPageCaptureResult = {
  /** Present when the host can take a picture of the page. */
  capture: AppPageCapture | undefined
  /** Takes the picture now: call it from the press that asked, so the host may ask the platform. */
  start: () => void
  /** Drops a picture taken or on its way, without ending Capture. */
  cancel: () => void
}

const noSubscription = () => () => {}
const idle = (): ScreenshotAnnotationSnapshot => SCREENSHOT_ANNOTATION_IDLE

/**
 * Capture from the pointing bar: one picture of the page beside the chat, held while the person
 * crops it, then kept with their note as a row in the composer, on the page it was taken of. The
 * shared {@link ScreenshotAnnotationDraft} holds and releases the picture.
 */
export function useAppPageCapture(options: UseAppPageCaptureOptions): UseAppPageCaptureResult {
  const latest = useRef(options)
  latest.current = options
  const draftRef = useRef<ScreenshotAnnotationDraft | null>(null)
  const [draft, setDraft] = useState<ScreenshotAnnotationDraft | null>(null)
  useEffect(() => {
    const own = new ScreenshotAnnotationDraft()
    draftRef.current = own
    setDraft(own)
    return () => {
      own.dispose()
      draftRef.current = null
    }
  }, [])
  const snapshot = useSyncExternalStore(
    draft?.subscribe ?? noSubscription,
    draft?.getSnapshot ?? idle,
    draft?.getSnapshot ?? idle,
  )

  const start = () => {
    const current = latest.current
    const own = draftRef.current
    if (!own || !current.host) return
    const { context, projectId, source } = current
    const deepLink = current.deepLink ?? null
    own.requestCapture(
      { context, projectId, route: deepLink },
      current.host.adapter,
      current.host.upload,
      (note) => {
        const target = note.targets[0]
        if (!target) return
        const now = latest.current
        now.onChangeNotes(
          withAppNote(now.notes, {
            projectId,
            target,
            comment: note.comment,
            source,
            deepLink,
            ...(note.screenshotFile ? { screenshotFile: note.screenshotFile } : {}),
            kind: 'capture',
          }),
        )
        now.onEnd(true)
      },
      () => latest.current.notes.map((note) => note.id),
    )
  }
  const cancel = () => draftRef.current?.cancel()

  const { host, notes, source, deepLink } = options
  if (!host || screenshotUnavailableReason(host.adapter))
    return { capture: undefined, start, cancel }
  const number = notes.filter((note) => note.author !== 'agent').length + 1
  return {
    capture: {
      phase: snapshot.phase,
      error: snapshot.error ?? snapshot.unavailableReason,
      picture: draft?.getPreviewFile() ?? null,
      image: snapshot.image,
      crop: snapshot.crop,
      title: APP_POINTING_TEXT.captureTitle(number),
      where: appNoteSourceLabel(source) || (deepLink ? appViewTitle(deepLink.view) : ''),
      onCrop: (selection, shown) => {
        const own = draftRef.current
        const image = own?.getSnapshot().image
        const mapping = image ? previewCropMapping(image, shown) : null
        if (own && mapping) own.applyCrop(selection, mapping)
      },
      onAdd: (comment) => {
        const own = draftRef.current
        if (!own) return
        own.setComment(comment)
        own.confirm()
      },
      onRetry: () => {
        const own = draftRef.current
        if (own?.getSnapshot().canRetry) own.retry()
        else start()
      },
      onCancel: () => {
        cancel()
        latest.current.onEnd(false)
      },
    },
    start,
    cancel,
  }
}
