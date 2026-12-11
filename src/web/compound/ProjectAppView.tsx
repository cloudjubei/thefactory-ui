import {
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
  type ReactNode,
  type Ref,
} from 'react'
import { appNoteTargetLabel, isProjectAppRecordEntriesMessage } from 'thefactory-tools/utils'
import { projectAppRecordRelay } from '../../headless/api/ProjectAppRecordRelay'
import { AppCaptureRequests, type ProjectAppViewHandle } from '../../headless/utils/appCapture'
import { useLiveAppCapture } from '../../headless/hooks/useLiveAppCapture'
export type { ProjectAppViewHandle } from '../../headless/utils/appCapture'
import {
  bridgeMessageName,
  buildBridgeResponse,
  buildNavOpenMessage,
  parseBridgeMessage,
  safeOrigin,
  type BridgeRequest,
} from '../../headless/utils/appBridge'
import { useAppElementPicker } from '../../headless/hooks/useAppElementPicker'
import { useAppPagePlaces } from '../../headless/hooks/useAppPagePlaces'
import {
  appNoteTargetBox,
  appNoteTargetOfArea,
  appNoteTargetOfPick,
} from '../../headless/utils/appNotes'
import {
  APP_NOTE_MIN_MARK_PX,
  APP_POINTING_TEXT,
  NO_APP_NOTES as NO_NOTES,
} from '../../headless/utils/appNotesConstants'
import type { AppNote, AppNoteDraft, AppPagePointing } from '../../headless/utils/appNotesTypes'
import AppPageNotes from './chat/AppPageNotes'
import NoteForAgentPopover from './chat/NoteForAgentPopover'
import { NAV_CHANGED_MESSAGE } from '../../headless/utils/appBridgeConstants'
import type { AppPushChannel } from '../../headless/utils/appPushChannel'
import {
  parseAppDeepLink,
  serializeAppDeepLink,
  shouldPushDeepLink,
  type AppDeepLink,
} from '../../headless/utils/appDeepLink'

export type ProjectAppViewProps = {
  ref?: Ref<ProjectAppViewHandle>
  /**
   * While a chat points at the app: the mode and options from the pointing bar, the notes to number
   * on the page, and where a pick or mark goes once its note is written. The view has no tools.
   */
  pointing?: AppPagePointing
  /** Enable WS live capture for this mounted project's App. */
  projectId?: string
  /** Absolute URL to the project's App view (with the signed `viewToken`). `undefined` while loading. */
  url: string | undefined
  /** Bump to force a remount of the underlying iframe — typically the `key` returned by `useProjectAppView`. */
  remountKey?: number
  /**
   * The App tab's current deep-link ({@link AppDeepLink} from the route query). When it CHANGES while the app
   * stays mounted (a resource-link chip click), it is PUSHED to the running app via `nav.open` — the iframe
   * doesn't remount, so a boot-time `nav.current` pull alone would miss it. A fresh mount/remount does NOT
   * push (the app re-pulls at boot). `undefined`/`null` ⇒ no deep-link.
   */
  deepLink?: AppDeepLink | null
  /** Rendered when `url` is `undefined` (e.g. token still being granted, or project has no preview yet). */
  fallback?: ReactNode
  /**
   * Bridge handler for messages the embedded app posts. Returned value →
   * response `result`; thrown error → response `error`; `undefined` →
   * fire-and-forget. Omit to ignore the bridge.
   */
  onBridgeMessage?: (req: BridgeRequest) => unknown | Promise<unknown>
  /**
   * Host chrome floated over the top-right of the surface, aligned with the
   * app's own tab row (the App tab passes its activity-model chip here). Apps
   * reserve a matching right-side gutter on their tab bar so tabs never slide
   * under it. Only its own children capture pointer events.
   */
  topRightOverlay?: ReactNode
  /** Host→app pushes (`useAppBridgePushes`), each delivered into the running app as it is posted. */
  pushes?: AppPushChannel
  /**
   * The app reported where it is (`overseer:nav.changed {view, params}`). The host mirrors it in its own
   * URL (a replace, never a remount); the deep-link that comes back from that is not pushed to the app
   * as `nav.open`, since the app is already there. Omit to pass the message to `onBridgeMessage`.
   */
  onNavChanged?: (deepLink: AppDeepLink) => void
  className?: string
  style?: CSSProperties
  title?: string
}

