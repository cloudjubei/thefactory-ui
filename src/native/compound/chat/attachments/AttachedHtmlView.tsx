import { useRef, useState } from 'react'
import { View } from 'react-native'
import { WebView, type WebViewMessageEvent } from 'react-native-webview'
import { ATTACHED_HTML_LOCATION_TYPE } from 'thefactory-tools/constants'
import { useAppElementPicker } from '../../../../headless/hooks/useAppElementPicker'
import { safeOrigin } from '../../../../headless/utils/appBridge'
import { appNoteTargetOfArea, appNoteTargetOfPick } from '../../../../headless/utils/appNotes'
import { attachedHtmlFrameMessage } from '../../../../headless/utils/attachedHtmlFrame'
import AttachmentMarks from './AttachmentMarks'
import type { AttachedHtmlViewProps } from './attachmentViewerTypes'

/**
 * An HTML file attached in a chat, in the app's web view, from its signed address: the backend's
 * policy decides whether the file's own scripts run (Settings), and its bridge only answers
 * pointing. The view takes from the page only the messages an attachment frame may send, and
 * reports where the web view really is after every navigation, so a note made after the page left
 * the file is on that website. Pick picks an element, Mark drags an area, Capture crops the page
 * (the backend takes its picture). Reached through `thefactory-ui/native/AttachedHtmlView`, as it
 * needs the web view's native module.
 */
export default function AttachedHtmlView({
  url,
  reloadKey,
  pointing,
  drawn,
  onFrameEvent,
}: AttachedHtmlViewProps) {
  const web = useRef<WebView | null>(null)
  const [size, setSize] = useState({ width: 0, height: 0 })
  const origin = safeOrigin(url)
  const mode = pointing.mode
  const send = (message: unknown) => {
    if (!web.current || !origin) return
    const json = JSON.stringify(JSON.stringify(message))
    web.current.injectJavaScript(
      `(function(){if(location.origin!==${JSON.stringify(origin)})return;window.dispatchEvent(new MessageEvent('message',{data:${json}}));})();true;`,
    )
  }
  const picker = useAppElementPicker({
    active: mode === 'pick',
    mountKey: `${url}:${reloadKey}`,
    send,
    onPick: (pick) => pointing.startDraft(appNoteTargetOfPick(pick)),
  })
  const onMessage = (event: WebViewMessageEvent) => {
    const message = attachedHtmlFrameMessage(event.nativeEvent.data)
    if (!message) return
    if (picker.receive(message.type, message.payload)) return
    onFrameEvent({ type: 'message', data: message })
  }
  const kind = mode === 'capture' ? 'capture' : undefined
  return (
    <View
      style={{ flex: 1 }}
      onLayout={(event) =>
        setSize({
          width: event.nativeEvent.layout.width,
          height: event.nativeEvent.layout.height,
        })
      }
    >
      <WebView
        key={reloadKey}
        ref={web}
        source={{ uri: url }}
        originWhitelist={['*']}
        javaScriptEnabled
        onMessage={onMessage}
        onNavigationStateChange={(navigation) =>
          onFrameEvent({
            type: 'message',
            data: { type: ATTACHED_HTML_LOCATION_TYPE, payload: { url: navigation.url } },
          })
        }
        onLoadEnd={() => picker.sync()}
        setSupportMultipleWindows={false}
        allowFileAccess={false}
        bounces={false}
        style={{ flex: 1 }}
      />
      <AttachmentMarks
        drawn={drawn}
        boxOf={(target) =>
          target.kind === 'element' || target.kind === 'area' ? target.rect : undefined
        }
        linkedNoteId={pointing.linkedNoteId}
        flashNoteId={pointing.flashNoteId}
        onLinkNote={pointing.onLinkNote}
        draftBox={
          pointing.draft &&
          pointing.draft.target.kind !== 'lines' &&
          pointing.draft.target.kind !== 'moment'
            ? (pointing.draft.target.rect ?? null)
            : null
        }
        drawing={mode === 'mark' || mode === 'capture'}
        onBox={(box) => pointing.startDraft(appNoteTargetOfArea(box), kind)}
        {...(mode === 'capture'
          ? {
              onPress: () =>
                pointing.startDraft(
                  appNoteTargetOfArea({ x: 0, y: 0, width: size.width, height: size.height }),
                  'capture',
                ),
            }
          : {})}
      />
    </View>
  )
}
