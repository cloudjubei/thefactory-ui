/** What a host knows of an attached HTML file's frame: whether its page is still the file. */
export type AttachedHtmlFrameState = {
  /** The `media-url` address the frame was loaded from. */
  servedUrl: string
  /** The page's last reported address (`overseer:attachment.location`), if any. */
  reported: string | null
  /** A report came since the frame's last `load`. */
  reportedSinceLoad: boolean
  /** The frame loaded a page that sent no report: it went somewhere with no bridge. */
  leftUnreported: boolean
}

/** What the frame did: loaded a page, or posted a message. */
export type AttachedHtmlFrameEvent = { type: 'load' } | { type: 'message'; data: unknown }

/** An HTML file's frame as a viewer's host keeps it: where the frame reports, and the way back. */
export type AttachedHtmlFrameHost = {
  /** Changes to load the file again. */
  reloadKey: number
  /** A load or a message of the frame served from `servedUrl`. */
  onFrameEvent: (servedUrl: string, event: AttachedHtmlFrameEvent) => void
  /** Back to the file: loads it again from its address. */
  reload: () => void
}
