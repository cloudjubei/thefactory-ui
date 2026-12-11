import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent,
  type PointerEvent,
  type RefObject,
} from 'react'
import { createPortal } from 'react-dom'
import { appNoteTargetLabel } from 'thefactory-tools/utils'
import {
  appNoteRect,
  appNoteTargetBox,
  appNoteTargetOfArea,
  appNoteTargetOfPick,
  appPageMarks,
} from '../../../headless/utils/appNotes'
import { APP_NOTE_MIN_MARK_PX, APP_POINTING_TEXT } from '../../../headless/utils/appNotesConstants'
import type {
  AppNote,
  AppNoteBox,
  AppNoteDraft,
  AppPagePointing,
} from '../../../headless/utils/appNotesTypes'
import { overseerElementSelector } from '../../../headless/utils/reportIssue'
import { REPORT_ISSUE_CHROME_ATTRIBUTE } from '../../../headless/utils/reportIssueConstants'
import { useViewRect } from '../../hooks/useViewRect'
import { overseerPickMarkup } from '../../utils/overseerPick'
import AppPageCaptureLayer from '../chat/AppPageCaptureLayer'
import AppPageNotes from '../chat/AppPageNotes'
import NoteForAgentPopover from '../chat/NoteForAgentPopover'
import { NoteForAgentPopoverHost } from '../chat/noteForAgentPopoverHost'

export type OverseerPointingLayerProps = {
  /** From `useAppPointing`: the mode, options and notes, and where a note goes. */
  pointing: AppPagePointing
  /**
   * The part of Overseer it covers and dims. Picks are made on whatever shows there, Overseer's own
   * dialogs too.
   */
  rootRef: RefObject<HTMLElement | null>
  /** Dim Overseer under it; off while a clip runs, so the clip shows Overseer as it is. */
  dim?: boolean
}

type Point = { x: number; y: number }

const chromeSelector = `[${REPORT_ISSUE_CHROME_ATTRIBUTE}]`

function boxBetween(a: Point, b: Point): AppNoteBox {
  return {
    x: Math.min(a.x, b.x),
    y: Math.min(a.y, b.y),
    width: Math.abs(a.x - b.x),
    height: Math.abs(a.y - b.y),
  }
}

function boxIn(element: Element, root: Element): AppNoteBox {
  const rect = element.getBoundingClientRect()
  const origin = root.getBoundingClientRect()
  return {
    x: rect.left - origin.left,
    y: rect.top - origin.top,
    width: rect.width,
    height: rect.height,
  }
}

/**
 * Pick, Mark and Capture over Overseer itself while an issue is reported: Overseer dims a little;
 * Pick outlines the element under the pointer and a press opens "Note for the agent" on it, Mark
 * drags across an area, Capture crops a picture of the window. Each note keeps a numbered badge
 * where it sits. It is drawn above everything over its part of Overseer, so Overseer's own
 * dialogs are picked too; the report's own bar and pill never are, and a picked element keeps no
 * typed value. In Browse the page is used as normal under the dim. For Capture it does not dim,
 * and its Try again may take the desktop's window.
 */