/** Web peer for the App-view surface: the project's files in a sandboxed iframe + the App↔Overseer bridge. */
export default function ProjectAppView({
  ref,
  pointing,
  projectId,
  url,
  remountKey = 0,
  fallback,
  onBridgeMessage,
  deepLink,
  topRightOverlay,
  pushes,
  onNavChanged,
  className,
  style,
  title = 'Project app view',
}: ProjectAppViewProps) {
  const iframeRef = useRef<HTMLIFrameElement | null>(null)
  const handlerRef = useRef(onBridgeMessage)
  handlerRef.current = onBridgeMessage
  const navChangedRef = useRef(onNavChanged)
  navChangedRef.current = onNavChanged

  const mode = pointing?.mode ?? 'browse'
  const [draft, setDraft] = useState<AppNoteDraft | null>(null)
  const [drag, setDrag] = useState<{ from: Point; to: Point } | null>(null)
  const anchorRef = useRef<HTMLDivElement | null>(null)
  const markRef = useRef<HTMLDivElement | null>(null)
  useEffect(() => {
    setDraft(null)
    setDrag(null)
  }, [mode])

  const expectedOrigin = url ? safeOrigin(url) : null
  const [loads, setLoads] = useState(0)
  const mountKey = `${url}:${remountKey}`
  const picker = useAppElementPicker({
    active: !!url && mode === 'pick',
    mountKey,
    onPick: (pick) => startDraft({ target: appNoteTargetOfPick(pick) }),
    send: (message) => {
      if (expectedOrigin) iframeRef.current?.contentWindow?.postMessage(message, expectedOrigin)
    },
  })
  const pickerRef = useRef(picker)
  pickerRef.current = picker
  const captureRef = useRef<AppCaptureRequests | null>(null)
  if (!captureRef.current)
    captureRef.current = new AppCaptureRequests((request) => {
      const frame = iframeRef.current
      const origin = frame?.src ? safeOrigin(frame.src) : null
      if (!frame?.contentWindow || !origin) throw new Error('No App view is mounted.')
      frame.contentWindow.postMessage(request, origin)
    })
  useImperativeHandle(ref, () => captureRef.current!, [])
  useLiveAppCapture(url ? projectId : undefined, captureRef)
  useEffect(() => () => captureRef.current?.cancel(), [url, remountKey])

  const places = useAppPagePlaces({
    requests: url && pointing ? captureRef.current : null,
    notes: pointing?.notes ?? NO_NOTES,
    onPage: onApp,
    url,
    mountKey,
  })
  const placesRef = useRef(places)
  placesRef.current = places
  const surfaceRef = useRef<HTMLDivElement | null>(null)
  useEffect(() => {
    const surface = surfaceRef.current
    if (!surface) return
    const observer = new ResizeObserver(() => placesRef.current.relocate())
    observer.observe(surface)
    return () => observer.disconnect()
  }, [url])

  function startDraft(next: AppNoteDraft) {
    setDraft(next)
    placesRef.current.readPage()
  }

  function closeDraft(added: boolean) {
    setDraft(null)
    if (!added || pointing?.options.keepPicking) picker.sync()
  }

  // Host→app deep-link PUSH: when the route's deep-link changes while the iframe stays mounted, notify the
  // running app via `nav.open`. A (re)mount resets the baseline and does NOT push (the app pulls nav.current
  // at boot) — see shouldPushDeepLink.
  const serializedDeepLink = serializeAppDeepLink(deepLink)
  const lastSerializedRef = useRef<string | null>(null)
  const lastRemountRef = useRef(remountKey)
  useEffect(() => {
    if (lastRemountRef.current !== remountKey) {
      lastRemountRef.current = remountKey
      lastSerializedRef.current = null // fresh mount/remount baseline
    }
    const prev = lastSerializedRef.current
    lastSerializedRef.current = serializedDeepLink
    if (!expectedOrigin || !deepLink) return
    if (!shouldPushDeepLink(prev, serializedDeepLink)) return
    iframeRef.current?.contentWindow?.postMessage(buildNavOpenMessage(deepLink), expectedOrigin)
  }, [serializedDeepLink, expectedOrigin, remountKey, deepLink])

  useEffect(() => {
    if (!pushes || !expectedOrigin) return
    return pushes.subscribe((message) =>
      iframeRef.current?.contentWindow?.postMessage(message, expectedOrigin),
    )
  }, [pushes, expectedOrigin])

  useEffect(() => {
    if (!expectedOrigin) return
    return projectAppRecordRelay.attach({
      post: (message) => iframeRef.current?.contentWindow?.postMessage(message, expectedOrigin),
    })
  }, [expectedOrigin, remountKey, loads])

  useEffect(() => {
    if (!expectedOrigin) return
    const onMessage = async (event: MessageEvent) => {
      const iframe = iframeRef.current
      if (!iframe || event.source !== iframe.contentWindow) return
      if (event.origin !== expectedOrigin) return
      if (captureRef.current?.receive(event.data)) return
      const req = parseBridgeMessage(event.data)
      if (!req) return
      if (pickerRef.current.receive(req.type, req.payload)) return
      if (isProjectAppRecordEntriesMessage(req)) {
        projectAppRecordRelay.receive(req.payload)
        return
      }
      const onNav = navChangedRef.current
      if (onNav && bridgeMessageName(req.type) === NAV_CHANGED_MESSAGE) {
        const reported = parseAppDeepLink(req.payload)
        if (reported) {
          // The URL change this causes comes back as the deepLink prop; the app is already there.
          lastSerializedRef.current = serializeAppDeepLink(reported)
          onNav(reported)
        }
        if (req.id !== undefined) {
          iframe.contentWindow?.postMessage(
            buildBridgeResponse(req, { result: { ok: true } }),
            expectedOrigin,
          )
        }
        return
      }
      const handler = handlerRef.current
      if (!handler) return
      try {
        const result = await handler(req)
        if (req.id !== undefined) {
          iframe.contentWindow?.postMessage(buildBridgeResponse(req, { result }), expectedOrigin)
        }
      } catch (err) {
        if (req.id !== undefined) {
          iframe.contentWindow?.postMessage(
            buildBridgeResponse(req, { error: err instanceof Error ? err.message : String(err) }),
            expectedOrigin,
          )
        }
      }
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [expectedOrigin])

  const draftRect = draft ? appNoteTargetBox(draft.target) : null
  const dragBox = drag ? boxBetween(drag.from, drag.to) : null
  const nextNumber = (pointing?.notes.filter((note) => note.author !== 'agent').length ?? 0) + 1

  const overlay = topRightOverlay ? (
    <div className="pointer-events-none absolute right-3 top-2 z-10 *:pointer-events-auto">
      {topRightOverlay}
    </div>
  ) : null

  if (!url) {
    return (
      <div className={className} style={{ position: 'relative', ...style }}>
        {fallback ?? null}
        {overlay}
      </div>
    )
  }
  return (
    <div ref={surfaceRef} className={className} style={{ position: 'relative', ...style }}>
      <iframe
        ref={iframeRef}
        key={remountKey}
        src={url}
        onLoad={() => {
          setLoads((count) => count + 1)
          captureRef.current?.cancel()
          picker.sync()
          places.readPage()
        }}
        sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-downloads"
        style={{ border: 0, width: '100%', height: '100%' }}
        title={title}
      />
      {overlay}
      {pointing && mode !== 'capture' ? (
        <AppPageNotes
          marks={places.marks}
          numbers={pointing.options.numbers}
          {...(pointing.linkedNoteId !== undefined ? { linkedNoteId: pointing.linkedNoteId } : {})}
          {...(pointing.flashNoteId !== undefined ? { flashNoteId: pointing.flashNoteId } : {})}
          {...(pointing.onLinkNote ? { onLinkNote: pointing.onLinkNote } : {})}
        />
      ) : null}
      {mode === 'mark' ? (
        <div
          ref={markRef}
          aria-label={APP_POINTING_TEXT.markSurface}
          className="absolute inset-0 z-20 cursor-crosshair"
          onPointerDown={onMarkStart}
          onPointerMove={(event) => {
            const at = pointOf(event)
            if (drag && at) setDrag({ ...drag, to: at })
          }}
          onPointerUp={onMarkEnd}
          onPointerCancel={() => setDrag(null)}
        >
          {dragBox ? (
            <div
              className="absolute rounded-sm border-2 border-dashed border-(--accent-primary) bg-(--accent-soft-bg)"
              style={{
                left: dragBox.x,
                top: dragBox.y,
                width: dragBox.width,
                height: dragBox.height,
              }}
            />
          ) : null}
        </div>
      ) : null}
      {draft ? (
        <>
          {draftRect ? (
            <div
              className="pointer-events-none absolute z-20 rounded-md border-[3px] border-(--accent-primary) bg-(--accent-soft-bg)"
              style={{
                left: draftRect.x - 2,
                top: draftRect.y - 2,
                width: draftRect.width + 4,
                height: draftRect.height + 4,
              }}
            />
          ) : null}
          <div
            ref={anchorRef}
            className="pointer-events-none absolute h-0 w-0"
            style={{
              left: draftRect?.x ?? 12,
              top: draftRect ? draftRect.y + draftRect.height : 12,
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
            onCancel={() => closeDraft(false)}
            onAdd={(comment) => {
              pointing?.onAddNote?.(draft.target, comment, places.pageName())
              closeDraft(true)
            }}
          />
        </>
      ) : null}
    </div>
  )

  function pointOf(event: { clientX: number; clientY: number }): Point | null {
    const rect = markRef.current?.getBoundingClientRect()
    return rect ? { x: event.clientX - rect.left, y: event.clientY - rect.top } : null
  }

  function onMarkStart(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return
    const at = pointOf(event)
    if (!at) return
    event.currentTarget.setPointerCapture(event.pointerId)
    setDrag({ from: at, to: at })
  }

  function onMarkEnd(event: PointerEvent<HTMLDivElement>) {
    if (!drag) return
    const at = pointOf(event) ?? drag.to
    setDrag(null)
    const box = boxBetween(drag.from, at)
    if (box.width >= APP_NOTE_MIN_MARK_PX && box.height >= APP_NOTE_MIN_MARK_PX)
      startDraft({ target: appNoteTargetOfArea(box) })
  }
}

type Point = { x: number; y: number }

function boxBetween(a: Point, b: Point) {
  return {
    x: Math.min(a.x, b.x),
    y: Math.min(a.y, b.y),
    width: Math.abs(a.x - b.x),
    height: Math.abs(a.y - b.y),
  }
}

const onApp = (note: AppNote) => note.source?.kind !== 'website'
