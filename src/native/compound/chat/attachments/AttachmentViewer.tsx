import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Pressable, Text, View } from 'react-native'
import { appNoteTargetLabel } from 'thefactory-tools/utils'
import type { AttachmentPointing } from '../../../../headless/hooks/useAttachmentPointing'
import {
  useNotesPanelShownNote,
  type UseNotesPanel,
} from '../../../../headless/hooks/useNotesPanel'
import type { AppNote, AppNoteRow } from '../../../../headless/utils/appNotesTypes'
import {
  attachmentPageUri,
  attachmentSizeLabel,
  attachmentWhere,
} from '../../../../headless/utils/attachmentPointing'
import { ATTACHMENT_POINTING_TEXT } from '../../../../headless/utils/attachmentPointingConstants'
import type { AttachmentWhereInput } from '../../../../headless/utils/attachmentPointingTypes'
import type { AttachedHtmlFrameHost } from '../../../../headless/utils/attachedHtmlFrameTypes'
import { FILE_PREVIEW_COPY } from '../../../../headless/utils/filePreviewConstants'
import { agentActivityCaption } from '../../../../headless/utils/remoteBrowserAgent'
import { nativeSpace } from '../../../../tokens/native'
import { useNativeTheme } from '../../../hooks/useNativeTheme'
import { IconClose, IconExternalLink, IconPointer, IconSidebar } from '../../../icons'
import Alert from '../../../primitives/Alert'
import { Button } from '../../../primitives/Button'
import Spinner from '../../../primitives/Spinner'
import { useDesignHost } from '../../design/DesignHostContext'
import FileTypeIcon from '../../files/FileTypeIcon'
import NoteForAgentSheet from '../NoteForAgentSheet'
import type { NativeAttachmentImages } from '../chatNativeTypes'
import AttachmentImageBody from './AttachmentImageBody'
import AttachmentLinesBody from './AttachmentLinesBody'
import AttachmentNotesPanel from './AttachmentNotesPanel'
import AttachmentPagesBody from './AttachmentPagesBody'
import AttachmentPointingDock from './AttachmentPointingDock'
import AttachmentVideoBody from './AttachmentVideoBody'
import type {
  AttachedHtmlViewProps,
  AttachmentDrawnNote,
  AttachmentPageSourceOf,
  AttachmentPagesStart,
  AttachmentPdfWords,
} from './attachmentViewerTypes'
import { useNotesEdgeSwipe } from './useNotesEdgeSwipe'

export interface AttachmentViewerProps {
  pointing: AttachmentPointing
  /** The one notes panel: `useNotesPanel` over the file's notes, or a sent message's opening. */
  panel: UseNotesPanel
  /** Point at it is pressed: the dock's modes are under the file. */
  pointingOn: boolean
  /**
   * Point at it, in the header, and the dock's Close, which stops pointing and keeps the file;
   * left out (a host that does not point), no button anywhere.
   */
  onTogglePointing?: () => void
  onClose: () => void
  /** Chat · notes in the dock: back to the chat and the composer's rows. */
  onShowChat?: () => void
  /** The composer's notes: counted on Chat · N notes, and the person's rows changed in the panel. */
  notes?: readonly AppNote[]
  onChangeNotes?: (notes: AppNote[]) => void
  /** The notes drawn on the file; by default every note on it (a sent note opens only its message's). */
  drawn?: readonly AppNote[]
  /** An HTML file's frame, kept by the host (`useAttachedHtmlFrameHost`). */
  html?: AttachedHtmlFrameHost
  /** The web view an HTML file is shown in (`AttachedHtmlView`); left out, the file is not shown. */
  renderHtml?: (props: AttachedHtmlViewProps) => ReactNode
  /** Where each page of a PDF is drawn from; by default the backend's picture of it. */
  pageSourceOf?: AttachmentPageSourceOf
  /** A text document's text, when the host already has it; otherwise read from its address. */
  text?: string
  /** A video's length when no player says it (scenes). */
  videoDurationSec?: number
  /** Where the notes' pictures are read from. */
  pictureSourceOf?: NativeAttachmentImages['sourceOf']
  /** Pages or Outline: shown at first, as decided; a showcase state may start it hidden. */
  initialSidebarShown?: boolean
  /** How a PDF's tools start, as a showcase state shows them. */
  pagesStart?: AttachmentPagesStart
  /** A PDF's words and outline as the backend read them (`useChatPdfWords`): with them, Find and Outline. */
  pdfWords?: AttachmentPdfWords
  /**
   * Open here in the in-app browser, beside Back to the file once an HTML file's page left the
   * file: that address in the browser beside the chat, where Pick works.
   */
  onOpenHere?: (url: string) => void
}

