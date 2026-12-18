import { attachmentDrawnNotes } from '../../../../headless/utils/attachmentViewerMarks'
import { useEffect, useMemo, useRef, useState } from 'react'
import { ATTACHED_HTML_SANDBOX } from 'thefactory-tools/constants'
import { useAppElementPicker } from '../../../../headless/hooks/useAppElementPicker'
import { useAppPagePlaces } from '../../../../headless/hooks/useAppPagePlaces'
import type { AttachmentPointing } from '../../../../headless/hooks/useAttachmentPointing'
import { AppCaptureRequests } from '../../../../headless/utils/appCapture'
import { appNoteTargetOfArea, appNoteTargetOfPick } from '../../../../headless/utils/appNotes'
import type { AppNoteBox, AppNoteTarget } from '../../../../headless/utils/appNotesTypes'
import { attachedHtmlFrameMessage } from '../../../../headless/utils/attachedHtmlFrame'
import type { AttachmentPointingAdapter } from '../../../../headless/utils/attachmentPointingTypes'
import { useElementSize } from '../signoff/useElementSize'
import AttachmentMarkLayer from './AttachmentMarkLayer'
import type { AttachedHtmlFrameHost } from '../../../../headless/utils/attachedHtmlFrameTypes'

export type AttachedHtmlBodyProps = {
  pointing: AttachmentPointing
  /** The signed address the file is served from. */
  url: string
  host: AttachedHtmlFrameHost
  where: string
}

/**
 * Boxes on the page in the frame's own viewport: a picked element where the page last said it sits
 * (`located`, by selector; left off once the page no longer has it), else where it was picked; an
 * area where it was marked.
 */
function viewportAdapter(
  located: ReadonlyMap<string, AppNoteBox | null>,
): AttachmentPointingAdapter {
  return {
    space: 'app-viewport',
    targetOf: (box) => appNoteTargetOfArea(box),
    boxOf: (target: AppNoteTarget) => {
      if (target.kind === 'element') {
        if (!located.has(target.selector)) return target.rect
        return located.get(target.selector) ?? undefined
      }
      return target.kind === 'area' && !target.page ? target.rect : undefined
    },
  }
}

/**
 * An HTML file attached in a chat, in a sandboxed frame from its signed address: no same origin,
 * popups, top navigation or downloads, and the backend's policy decides whether its own scripts
 * run. The frame may follow links; the host takes from it only what an attachment frame may send
 * and hears where it is after each load, so a note made after it left the file is on that page.
 * Pick picks an element, Mark drags an area and Capture crops the page in view. A picked element's
 * note follows the element: the frame's bridge is asked where each sits after every load and once a
 * resize settles.
 */
export default function AttachedHtmlBody({ pointing, url, host, where }: AttachedHtmlBodyProps) {
  const frameRef = useRef<HTMLIFrameElement>(null)
  const [stage, setStage] = useState<HTMLDivElement | null>(null)
  const size = useElementSize(stage)
  const { onFrameEvent, reloadKey } = host
  const send = (message: unknown) => frameRef.current?.contentWindow?.postMessage(message, '*')
  const [loads, setLoads] = useState(0)
  const requests = useMemo(
    () =>
      new AppCaptureRequests((request) =>
        frameRef.current?.contentWindow?.postMessage(request, '*'),
      ),
    [],
  )
  useEffect(() => () => requests.cancel(), [requests])
  const fileNotes = pointing.notes
  const drawn = useMemo(() => attachmentDrawnNotes(fileNotes), [fileNotes])
  const places = useAppPagePlaces({
    requests,
    notes: drawn,
    url,
    mountKey: `${url}:${reloadKey}:${loads}`,
  })
  const relocate = useRef(places.relocate)
  relocate.current = places.relocate
  useEffect(() => {
    if (size) relocate.current()
  }, [size])
  const adapter = useMemo(() => {
    const boxes = new Map(places.marks.map((mark) => [mark.id, mark.box]))
    const located = new Map<string, AppNoteBox | null>()
    for (const note of drawn)
      for (const target of note.targets)
        if (target.kind === 'element') located.set(target.selector, boxes.get(note.id) ?? null)
    return viewportAdapter(located)
  }, [places.marks, drawn])
  const picker = useAppElementPicker({
    active: pointing.mode === 'pick',
    mountKey: `${url}:${reloadKey}`,
    send,
    onPick: (pick) => pointing.startDraft(appNoteTargetOfPick(pick)),
  })
  const receive = useRef(picker.receive)
  receive.current = picker.receive

  useEffect(() => {
    const listen = (event: MessageEvent) => {
      if (!frameRef.current || event.source !== frameRef.current.contentWindow) return
      const message = attachedHtmlFrameMessage(event.data)
      if (!message) return
      if (requests.receive(event.data)) return
      if (receive.current(message.type, message.payload)) return
      onFrameEvent(url, { type: 'message', data: message })
    }
    window.addEventListener('message', listen)
    return () => window.removeEventListener('message', listen)
  }, [url, onFrameEvent, requests])

  return (
    <div ref={setStage} className="relative min-h-0 flex-1 overflow-hidden bg-white">
      <iframe
        key={reloadKey}
        ref={frameRef}
        src={url}
        title={pointing.attachment.title}
        sandbox={ATTACHED_HTML_SANDBOX}
        referrerPolicy="no-referrer"
        onLoad={() => {
          onFrameEvent(url, { type: 'load' })
          picker.sync()
          setLoads((count) => count + 1)
        }}
        className="absolute inset-0 h-full w-full border-0"
      />
      {size ? (
        <AttachmentMarkLayer
          pointing={pointing}
          adapter={adapter}
          shown={{
            drawnWidth: size.w,
            drawnHeight: size.h,
            naturalWidth: size.w,
            naturalHeight: size.h,
          }}
          place={pointing.place}
          where={where}
        />
      ) : null}
    </div>
  )
}
