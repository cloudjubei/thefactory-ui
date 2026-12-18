import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { AttachmentPointing } from '../../../../headless/hooks/useAttachmentPointing'
import { useNotesPanel, useNotesPanelShownNote } from '../../../../headless/hooks/useNotesPanel'
import type { AppNote } from '../../../../headless/utils/appNotesTypes'
import { attachmentSizeLabel, attachmentWhere } from '../../../../headless/utils/attachmentPointing'
import { ATTACHMENT_POINTING_TEXT } from '../../../../headless/utils/attachmentPointingConstants'
import { FILE_PREVIEW_COPY } from '../../../../headless/utils/filePreviewConstants'
import type { AttachmentWhereInput } from '../../../../headless/utils/attachmentPointingTypes'
import { NOTES_PANEL_START } from '../../../../headless/utils/notesPanelConstants'
import { attachmentNotesPanelNotes } from '../../../../headless/utils/notesPanel'
import { agentActivityCaption } from '../../../../headless/utils/remoteBrowserAgent'
import type { NotesPanelNotes, NotesPanelState } from '../../../../headless/utils/notesPanelTypes'
import { IconClose, IconMaximize, IconMinimize, IconPointer, IconSidebar } from '../../../icons'
import Alert from '../../../primitives/Alert'
import { Button } from '../../../primitives/Button'
import { FileTypeIcon } from '../../files/FileTypeIcon'
import AttachedHtmlBody from './AttachedHtmlBody'
import AttachmentLeftActions from './AttachmentLeftActions'
import AttachmentImageBody from './AttachmentImageBody'
import AttachmentLinesBody from './AttachmentLinesBody'
import AttachmentNotesPanel from './AttachmentNotesPanel'
import { pagePicturesLoader } from '../../files/pagePicturesLoader'
import { usePdfPagesLoader } from '../../files/PdfPagesContext'
import type { PdfPagesLoader, PdfPageViewerStart } from '../../files/pdfPageViewerTypes'
import AttachmentPagesBody from './AttachmentPagesBody'
import AttachmentVideoBody from './AttachmentVideoBody'
import type { AttachedHtmlFrameHost } from '../../../../headless/utils/attachedHtmlFrameTypes'

export type AttachmentViewerProps = {
  pointing: AttachmentPointing
  /** Point at it is pressed: the bar is up and the modes point. */
  pointingOn: boolean
  /** Point at it; left out where the host points at nothing (sign-off): no Point at it. */
  onPointAt?: () => void
  /** The whole screen, or beside the chat. */
  fullScreen: boolean
  /** Full screen ⇄ Beside the chat; left out on a phone, which is always full screen. */
  onToggleFullScreen?: () => void
  onClose: () => void
  /** A phone: no pin, the notes slide over. */
  phone?: boolean
  /** In full screen while pointing: the pointing bar, docked under the header. */
  bar?: ReactNode
  /** The composer's notes, every file's, for the panel's rows. */
  notes: readonly AppNote[]
  onChangeNotes?: (notes: AppNote[]) => void
  getPictureUrl?: (path: string) => Promise<string | null>
  /**
   * How the notes panel opens (a sent note opens it pinned on that message's notes); its selected
   * note flashes once the file is ready.
   */
  panelStart?: NotesPanelState
  /** The panel's rows, when not the file's (a sent message's). */
  panelNotes?: NotesPanelNotes
  /** Told the where line as it changes, for the pointing bar. */
  onWhere?: (where: string) => void
  /** An HTML file's frame host (`useAttachedHtmlFrameHost`), whose `frame` the pointing follows. */
  htmlHost: AttachedHtmlFrameHost
  /**
   * Open here in the in-app browser, once an HTML file's page left the file: on a phone it sits
   * with Back to the file under the header.
   */
  onOpenHere?: (url: string) => void
  /**
   * Loads a PDF for the page viewer; defaults to the app's (`PdfPagesProvider`), else to the
   * backend's page pictures.
   */
  loadPages?: PdfPagesLoader
  /** A text document's words, instead of reading them (showcase scenes). */
  text?: string
  /** Where the PDF viewer's strip starts (showcase scenes). */
  pagesStart?: PdfPageViewerStart
  /** A document's sidebar (Pages, Outline) starts shown, as decided; a scene may start it hidden. */
  initialSidebar?: boolean
}

const HEADER_BUTTON = 'shrink-0'

