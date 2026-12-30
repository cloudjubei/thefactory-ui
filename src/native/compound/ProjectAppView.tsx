import { useEffect, useImperativeHandle, useRef, useState, type ReactNode, type Ref } from 'react'
import { appNoteTargetLabel } from 'thefactory-tools/utils'
import { AppCaptureRequests, type ProjectAppViewHandle } from '../../headless/utils/appCapture'
import { useLiveAppCapture } from '../../headless/hooks/useLiveAppCapture'
export type { ProjectAppViewHandle } from '../../headless/utils/appCapture'
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native'
import { WebView, type WebViewMessageEvent } from 'react-native-webview'
import {
  bridgeMessageName,
  buildBridgeResponse,
  buildNavOpenMessage,
  parseBridgeMessage,
  readBridgeData,
  safeOrigin,
  type BridgeRequest,
} from '../../headless/utils/appBridge'
import { useAppElementPicker } from '../../headless/hooks/useAppElementPicker'
import {
  appNoteTargetBox,
  appNoteTargetOfArea,
  appNoteTargetOfPick,
} from '../../headless/utils/appNotes'
import { useAppPagePlaces } from '../../headless/hooks/useAppPagePlaces'
import {
  APP_NOTE_MIN_MARK_PX,
  APP_POINTING_TEXT,
  NO_APP_NOTES,
} from '../../headless/utils/appNotesConstants'
import type { AppNote, AppNoteDraft, AppPagePointing } from '../../headless/utils/appNotesTypes'
import { useNativeTheme } from '../hooks/useNativeTheme'
import AppPageNotes from './chat/AppPageNotes'
import NoteForAgentSheet from './chat/NoteForAgentSheet'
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
  /** Bump to force a remount of the underlying WebView — typically the `key` returned by `useProjectAppView`. */
  remountKey?: number
  /**
   * The App tab's current deep-link. When it CHANGES while the WebView stays mounted, it is PUSHED to the
   * running app via `nav.open` (a boot-time `nav.current` pull would miss a change without a remount). A
   * fresh mount/remount does NOT push. `undefined`/`null` ⇒ no deep-link.
   */
  deepLink?: AppDeepLink | null
  /** Rendered when `url` is `undefined` (e.g. token still being granted). */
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
   * under it. `box-none` lets touches outside the chip reach the WebView.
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
  style?: StyleProp<ViewStyle>
}

