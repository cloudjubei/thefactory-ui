import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from 'react'
import type { ChatAttachmentFile } from '../../../headless/api/chatAttachmentUploadTypes'
import { APP_NOTE_MIN_MARK_PX, APP_POINTING_TEXT } from '../../../headless/utils/appNotesConstants'
import type { AppPageCapture } from '../../../headless/utils/appNotesTypes'
import { fitFrame } from '../../../headless/utils/remoteBrowser'
import {
  screenshotCropPercent,
  screenshotDragRect,
  screenshotPreviewUri,
} from '../../../headless/utils/screenshotAnnotation'
import type { ScreenshotPointRect } from '../../../headless/utils/screenshotAnnotationTypes'
import { Button } from '../../primitives/Button'
import NoteForAgentPopover from './NoteForAgentPopover'

export type AppPageCaptureLayerProps = {
  capture: AppPageCapture
}

type Point = { x: number; y: number }

function usePictureUrl(file: ChatAttachmentFile | null): string | null {
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    if (!file) {
      setUrl(null)
      return
    }
    if (!('blob' in file)) {
      setUrl(screenshotPreviewUri(file))
      return
    }
    const objectUrl = URL.createObjectURL(file.blob)
    setUrl(objectUrl)
    return () => URL.revokeObjectURL(objectUrl)
  }, [file])
  return url
}

function useBoxSize(ref: { current: HTMLElement | null }, active: boolean) {
  const [size, setSize] = useState({ width: 0, height: 0 })
  useLayoutEffect(() => {
    const box = ref.current
    if (!active || !box) return
    const measure = () => setSize({ width: box.clientWidth, height: box.clientHeight })
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(box)
    return () => observer.disconnect()
  }, [ref, active])
  return size
}

/**
 * Capture over the page beside the chat: once the picture is taken it is frozen over the page,
 * whole and centred; a drag crops it and asks for the note first, then Add to message keeps it as a
 * row in the composer. Nothing covers the page while the picture is being taken.
 */
