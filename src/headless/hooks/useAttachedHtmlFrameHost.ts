import { useCallback, useMemo, useState } from 'react'
import { attachedHtmlFrameStart, nextAttachedHtmlFrame } from '../utils/attachedHtmlFrame'
import type {
  AttachedHtmlFrameEvent,
  AttachedHtmlFrameHost,
  AttachedHtmlFrameState,
} from '../utils/attachedHtmlFrameTypes'

type Held = { frame: AttachedHtmlFrameState | undefined; reloadKey: number }

/**
 * An attached HTML file's frame as the host of its viewer keeps it: what the frame reported, for
 * `useAttachmentPointing`'s `frame` (none until it reports: on the file), and, for the viewer,
 * where it reports and how it loads the file again. A report from another served address starts
 * over from that address. Web and native viewers alike.
 */
export function useAttachedHtmlFrameHost(): {
  frame: AttachedHtmlFrameState | undefined
  host: AttachedHtmlFrameHost
} {
  const [held, setHeld] = useState<Held>({ frame: undefined, reloadKey: 0 })
  const onFrameEvent = useCallback((servedUrl: string, event: AttachedHtmlFrameEvent) => {
    setHeld((now) => {
      const base =
        now.frame?.servedUrl === servedUrl ? now.frame : attachedHtmlFrameStart(servedUrl)
      const frame = nextAttachedHtmlFrame(base, event)
      return frame === now.frame ? now : { ...now, frame }
    })
  }, [])
  const reload = useCallback(() => {
    setHeld((now) => ({ frame: undefined, reloadKey: now.reloadKey + 1 }))
  }, [])
  const host = useMemo(
    () => ({ reloadKey: held.reloadKey, onFrameEvent, reload }),
    [held.reloadKey, onFrameEvent, reload],
  )
  return { frame: held.frame, host }
}