/**
 * One file attached in a chat, full screen on the phone: its name and size (with that its page left
 * the file), Pages or Outline for a PDF or Markdown, Point at it and Close across the top; the file
 * with its notes drawn; the notes' edge tab (its own column) and panel, and the swipe in from the
 * edge; and, while
 * pointing, the dock with the modes for that kind of file. A pick, mark or capture opens the note
 * box. Point at it never moves the file: it stays where it is and the dock comes and goes.
 */
export default function AttachmentViewer({
  pointing,
  panel,
  pointingOn,
  onTogglePointing,
  onClose,
  onShowChat,
  notes,
  onChangeNotes,
  drawn,
  html,
  renderHtml,
  pageSourceOf,
  text,
  videoDurationSec,
  pictureSourceOf,
  initialSidebarShown = true,
  pagesStart,
  pdfWords,
  onOpenHere,
}: AttachmentViewerProps) {
  const { theme, status } = useNativeTheme()
  const { downloadFile, shareFile } = useDesignHost()
  const attachment = pointing.attachment
  const viewer = attachment.viewer
  const [sidebarShown, setSidebarShown] = useState(initialSidebarShown)
  const [where, setWhere] = useState<AttachmentWhereInput>({})
  const [read, setRead] = useState<
    { url: string; text: string } | { url: string; failed: string } | null
  >(null)
  const media = pointing.media.status === 'ready' ? pointing.media.media : null
  const size = attachmentSizeLabel(pointing.media)
  const url = media?.url
  useNotesPanelShownNote(panel, pointing.flashNoteId)

  useEffect(() => {
    if (viewer !== 'lines' || text !== undefined || !url) return
    let live = true
    fetch(url)
      .then((answer) =>
        answer.ok ? answer.text() : Promise.reject(new Error(FILE_PREVIEW_COPY.errorFallback)),
      )
      .then(
        (body) => live && setRead({ url, text: body }),
        (problem: unknown) =>
          live &&
          setRead({
            url,
            failed: problem instanceof Error ? problem.message : FILE_PREVIEW_COPY.errorFallback,
          }),
      )
    return () => {
      live = false
    }
  }, [viewer, text, url])

  const rows = useMemo(() => {
    const byId = new Map<string, AppNoteRow>()
    for (const row of [...pointing.notes.mine, ...pointing.notes.agent]) byId.set(row.id, row)
    for (const section of panel.view.sections) for (const row of section.rows) byId.set(row.id, row)
    return byId
  }, [pointing.notes.mine, pointing.notes.agent, panel.view.sections])
  const earlier = pointing.notes.earlier
  const earlierIds = useMemo(() => new Set(earlier?.rows.map((row) => row.id)), [earlier])
  const shownNotes = useMemo(
    () => [...(drawn ?? pointing.notes.drawn), ...(drawn ? [] : (earlier?.drawn ?? []))],
    [drawn, pointing.notes.drawn, earlier],
  )
  const fileNotes = useMemo(() => {
    const all = [...rows.values()].filter((row) => !earlierIds.has(row.id))
    return {
      mine: all.filter((row) => !row.agent),
      agent: all.filter((row) => row.agent),
      drawn: shownNotes.filter((note) => !earlierIds.has(note.id)),
      elsewhere: 0,
    }
  }, [rows, shownNotes, earlierIds])
  const marks: AttachmentDrawnNote[] = shownNotes.flatMap((note) => {
    const row = rows.get(note.id)
    if (!row) return []
    const dimmed = earlierIds.has(note.id)
    return [{ note, badge: String(row.number), agent: row.agent, ...(dimmed ? { dimmed } : {}) }]
  })

  const sidebar =
    viewer === 'pages'
      ? ATTACHMENT_POINTING_TEXT.pages
      : attachment.preview === 'markdown'
        ? ATTACHMENT_POINTING_TEXT.outline
        : null
  const activity = agentActivityCaption(pointing.agentActivity)
  const pageOf =
    pageSourceOf ?? ((page: number) => (url ? { uri: attachmentPageUri(url, page) } : undefined))

  const swipe = useNotesEdgeSwipe(
    panel.reveal,
    panel.view.shown === 'hidden' &&
      panel.view.tab.shown &&
      pointing.mode !== 'mark' &&
      pointing.mode !== 'capture',
  )

  const loading = (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
      <Spinner size={20} label={FILE_PREVIEW_COPY.loading} />
    </View>
  )
  const failed = (message: string) => (
    <View style={{ padding: nativeSpace[5] }}>
      <Alert variant="error">{`${FILE_PREVIEW_COPY.errorTitle} · ${message}`}</Alert>
    </View>
  )

  const body = (): ReactNode => {
    if (pointing.media.status === 'loading') return loading
    if (pointing.media.status === 'failed') return failed(pointing.media.error)
    if (!media) return failed(FILE_PREVIEW_COPY.errorFallback)
    if (viewer === 'image')
      return (
        <AttachmentImageBody
          pointing={pointing}
          source={{ uri: media.url }}
          drawn={marks}
          onNaturalSize={(size) => setWhere({ size })}
        />
      )
    if (viewer === 'video')
      return (
        <AttachmentVideoBody
          pointing={pointing}
          uri={media.url}
          drawn={marks}
          notes={fileNotes}
          onPlayhead={(video) => setWhere({ video })}
          {...(videoDurationSec !== undefined ? { durationSec: videoDurationSec } : {})}
        />
      )
    if (viewer === 'pages')
      return (
        <AttachmentPagesBody
          pointing={pointing}
          pages={media.pages ?? []}
          pageSourceOf={pageOf}
          drawn={marks}
          sidebarShown={sidebarShown}
          {...(downloadFile
            ? { onDownload: () => void downloadFile(media.url, attachment.title) }
            : {})}
          {...(shareFile ? { onShare: () => void shareFile(media.url, attachment.title) } : {})}
          onPage={(page) => setWhere({ page: { at: page, of: media.pages?.length ?? 1 } })}
          {...(pagesStart ? { start: pagesStart } : {})}
          {...(pdfWords ? { document: pdfWords } : {})}
          onShowSidebar={() => setSidebarShown(true)}
        />
      )
    if (viewer === 'lines') {
      const held = read?.url === media.url ? read : null
      if (text === undefined && held && 'failed' in held) return failed(held.failed)
      const shown = text ?? (held && 'text' in held ? held.text : undefined)
      return shown === undefined ? (
        loading
      ) : (
        <AttachmentLinesBody
          pointing={pointing}
          text={shown}
          drawn={marks}
          sidebarShown={sidebarShown}
          onWhere={setWhere}
        />
      )
    }
    return renderHtml && html
      ? renderHtml({
          url: media.url,
          reloadKey: html.reloadKey,
          pointing,
          drawn: pointing.left ? [] : marks,
          onFrameEvent: (event) => html.onFrameEvent(media.url, event),
        })
      : null
  }

  const iconButton = {
    width: 36,
    height: 36,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: theme.border.default,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.surface.raised,
  } as const

  return (
    <View style={{ flex: 1, backgroundColor: theme.surface.base }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: nativeSpace[3],
          paddingHorizontal: nativeSpace[4],
          paddingVertical: nativeSpace[3],
          borderBottomWidth: 1,
          borderBottomColor: theme.border.subtle,
          backgroundColor: theme.surface.raised,
        }}
      >
        <FileTypeIcon path={attachment.file} size={18} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: nativeSpace[2] }}>
            <Text
              accessibilityRole="header"
              numberOfLines={1}
              style={{ flexShrink: 1, fontSize: 16, fontWeight: '600', color: theme.text.primary }}
            >
              {attachment.title}
            </Text>
            {size ? (
              <Text
                numberOfLines={1}
                style={{ flexShrink: 0, fontSize: 12, color: theme.text.secondary }}
              >
                {size}
              </Text>
            ) : null}
          </View>
          {pointing.left ? (
            <Text numberOfLines={1} style={{ fontSize: 12, color: status.stuck.softFg }}>
              {pointing.left.phoneCaption}
            </Text>
          ) : null}
        </View>
        {sidebar ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={ATTACHMENT_POINTING_TEXT.sideBar(sidebar)}
            accessibilityState={{ selected: sidebarShown }}
            onPress={() => setSidebarShown(!sidebarShown)}
            style={{
              ...iconButton,
              ...(sidebarShown
                ? { borderColor: theme.accent.primary, backgroundColor: theme.accent.softBg }
                : {}),
            }}
          >
            <IconSidebar
              size={18}
              color={sidebarShown ? theme.accent.primary : theme.text.secondary}
            />
          </Pressable>
        ) : null}
        {onTogglePointing ? (
          <Button
            size="sm"
            variant="secondary"
            pressed={pointingOn}
            accessibilityLabel={ATTACHMENT_POINTING_TEXT.pointAt(attachment.title)}
            onPress={onTogglePointing}
          >
            <IconPointer size={16} color={pointingOn ? theme.accent.primary : theme.text.primary} />
            {ATTACHMENT_POINTING_TEXT.pointAtIt}
          </Button>
        ) : null}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={ATTACHMENT_POINTING_TEXT.close}
          onPress={onClose}
          style={iconButton}
        >
          <IconClose size={18} color={theme.text.secondary} />
        </Pressable>
      </View>
      {pointing.left && html ? (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'flex-end',
            paddingHorizontal: nativeSpace[4],
            paddingVertical: nativeSpace[2],
            borderBottomWidth: 1,
            borderBottomColor: theme.border.subtle,
            backgroundColor: theme.surface.raised,
          }}
        >
          <View style={{ alignItems: 'flex-end', gap: nativeSpace[2] }}>
            <Button size="sm" variant="secondary" onPress={html.reload}>
              {pointing.left.back}
            </Button>
            {pointing.left.openHere && onOpenHere ? (
              <Button
                size="sm"
                variant="secondary"
                onPress={() => onOpenHere(pointing.left!.openHere!.url)}
              >
                <IconExternalLink size={14} color={theme.text.primary} />
                {pointing.left.openHere.label}
              </Button>
            ) : null}
          </View>
        </View>
      ) : null}
      {activity ? (
        <View
          accessibilityLiveRegion="polite"
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: nativeSpace[2],
            paddingHorizontal: nativeSpace[4],
            paddingVertical: nativeSpace[2],
            backgroundColor: status.running.softBg,
          }}
        >
          <View
            style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: status.running.bg }}
          />
          <Text numberOfLines={1} style={{ flex: 1, fontSize: 12, color: status.running.softFg }}>
            {activity}
          </Text>
        </View>
      ) : null}
      <View
        ref={swipe.ref}
        onLayout={swipe.onLayout}
        {...swipe.panHandlers}
        style={{ flex: 1, minHeight: 0, flexDirection: 'row' }}
      >
        <View style={{ flex: 1, minWidth: 0 }}>{body()}</View>
        <AttachmentNotesPanel
          view={panel.view}
          onReveal={panel.reveal}
          onHide={panel.hide}
          onTogglePin={panel.togglePin}
          onSelect={(id) => {
            panel.select(id)
            pointing.onLinkNote(id)
          }}
          onShowNote={(id) => {
            panel.select(id)
            pointing.showNote(id)
            if (panel.view.shown === 'revealed' && !panel.view.pin.shown) panel.hide()
          }}
          {...(notes ? { notes } : {})}
          {...(onChangeNotes ? { onChangeNotes } : {})}
          {...(pictureSourceOf ? { pictureSourceOf } : {})}
        />
      </View>
      {pointingOn ? (
        <AttachmentPointingDock
          pointing={pointing}
          where={pointing.left?.where ?? attachmentWhere(attachment, where)}
          onClose={onTogglePointing ?? onClose}
          noteCount={notes?.length ?? 0}
          {...(onShowChat ? { onShowChat } : {})}
        />
      ) : null}
      <NoteForAgentSheet
        isOpen={!!pointing.draft}
        title={pointing.draft?.title ?? ''}
        where={pointing.draft ? appNoteTargetLabel(pointing.draft.target) : ''}
        onCancel={pointing.cancelDraft}
        onAdd={(comment) => pointing.addNote(comment)}
      />
    </View>
  )
}
