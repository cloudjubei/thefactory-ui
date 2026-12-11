import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { PAGE_BESIDE_CHAT_MIN_WIDTH_PX } from '../../../headless/utils/appNotesConstants'
import type { AppPageCapture } from '../../../headless/utils/appNotesTypes'
import AppPageCaptureLayer from './AppPageCaptureLayer'

export type PageBesideChatProps = {
  /** The app or website the chat points at; absent, the chat stands alone. */
  page?: ReactNode
  /** The chat: header, thread and composer (with the pointing bar above it on a wide screen). */
  chat: ReactNode
  /**
   * A phone: the page covers the chat with the bar under it. Narrower than
   * `PAGE_BESIDE_CHAT_MIN_WIDTH_PX` it is a phone whatever the host says.
   */
  compact?: boolean
  /** On a phone, under the page: `AppPointingBar` with `compact`. */
  bar?: ReactNode
  /** On a phone, the chat instead of the page (the bar's Chat button). */
  chatShown?: boolean
  /** Told whether the space is too narrow for the page beside the chat, as it changes. */
  onNarrowChange?: (narrow: boolean) => void
  /** Capture from the pointing bar: its picture is cropped over the page. */
  capture?: AppPageCapture
  /** The page over the whole screen (an attached file's Full screen); the chat stays as it is. */
  fullScreen?: boolean
  className?: string
}

/**
 * A chat with the page it points at. Wide, the page takes the main area and the chat keeps a
 * column; on a phone, or in a space too narrow for both, the page covers the chat with the bar
 * under it until the person goes to the chat. The chat and the page each stay where they are in
 * the tree whatever opens, closes or narrows, so neither is mounted again: the chat keeps its
 * scroll and the page stays loaded while the chat is shown. In full screen (an attached file's
 * Full screen) the page takes the whole screen over everything, the chat kept underneath.
 */
export default function PageBesideChat({
  page,
  chat,
  compact = false,
  bar,
  chatShown = false,
  onNarrowChange,
  capture,
  fullScreen = false,
  className,
}: PageBesideChatProps) {
  const ref = useRef<HTMLDivElement>(null)
  const [narrow, setNarrow] = useState(false)
  const narrowChange = useRef(onNarrowChange)
  narrowChange.current = onNarrowChange
  useLayoutEffect(() => {
    const root = ref.current
    if (!root) return
    const measure = () => {
      const width = root.clientWidth
      const next = width > 0 && width < PAGE_BESIDE_CHAT_MIN_WIDTH_PX
      setNarrow(next)
      narrowChange.current?.(next)
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(root)
    return () => observer.disconnect()
  }, [])
  const phone = compact || narrow
  const full = page != null && fullScreen
  const beside = page != null && !phone && !full
  const over = page != null && phone && !full
  return (
    <div
      ref={ref}
      className={`relative flex h-full min-h-0 w-full flex-1 overflow-hidden bg-(--surface-base) ${className ?? ''}`}
    >
      {page != null ? (
        <div
          {...(over ? { 'data-testid': 'page-over-chat' } : {})}
          {...(full ? { 'data-testid': 'page-full-screen' } : {})}
          aria-hidden={(over && chatShown) || undefined}
          className={
            full
              ? 'fixed inset-0 z-[60] flex flex-col bg-(--surface-base)'
              : over
                ? `absolute inset-0 z-10 flex flex-col bg-(--surface-base) ${chatShown ? 'invisible' : ''}`
                : 'flex min-h-0 min-w-0 flex-1 flex-col bg-(--surface-muted)'
          }
        >
          <div className="relative flex min-h-0 flex-1 flex-col">
            {page}
            {capture ? <AppPageCaptureLayer capture={capture} /> : null}
          </div>
          {over ? bar : null}
        </div>
      ) : null}
      <div
        className={
          beside
            ? 'flex w-[460px] max-w-[45%] shrink-0 flex-col border-l border-(--border-subtle) bg-(--surface-base)'
            : 'flex min-h-0 min-w-0 flex-1 flex-col'
        }
      >
        {chat}
      </div>
    </div>
  )
}