export default function AppPageCaptureLayer({ capture }: AppPageCaptureLayerProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  const frameRef = useRef<HTMLDivElement>(null)
  const anchorRef = useRef<HTMLDivElement>(null)
  const [drag, setDrag] = useState<{ from: Point; to: Point } | null>(null)
  const [note, setNote] = useState<{ box: ScreenshotPointRect | null } | null>(null)
  const held =
    !!capture.image &&
    (capture.phase === 'preview' || capture.phase === 'failed' || capture.phase === 'uploading')
  const pictureUrl = usePictureUrl(held ? capture.picture : null)
  const size = useBoxSize(rootRef, held)

  useEffect(() => {
    if (!held) setNote(null)
  }, [held])

  if (!held) {
    if (!capture.error || capture.phase === 'capturing') return null
    return (
      <div
        data-app-capture
        className="absolute inset-0 z-30 flex items-center justify-center bg-(--surface-muted)/80 p-4"
      >
        <div className="ui-tooltip flex max-w-[360px] flex-col gap-2 p-3 text-[13px]">
          <p role="alert" className="text-(--text-primary)">
            {capture.error}
          </p>
          <div className="flex justify-end gap-1.5">
            <Button variant="secondary" size="sm" onClick={capture.onCancel}>
              {APP_POINTING_TEXT.cancel}
            </Button>
            <Button size="sm" onClick={capture.onRetry}>
              {APP_POINTING_TEXT.tryAgain}
            </Button>
          </div>
        </div>
      </div>
    )
  }

  const fit = fitFrame(size, capture.image!)
  const dragBox = drag ? screenshotDragRect(drag.from, drag.to) : null
  const crop = capture.crop ? screenshotCropPercent(capture.crop, capture.image!) : null
  const anchor = note?.box ?? null

  const pointOf = (event: { clientX: number; clientY: number }): Point | null => {
    const frame = frameRef.current?.getBoundingClientRect()
    return frame ? { x: event.clientX - frame.left, y: event.clientY - frame.top } : null
  }
  const onDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || capture.phase !== 'preview') return
    const at = pointOf(event)
    if (!at) return
    event.currentTarget.setPointerCapture?.(event.pointerId)
    setNote(null)
    setDrag({ from: at, to: at })
  }
  const onUp = (event: PointerEvent<HTMLDivElement>) => {
    if (!drag) return
    const box = screenshotDragRect(drag.from, pointOf(event) ?? drag.to)
    setDrag(null)
    if (box.width < APP_NOTE_MIN_MARK_PX || box.height < APP_NOTE_MIN_MARK_PX) return
    capture.onCrop(box, { width: fit.width, height: fit.height })
    setNote({ box })
  }

  return (
    <div
      ref={rootRef}
      data-app-capture
      className="absolute inset-0 z-30 overflow-hidden bg-(--surface-muted)"
    >
      <div
        ref={frameRef}
        data-capture-frame
        aria-label={APP_POINTING_TEXT.capturePicture}
        tabIndex={0}
        className="absolute cursor-crosshair touch-none select-none shadow-(--shadow-2) focus:outline-none"
        style={{ left: fit.x, top: fit.y, width: fit.width, height: fit.height }}
        onPointerDown={onDown}
        onPointerMove={(event) => {
          const at = pointOf(event)
          if (drag && at) setDrag({ ...drag, to: at })
        }}
        onPointerUp={onUp}
        onPointerCancel={() => setDrag(null)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') capture.onCancel()
        }}
      >
        {pictureUrl ? (
          <img
            src={pictureUrl}
            alt={APP_POINTING_TEXT.capturePicture}
            draggable={false}
            className="block h-full w-full"
          />
        ) : null}
        {crop && !dragBox ? (
          <div
            data-testid="capture-crop"
            className="pointer-events-none absolute rounded-sm border-2 border-(--accent-primary) shadow-[0_0_0_9999px_rgba(0,0,0,0.35)]"
            style={crop}
          />
        ) : null}
        {dragBox ? (
          <div
            className="pointer-events-none absolute rounded-sm border-2 border-dashed border-(--accent-primary) bg-(--accent-soft-bg)/40"
            style={{
              left: dragBox.x,
              top: dragBox.y,
              width: dragBox.width,
              height: dragBox.height,
            }}
          />
        ) : null}
        <div
          ref={anchorRef}
          className="pointer-events-none absolute h-0 w-0"
          style={{ left: anchor?.x ?? 12, top: anchor ? anchor.y + anchor.height : 12 }}
        />
      </div>
      <div className="absolute bottom-3 left-1/2 flex max-w-[calc(100%-16px)] -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-lg border border-(--accent-soft-border) bg-(--surface-raised) py-1.5 pl-3 pr-1.5 text-[12px] text-(--text-secondary) shadow-(--shadow-2)">
        {capture.phase === 'uploading' ? (
          <span>{APP_POINTING_TEXT.adding}</span>
        ) : capture.phase === 'failed' ? (
          <>
            <span role="alert" className="min-w-0 truncate text-(--status-stuck-soft-fg)">
              {capture.error}
            </span>
            <Button size="sm" onClick={capture.onRetry}>
              {APP_POINTING_TEXT.tryAgain}
            </Button>
            <Button variant="ghost" size="sm" onClick={capture.onCancel}>
              {APP_POINTING_TEXT.cancel}
            </Button>
          </>
        ) : (
          <>
            <span className="min-w-0 truncate">{APP_POINTING_TEXT.cropHint}</span>
            {capture.crop ? null : (
              <Button variant="secondary" size="sm" onClick={() => setNote({ box: null })}>
                {APP_POINTING_TEXT.wholePicture}
              </Button>
            )}
            <Button variant="ghost" size="sm" onClick={capture.onCancel}>
              {APP_POINTING_TEXT.cancel}
            </Button>
          </>
        )}
      </div>
      {note && capture.phase === 'preview' ? (
        <NoteForAgentPopover
          anchorRef={anchorRef}
          align="start"
          title={capture.title}
          where={capture.where}
          onCancel={() => setNote(null)}
          onAdd={(comment) => {
            setNote(null)
            capture.onAdd(comment)
          }}
        />
      ) : null}
    </div>
  )
}