export default function OverseerPointingLayer({
  pointing,
  rootRef,
  dim = true,
}: OverseerPointingLayerProps) {
  const [layer, setLayer] = useState<HTMLDivElement | null>(null)
  const layerRef = useRef<HTMLDivElement>(null)
  const anchorRef = useRef<HTMLDivElement | null>(null)
  const [hover, setHover] = useState<{ element: Element; box: AppNoteBox } | null>(null)
  const [drag, setDrag] = useState<{ from: Point; to: Point } | null>(null)
  const [draft, setDraft] = useState<AppNoteDraft | null>(null)
  const [, setPlaced] = useState(0)
  const mode = pointing.mode

  useEffect(() => {
    setDraft(null)
    setDrag(null)
    setHover(null)
  }, [mode])

  useLayoutEffect(() => {
    const replace = () => setPlaced((count) => count + 1)
    replace()
    window.addEventListener('scroll', replace, true)
    window.addEventListener('resize', replace)
    return () => {
      window.removeEventListener('scroll', replace, true)
      window.removeEventListener('resize', replace)
    }
  }, [])

  const place = useViewRect(rootRef.current)
  const surface = layerRef.current

  function elementAt(clientX: number, clientY: number): Element | null {
    for (const element of document.elementsFromPoint(clientX, clientY)) {
      if (layer?.contains(element)) continue
      if (element.closest(chromeSelector)) continue
      if (!document.body.contains(element) || element === document.body) continue
      return element
    }
    return null
  }

  const onSurface = (event: { target: EventTarget }) =>
    !!layerRef.current?.contains(event.target as Node)

  function pointOf(event: { clientX: number; clientY: number }): Point | null {
    const rect = layerRef.current?.getBoundingClientRect()
    return rect ? { x: event.clientX - rect.left, y: event.clientY - rect.top } : null
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    if (!onSurface(event)) return
    if (mode === 'mark') {
      const at = pointOf(event)
      if (drag && at) setDrag({ ...drag, to: at })
      return
    }
    if (mode !== 'pick' || draft) return
    const element = elementAt(event.clientX, event.clientY)
    const origin = layerRef.current
    setHover(element && origin ? { element, box: boxIn(element, origin) } : null)
  }

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (mode !== 'mark' || event.button !== 0 || draft || !onSurface(event)) return
    const at = pointOf(event)
    if (!at) return
    event.currentTarget.setPointerCapture(event.pointerId)
    setDrag({ from: at, to: at })
  }

  function onPointerUp(event: PointerEvent<HTMLDivElement>) {
    if (!drag) return
    const at = pointOf(event) ?? drag.to
    setDrag(null)
    const box = boxBetween(drag.from, at)
    if (box.width >= APP_NOTE_MIN_MARK_PX && box.height >= APP_NOTE_MIN_MARK_PX)
      setDraft({ target: appNoteTargetOfArea(box) })
  }

  function onClick(event: MouseEvent<HTMLDivElement>) {
    if (mode !== 'pick' || draft || !onSurface(event)) return
    const element = hover?.element ?? elementAt(event.clientX, event.clientY)
    const origin = layerRef.current
    if (!element || !origin) return
    setHover(null)
    setDraft({
      target: appNoteTargetOfPick({
        selector: overseerElementSelector(element),
        outerHtml: overseerPickMarkup(element),
        rect: boxIn(element, origin),
      }),
    })
  }

  const boxOf = (note: AppNote): AppNoteBox | null => {
    const target = note.targets[0]
    if (target?.kind === 'element' && surface) {
      const element = document.querySelector(target.selector)
      return element ? boxIn(element, surface) : null
    }
    return appNoteRect(note)
  }
  const marks = surface ? appPageMarks(pointing.notes, boxOf) : []
  const draftBox = draft ? appNoteTargetBox(draft.target) : null
  const dragBox = drag ? boxBetween(drag.from, drag.to) : null
  const nextNumber = pointing.notes.filter((note) => note.author !== 'agent').length + 1
  const capturing = mode === 'capture' && !!pointing.capture

  return createPortal(
    <div
      ref={setLayer}
      {...{ [REPORT_ISSUE_CHROME_ATTRIBUTE]: '' }}
      {...(mode === 'capture' ? { 'data-window-capture': '' } : {})}
      data-report-pointing={mode}
      className="pointer-events-none fixed z-[1001]"
      style={
        place
          ? { left: place.x, top: place.y, width: place.width, height: place.height }
          : { inset: 0 }
      }
    >
      <NoteForAgentPopoverHost.Provider value={layer}>
        <div
          ref={layerRef}
          data-report-surface
          aria-label={mode === 'mark' ? APP_POINTING_TEXT.markSurface : undefined}
          className={`absolute inset-0 ${dim && mode !== 'capture' ? 'bg-[rgb(17_24_39/0.18)]' : ''} ${
            mode === 'browse'
              ? 'pointer-events-none'
              : mode === 'capture'
                ? 'pointer-events-auto'
                : 'pointer-events-auto cursor-crosshair'
          }`}
          onPointerMove={onPointerMove}
          onPointerDown={onPointerDown}
          onPointerUp={onPointerUp}
          onPointerCancel={() => setDrag(null)}
          onPointerLeave={() => setHover(null)}
          onClick={onClick}
        >
          {capturing ? null : (
            <AppPageNotes
              marks={marks}
              numbers={pointing.options.numbers}
              {...(pointing.linkedNoteId !== undefined
                ? { linkedNoteId: pointing.linkedNoteId }
                : {})}
              {...(pointing.flashNoteId !== undefined ? { flashNoteId: pointing.flashNoteId } : {})}
              {...(pointing.onLinkNote ? { onLinkNote: pointing.onLinkNote } : {})}
            />
          )}
          {hover && !draft ? (
            <div
              className="pointer-events-none absolute rounded-md border-2 border-(--accent-primary) bg-[color-mix(in_srgb,var(--accent-primary)_8%,transparent)]"
              style={{
                left: hover.box.x - 2,
                top: hover.box.y - 2,
                width: hover.box.width + 4,
                height: hover.box.height + 4,
              }}
            />
          ) : null}
          {dragBox ? (
            <div
              className="pointer-events-none absolute rounded-sm border-2 border-dashed border-(--accent-primary) bg-(--accent-soft-bg)"
              style={{
                left: dragBox.x,
                top: dragBox.y,
                width: dragBox.width,
                height: dragBox.height,
              }}
            />
          ) : null}
          {draft ? (
            <>
              {draftBox ? (
                <div
                  className={`pointer-events-none absolute rounded-md border-[3px] border-(--accent-primary) ${
                    draft.target.kind === 'area' ? 'border-dashed' : ''
                  }`}
                  style={{
                    left: draftBox.x - 2,
                    top: draftBox.y - 2,
                    width: draftBox.width + 4,
                    height: draftBox.height + 4,
                  }}
                />
              ) : null}
              <div
                ref={anchorRef}
                className="pointer-events-none absolute h-0 w-0"
                style={{
                  left: draftBox?.x ?? 12,
                  top: draftBox ? draftBox.y + draftBox.height : 12,
                }}
              />
              <NoteForAgentPopover
                anchorRef={anchorRef}
                align="start"
                title={
                  draft.target.kind === 'area'
                    ? APP_POINTING_TEXT.markTitle(nextNumber)
                    : APP_POINTING_TEXT.pickTitle(nextNumber)
                }
                where={appNoteTargetLabel(draft.target)}
                onCancel={() => setDraft(null)}
                onAdd={(comment) => {
                  pointing.onAddNote?.(draft.target, comment, { title: document.title })
                  setDraft(null)
                }}
              />
            </>
          ) : null}
          {pointing.capture && mode === 'capture' ? (
            <AppPageCaptureLayer capture={pointing.capture} />
          ) : null}
        </div>
      </NoteForAgentPopoverHost.Provider>
    </div>,
    document.body,
  )
}
