import { ATTACHED_HTML_LOCATION_TYPE } from 'thefactory-tools/constants'
import { appNoteOnServedFile, isAttachedHtmlFrameMessage } from 'thefactory-tools/utils'
import type { AppNoteAttachmentSource, AppNoteSource } from './appNotesTypes'
import type { AttachedHtmlFrameEvent, AttachedHtmlFrameState } from './attachedHtmlFrameTypes'

/** A frame just loaded from the file's signed address: on the file. */
export function attachedHtmlFrameStart(servedUrl: string): AttachedHtmlFrameState {
  return { servedUrl, reported: null, reportedSinceLoad: false, leftUnreported: false }
}

/** The message an attached file's frame may post, or undefined for anything a host must drop. */
export function attachedHtmlFrameMessage(
  data: unknown,
): { type: string; payload?: unknown } | undefined {
  if (!isAttachedHtmlFrameMessage(data)) return undefined
  const parsed = typeof data === 'string' ? (JSON.parse(data) as unknown) : data
  return parsed as { type: string; payload?: unknown }
}

function reportedUrl(data: unknown): string | undefined {
  const message = attachedHtmlFrameMessage(data)
  if (message?.type !== ATTACHED_HTML_LOCATION_TYPE) return undefined
  const url = (message.payload as { url?: unknown } | undefined)?.url
  return typeof url === 'string' ? url : undefined
}

/**
 * The frame's state after it loaded a page or posted a message. Only `attachment.location` reports
 * count, and only from a message `isAttachedHtmlFrameMessage` lets through; a load with no report
 * since the one before means the page went somewhere with no bridge. Pure.
 */
export function nextAttachedHtmlFrame(
  state: AttachedHtmlFrameState,
  event: AttachedHtmlFrameEvent,
): AttachedHtmlFrameState {
  if (event.type === 'load')
    return { ...state, reportedSinceLoad: false, leftUnreported: !state.reportedSinceLoad }
  const url = reportedUrl(event.data)
  if (url === undefined) return state
  return { ...state, reported: url, reportedSinceLoad: true, leftUnreported: false }
}

/**
 * Whether the frame still shows the file: no load went unreported, and the last report is the
 * served address (a `#` or a script's own query field keeps it on the file). The report is the
 * page's word, never proof: it only decides what a person's own note is on.
 */
export function attachedHtmlOnFile(state: AttachedHtmlFrameState): boolean {
  if (state.leftUnreported) return false
  return state.reported === null || appNoteOnServedFile(state.reported, state.servedUrl)
}

/**
 * What a note made in the frame now is on: the file while the page is still it, else the website
 * it went to, with its address when the page reported one.
 */
export function attachedHtmlNoteSource(
  state: AttachedHtmlFrameState,
  file: AppNoteAttachmentSource,
): AppNoteSource {
  if (attachedHtmlOnFile(state)) return file
  return state.leftUnreported || !state.reported
    ? { kind: 'website' }
    : { kind: 'website', url: state.reported }
}