/**
 * A file attached in the chat, beside it or full screen: its name (and where an HTML file went once
 * it left), the sidebar toggle of a document, Point at it, Full screen ⇄ Beside the chat and Close.
 * Under the header the file in its own viewer (a picture, a video with its control bar, a PDF's
 * pages, a text document's lines or an HTML page), and the one notes panel behind its edge tab,
 * slid over or pinned beside the file. Point at it never moves the viewer: full screen stays full
 * screen, beside stays beside. The host lays it out: beside the chat (`PageBesideChat`), or over
 * the whole screen in full screen and on a phone.
 */
export default function AttachmentViewer({
  pointing,
  pointingOn,
  onPointAt,
  fullScreen,
  onToggleFullScreen,
  onClose,
  phone = false,
  bar,
  notes,
  onChangeNotes,
  getPictureUrl,
  panelStart,
  panelNotes,
  onWhere,
  htmlHost,
  onOpenHere,
  loadPages,
  text,
  pagesStart,
  initialSidebar = true,
}: AttachmentViewerProps) {
  const { attachment, media } = pointing
  const [sidebar, setSidebar] = useState(initialSidebar)
  const appPages = usePdfPagesLoader()
  const pageSizes = media.status === 'ready' ? media.media.pages : undefined
  const size = attachmentSizeLabel(media)
  const pagesLoader = useMemo(
    () => loadPages ?? appPages ?? (pageSizes ? pagePicturesLoader(pageSizes) : null),
    [loadPages, appPages, pageSizes],
  )
  const [where, setWhere] = useState(() => attachmentWhere(attachment, {}))
  const report = useCallback(
    (input: AttachmentWhereInput) => {
      const next = attachmentWhere(attachment, input)
      setWhere(next)
      onWhere?.(next)
    },
    [attachment, onWhere],
  )
  const fileNotes = pointing.notes
  const input = useMemo(
    () => ({ ...attachmentNotesPanelNotes(fileNotes, attachment, panelNotes), phone }),
    [panelNotes, fileNotes, attachment, phone],
  )
  const panel = useNotesPanel(input, panelStart ?? NOTES_PANEL_START)
  useNotesPanelShownNote(panel, pointing.flashNoteId)
  const opened = useRef(panelStart?.selectedNoteId ?? null)
  const showNote = pointing.showNote
  const ready = media.status === 'ready'
  useEffect(() => {
    const id = opened.current
    if (!ready || !id) return
    opened.current = null
    showNote(id)
  }, [ready, showNote])
  const left = pointing.left
  const hasSidebar = attachment.viewer === 'pages' || attachment.preview === 'markdown'
  const sidebarLabel =
    attachment.viewer === 'pages'
      ? ATTACHMENT_POINTING_TEXT.pages
      : ATTACHMENT_POINTING_TEXT.outline
  const full = fullScreen || phone
  const activity = agentActivityCaption(pointing.agentActivity)

  const body = (() => {
    if (media.status === 'loading')
      return (
        <div className="flex flex-1 items-center justify-center text-[13px] text-(--text-muted)">
          {ATTACHMENT_POINTING_TEXT.loading}
        </div>
      )
    if (media.status === 'failed')
      return (
        <div className="p-4">
          <Alert variant="error">{media.error}</Alert>
        </div>
      )
    const url = media.media.url
    switch (attachment.viewer) {
      case 'image':
        return <AttachmentImageBody pointing={pointing} url={url} where={where} onWhere={report} />
      case 'video':
        return <AttachmentVideoBody pointing={pointing} url={url} where={where} onWhere={report} />
      case 'pages':
        return !pagesLoader ? (
          <div className="p-4">
            <Alert variant="error">{FILE_PREVIEW_COPY.errorFallback}</Alert>
          </div>
        ) : (
          <AttachmentPagesBody
            pointing={pointing}
            url={url}
            where={where}
            onWhere={report}
            sidebar={sidebar}
            load={pagesLoader}
            {...(pagesStart ? { start: pagesStart } : {})}
          />
        )
      case 'lines':
        return (
          <AttachmentLinesBody
            pointing={pointing}
            url={url}
            where={where}
            onWhere={report}
            sidebar={sidebar}
            {...(text !== undefined ? { text } : {})}
          />
        )
      case 'webPage':
        return <AttachedHtmlBody pointing={pointing} url={url} host={htmlHost} where={where} />
    }
  })()

  return (
    <section
      aria-label={attachment.title}
      data-attachment-viewer={full ? 'full' : 'beside'}
      className="flex h-full min-h-0 w-full min-w-0 flex-col bg-(--surface-base)"
    >
      <header className="flex shrink-0 items-center gap-2 border-b border-(--border-subtle) bg-(--surface-raised) px-3 py-2">
        <FileTypeIcon name={attachment.title} size={20} />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="flex min-w-0 items-baseline gap-1.5">
            <span
              title={attachment.title}
              className="truncate text-[14px] font-semibold text-(--text-primary)"
            >
              {attachment.title}
            </span>
            {size ? (
              <span className="shrink-0 text-[12px] text-(--text-secondary)">{size}</span>
            ) : null}
          </span>
          {left ? (
            <span className="truncate text-[12px] text-(--status-blocked-soft-fg)">
              {phone ? left.phoneCaption : left.caption}
            </span>
          ) : null}
        </span>
        {hasSidebar && !phone ? (
          <Button
            variant="secondary"
            size="sm"
            pressed={sidebar}
            className={HEADER_BUTTON}
            aria-label={ATTACHMENT_POINTING_TEXT.sideBar(sidebarLabel)}
            title={ATTACHMENT_POINTING_TEXT.sideBar(sidebarLabel)}
            onClick={() => setSidebar(!sidebar)}
          >
            <IconSidebar className="size-4" />
            {sidebarLabel}
          </Button>
        ) : null}
        {onPointAt ? (
          <Button
            variant="secondary"
            size="sm"
            pressed={pointingOn}
            className={HEADER_BUTTON}
            onClick={onPointAt}
          >
            <IconPointer className="size-4" />
            {ATTACHMENT_POINTING_TEXT.pointAtIt}
          </Button>
        ) : null}
        {onToggleFullScreen && !phone ? (
          <Button
            variant="secondary"
            size="icon"
            className={HEADER_BUTTON}
            aria-label={
              fullScreen ? ATTACHMENT_POINTING_TEXT.besideChat : ATTACHMENT_POINTING_TEXT.fullScreen
            }
            title={
              fullScreen ? ATTACHMENT_POINTING_TEXT.besideChat : ATTACHMENT_POINTING_TEXT.fullScreen
            }
            onClick={onToggleFullScreen}
          >
            {fullScreen ? <IconMinimize className="size-4" /> : <IconMaximize className="size-4" />}
          </Button>
        ) : null}
        <Button
          variant="secondary"
          size="icon"
          className={HEADER_BUTTON}
          aria-label={ATTACHMENT_POINTING_TEXT.close}
          title={ATTACHMENT_POINTING_TEXT.close}
          onClick={onClose}
        >
          <IconClose className="size-4" />
        </Button>
      </header>
      {left && phone ? (
        <div className="flex shrink-0 justify-end border-b border-(--border-subtle) bg-(--surface-raised) px-3 py-2">
          <AttachmentLeftActions
            left={left}
            onBackToFile={htmlHost.reload}
            {...(onOpenHere ? { onOpenHere } : {})}
          />
        </div>
      ) : null}
      {full && pointingOn && bar ? bar : null}
      {activity ? (
        <div
          role="status"
          className="flex shrink-0 items-center gap-2 bg-(--status-running-soft-bg) px-3 py-1.5"
        >
          <span aria-hidden className="size-2 shrink-0 rounded-full bg-(--status-running-bg)" />
          <span className="min-w-0 flex-1 truncate text-[12px] text-(--status-running-soft-fg)">
            {activity}
          </span>
        </div>
      ) : null}
      <div className="flex min-h-0 flex-1">
        <div className="relative flex min-h-0 min-w-0 flex-1 flex-col">
          {body}
          <AttachmentNotesPanel
            view={panel.view}
            panel={panel}
            slot="over"
            notes={notes}
            onChangeNotes={onChangeNotes}
            onShowNote={pointing.showNote}
            {...(getPictureUrl ? { getPictureUrl } : {})}
            linkedNoteId={pointing.linkedNoteId}
            onLinkNote={pointing.onLinkNote}
            phone={phone}
          />
        </div>
        <AttachmentNotesPanel
          view={panel.view}
          panel={panel}
          slot="side"
          notes={notes}
          onChangeNotes={onChangeNotes}
          onShowNote={pointing.showNote}
          {...(getPictureUrl ? { getPictureUrl } : {})}
          linkedNoteId={pointing.linkedNoteId}
          onLinkNote={pointing.onLinkNote}
          phone={phone}
        />
      </div>
    </section>
  )
}
