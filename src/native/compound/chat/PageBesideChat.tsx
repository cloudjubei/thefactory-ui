import { useRef, useState, type ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'
import { PAGE_BESIDE_CHAT_MIN_WIDTH_PX } from '../../../headless/utils/appNotesConstants'
import type { AppPageCapture } from '../../../headless/utils/appNotesTypes'
import AppPageCaptureLayer from './AppPageCaptureLayer'
import { useNativeTheme } from '../../hooks/useNativeTheme'

export interface PageBesideChatProps {
  /** The app or website the chat points at; absent, the chat stands alone. */
  page?: ReactNode
  /** The chat: thread and composer. */
  chat: ReactNode
  /**
   * A phone: the page covers the chat with the bar under it. Narrower than
   * `PAGE_BESIDE_CHAT_MIN_WIDTH_PX` it is a phone whatever the host says.
   */
  compact?: boolean
  /** On a phone, under the page: `AppPointingBar` with `compact`. */
  bar?: ReactNode
  /** On a phone, the chat instead of the page. */
  chatShown?: boolean
  /** Told whether the space is too narrow for the page beside the chat, as it changes. */
  onNarrowChange?: (narrow: boolean) => void
  /** Capture from the pointing bar: its picture is cropped over the page. */
  capture?: AppPageCapture
}

/**
 * A chat with the page it points at: beside it on a tablet; on a phone, or anywhere too narrow,
 * the page covers the chat with the bar under it until the person goes to the chat. The chat and
 * the page each keep their place in the tree, so neither is mounted again and the page stays
 * loaded while the chat is shown. Native peer of web's `PageBesideChat`.
 */
export default function PageBesideChat({
  page,
  chat,
  compact = false,
  bar,
  chatShown = false,
  onNarrowChange,
  capture,
}: PageBesideChatProps) {
  const { theme } = useNativeTheme()
  const [narrow, setNarrow] = useState(false)
  const narrowChange = useRef(onNarrowChange)
  narrowChange.current = onNarrowChange
  const phone = compact || narrow
  const beside = page != null && !phone
  const over = page != null && phone
  const hidden = over && chatShown
  return (
    <View
      style={[styles.root, { backgroundColor: theme.surface.base }]}
      onLayout={(event) => {
        const width = event.nativeEvent.layout.width
        const next = width > 0 && width < PAGE_BESIDE_CHAT_MIN_WIDTH_PX
        setNarrow(next)
        narrowChange.current?.(next)
      }}
    >
      {page != null ? (
        <View
          {...(over ? { testID: 'page-over-chat' } : {})}
          pointerEvents={hidden ? 'none' : 'auto'}
          accessibilityElementsHidden={hidden}
          importantForAccessibility={hidden ? 'no-hide-descendants' : 'auto'}
          style={
            over
              ? [
                  StyleSheet.absoluteFill,
                  styles.over,
                  { backgroundColor: theme.surface.base },
                  hidden ? styles.hidden : null,
                ]
              : [styles.page, { backgroundColor: theme.surface.muted }]
          }
        >
          <View style={styles.fill}>
            {page}
            {capture ? <AppPageCaptureLayer capture={capture} /> : null}
          </View>
          {over ? bar : null}
        </View>
      ) : null}
      <View
        style={beside ? [styles.column, { borderLeftColor: theme.border.subtle }] : styles.fill}
      >
        {chat}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1, flexDirection: 'row' },
  fill: { flex: 1, minWidth: 0 },
  page: { flex: 1, minWidth: 0 },
  over: { zIndex: 10 },
  column: { width: 460, maxWidth: '45%', borderLeftWidth: 1 },
  hidden: { opacity: 0 },
})