// Native peer for the App-view surface. Reached only via the dedicated
// `thefactory-ui/native/ProjectAppView` subpath (not the barrel) because the
// `react-native-webview` hard import pulls in a native module.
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
  style,
}: ProjectAppViewProps) {
  const webviewRef = useRef<WebView | null>(null)
  const { theme } = useNativeTheme()
  const mode = pointing?.mode ?? 'browse'
  const [draft, setDraft] = useState<AppNoteDraft | null>(null)
  const draftBox = draft ? appNoteTargetBox(draft.target) : null
  const [drag, setDrag] = useState<{ from: Point; to: Point } | null>(null)
  useEffect(() => {
    setDraft(null)
    setDrag(null)
  }, [mode])
  const mountKey = `${url}:${remountKey}`
  const origin = useRef<string | null>(null)
  origin.current = url ? safeOrigin(url) : null
  const send = (message: unknown) => deliver(webviewRef.current, origin.current, message)
  const picker = useAppElementPicker({
    active: !!url && mode === 'pick',
    mountKey,
    onPick: (pick) => startDraft({ target: appNoteTargetOfPick(pick) }),
    send,
  })
  const captureRef = useRef<AppCaptureRequests | null>(null)
  if (!captureRef.current)
    captureRef.current = new AppCaptureRequests((request) => {
      if (!webviewRef.current) throw new Error('No App view is mounted.')
      send(request)
    })
  useImperativeHandle(ref, () => captureRef.current!, [])
  useLiveAppCapture(url ? projectId : undefined, captureRef)
  useEffect(() => () => captureRef.current?.cancel(), [url, remountKey])

  const places = useAppPagePlaces({
    requests: url && pointing ? captureRef.current : null,
    notes: pointing?.notes ?? NO_APP_NOTES,
    onPage: onApp,
    url,
    mountKey,
  })

  function startDraft(next: AppNoteDraft) {
    setDraft(next)
    places.readPage()
  }

  function closeDraft(added: boolean) {
    setDraft(null)
    if (!added || pointing?.options.keepPicking) picker.sync()
  }

  // Host→app deep-link PUSH (mirror of web ProjectAppView) — see shouldPushDeepLink. Emits via the existing
  // `send` (injects a MessageEvent), so no new native plumbing.
  const serializedDeepLink = serializeAppDeepLink(deepLink)
  const lastSerializedRef = useRef<string | null>(null)
  const lastRemountRef = useRef(remountKey)
  useEffect(() => {
    if (lastRemountRef.current !== remountKey) {
      lastRemountRef.current = remountKey
      lastSerializedRef.current = null
    }
    const prev = lastSerializedRef.current
    lastSerializedRef.current = serializedDeepLink
    if (!url || !deepLink) return
    if (!shouldPushDeepLink(prev, serializedDeepLink)) return
    send(buildNavOpenMessage(deepLink))
  }, [serializedDeepLink, url, remountKey, deepLink])

  useEffect(() => {
    if (!pushes || !url) return
    return pushes.subscribe((message) => send(message))
  }, [pushes, url])

  const handleMessage = async (event: WebViewMessageEvent) => {
    if (!origin.current || safeOrigin(event.nativeEvent.url) !== origin.current) return
    // Read once: a message that hands over files is tens of megabytes.
    const data = readBridgeData(event.nativeEvent.data)
    if (captureRef.current?.receive(data)) return
    const req = parseBridgeMessage(data)
    if (!req) return
    if (picker.receive(req.type, req.payload)) return
    if (onNavChanged && bridgeMessageName(req.type) === NAV_CHANGED_MESSAGE) {
      const reported = parseAppDeepLink(req.payload)
      if (reported) {
        // The route change this causes comes back as the deepLink prop; the app is already there.
        lastSerializedRef.current = serializeAppDeepLink(reported)
        onNavChanged(reported)
      }
      if (req.id !== undefined) {
        send(buildBridgeResponse(req, { result: { ok: true } }))
      }
      return
    }
    if (!onBridgeMessage) return
    try {
      const result = await onBridgeMessage(req)
      if (req.id !== undefined) send(buildBridgeResponse(req, { result }))
    } catch (err) {
      if (req.id !== undefined) {
        send(buildBridgeResponse(req, { error: err instanceof Error ? err.message : String(err) }))
      }
    }
  }

  const nextNumber = (pointing?.notes.filter((note) => note.author !== 'agent').length ?? 0) + 1

  const overlay = topRightOverlay ? (
    <View style={styles.overlay} pointerEvents="box-none">
      {topRightOverlay}
    </View>
  ) : null

  if (!url) {
    return (
      <View style={[styles.container, style]}>
        {fallback ?? null}
        {overlay}
      </View>
    )
  }
  return (
    <View style={[styles.container, style]} onLayout={() => places.relocate()}>
      <WebView
        ref={webviewRef}
        key={remountKey}
        source={{ uri: url }}
        originWhitelist={['*']}
        javaScriptEnabled
        onMessage={handleMessage}
        onLoadStart={() => captureRef.current?.cancel()}
        onLoadEnd={() => {
          picker.sync()
          places.readPage()
        }}
        // Match the fixed-page feel of the web/desktop iframe: no rubber-band
        // overscroll, which would otherwise reveal the WebView backing behind the
        // app's own background.
        bounces={false}
        overScrollMode="never"
        style={styles.fill}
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
        <View
          accessibilityLabel={APP_POINTING_TEXT.markSurface}
          style={styles.cover}
          onStartShouldSetResponder={() => true}
          onMoveShouldSetResponder={() => true}
          onResponderGrant={(event) => {
            const at = { x: event.nativeEvent.locationX, y: event.nativeEvent.locationY }
            setDrag({ from: at, to: at })
          }}
          onResponderMove={(event) => {
            const at = { x: event.nativeEvent.locationX, y: event.nativeEvent.locationY }
            setDrag((current) => (current ? { ...current, to: at } : current))
          }}
          onResponderRelease={(event) => {
            if (!drag) return
            const box = boxBetween(drag.from, {
              x: event.nativeEvent.locationX,
              y: event.nativeEvent.locationY,
            })
            setDrag(null)
            if (box.width >= APP_NOTE_MIN_MARK_PX && box.height >= APP_NOTE_MIN_MARK_PX)
              startDraft({ target: appNoteTargetOfArea(box) })
          }}
        >
          {drag ? (
            <View
              pointerEvents="none"
              style={{
                position: 'absolute',
                ...boxStyle(boxBetween(drag.from, drag.to)),
                borderWidth: 2,
                borderStyle: 'dashed',
                borderColor: theme.accent.primary,
              }}
            />
          ) : null}
        </View>
      ) : null}
      {draftBox ? (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            ...boxStyle(draftBox),
            borderWidth: 3,
            borderRadius: 6,
            borderColor: theme.accent.primary,
          }}
        />
      ) : null}
      <NoteForAgentSheet
        isOpen={!!draft}
        title={
          draft?.target.kind === 'area'
            ? APP_POINTING_TEXT.markTitle(nextNumber)
            : APP_POINTING_TEXT.pickTitle(nextNumber)
        }
        where={draft ? appNoteTargetLabel(draft.target) : ''}
        onCancel={() => closeDraft(false)}
        onAdd={(comment) => {
          if (draft) pointing?.onAddNote?.(draft.target, comment, places.pageName())
          closeDraft(true)
        }}
      />
    </View>
  )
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

function boxStyle(box: { x: number; y: number; width: number; height: number }) {
  return { left: box.x, top: box.y, width: box.width, height: box.height }
}

const onApp = (note: AppNote) => note.source?.kind !== 'website'

const styles = StyleSheet.create({
  cover: { position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, zIndex: 20 },
  container: { flex: 1, position: 'relative' },
  fill: { flex: 1 },
  overlay: { position: 'absolute', top: 8, right: 12, zIndex: 10 },
})

/**
 * Deliver a message into the WebView as a `message` event the app listens for, only while the page
 * shown is on the app's own origin, as the web view posts to its frame's origin alone.
 */
function deliver(webview: WebView | null, origin: string | null, message: unknown): void {
  if (!webview || !origin) return
  const json = JSON.stringify(JSON.stringify(message))
  webview.injectJavaScript(
    `(function(){if(location.origin!==${JSON.stringify(origin)})return;window.dispatchEvent(new MessageEvent('message',{data:${json}}));})();true;`,
  )
}
