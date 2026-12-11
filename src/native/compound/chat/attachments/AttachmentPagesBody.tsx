import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Image, Pressable, ScrollView, Text, TextInput, View } from 'react-native'
import type { AttachmentPointing } from '../../../../headless/hooks/useAttachmentPointing'
import {
  attachmentNoteTicks,
  attachmentPageNoteCounts,
} from '../../../../headless/utils/attachmentPointing'
import { ATTACHMENT_POINTING_TEXT } from '../../../../headless/utils/attachmentPointingConstants'
import type { PageRotation } from '../../../../headless/utils/attachmentPointingTypes'
import {
  pdfFitWidthScale,
  pdfNextRotation,
  pdfPageAtScroll,
  pdfPageWithin,
  pdfZoomStep,
} from '../../../../headless/utils/pdfDocument'
import { PDF_VIEWER_TEXT } from '../../../../headless/utils/pdfDocumentConstants'
import type {
  PdfFindMatch,
  PdfOutlineEntry,
  PdfPageSize,
} from '../../../../headless/utils/pdfDocumentTypes'
import { nativeRadii, nativeSpace } from '../../../../tokens/native'
import { useNativeTheme } from '../../../hooks/useNativeTheme'
import {
  IconChevronLeft,
  IconChevronRight,
  IconClose,
  IconDotsVertical,
  IconDownload,
  IconList,
  IconRotate,
  IconSearch,
  IconShare,
  IconZoomIn,
  IconZoomOut,
} from '../../../icons'
import AttachmentPointedMedia from './AttachmentPointedMedia'
import {
  ATTACHMENT_FIND_MATCH,
  ATTACHMENT_OUTLINE_INDENT,
  ATTACHMENT_PAGE_GAP,
  ATTACHMENT_PAGE_THUMB,
  ATTACHMENT_TICK_WIDTH,
  ATTACHMENT_VIEWER_GUTTER,
} from './attachmentViewerConstants'
import type {
  AttachmentDrawnNote,
  AttachmentPageSourceOf,
  AttachmentPagesStart,
  AttachmentPdfWords,
} from './attachmentViewerTypes'
import { attachmentTickLabel, attachmentTurnedSize } from './attachmentViewerUtils'

export interface AttachmentPagesBodyProps {
  pointing: AttachmentPointing
  /** Each page's size in points, as the backend measured it. */
  pages: readonly PdfPageSize[]
  pageSourceOf: AttachmentPageSourceOf
  drawn: readonly AttachmentDrawnNote[]
  /** The Pages strip: shown at first. */
  sidebarShown: boolean
  /** Saves the file where the person picks; left out, no Download. */
  onDownload?: () => void
  /** Hands the file to the phone's share sheet, where it prints; left out, no Print or share. */
  onShare?: () => void
  /** The page in view, for the bar's where line. */
  onPage?: (page: number) => void
  /** The PDF's words and outline, where the host reads them: with them, Find and Outline. */
  document?: AttachmentPdfWords
  /** Outline from the tools menu: the viewer shows its sidebar, on the Outline. */
  onShowSidebar?: () => void
  /** Where the tools start: the decided defaults otherwise. */
  start?: AttachmentPagesStart
}

function ToolButton({
  label,
  onPress,
  pressed,
  children,
}: {
  label: string
  onPress: () => void
  pressed?: boolean
  children: ReactNode
}) {
  const { theme } = useNativeTheme()
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      {...(pressed !== undefined ? { accessibilityState: { selected: pressed } } : {})}
      onPress={onPress}
      hitSlop={4}
      style={{
        width: 32,
        height: 32,
        borderRadius: nativeRadii[2],
        alignItems: 'center',
        justifyContent: 'center',
        ...(pressed ? { backgroundColor: theme.accent.softBg } : {}),
      }}
    >
      {children}
    </Pressable>
  )
}

function MenuItem({
  label,
  onPress,
  children,
}: {
  label: string
  onPress: () => void
  children: ReactNode
}) {
  const { theme } = useNativeTheme()
  return (
    <Pressable
      accessibilityRole="menuitem"
      accessibilityLabel={label}
      onPress={onPress}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: nativeSpace[3],
        paddingHorizontal: nativeSpace[4],
        paddingVertical: nativeSpace[3],
      }}
    >
      {children}
      <Text style={{ fontSize: 14, color: theme.text.primary }}>{label}</Text>
    </Pressable>
  )
}

/**
 * A paged document (a PDF) as a column of pages drawn from the backend's pictures, with the page
 * viewer's tools fitted to a phone: zoom and the page box in the strip; Find (where the host reads
 * the PDF's words; matches counted, drawn on the pages and stepped back and forth), Outline (where
 * the PDF has one), Rotate, Print or share and Download behind the tools button; the sidebar's Pages strip with each page's note count, and
 * the PDF's own Outline beside it when it has one; the notes drawn in points on their pages, and
 * their ticks by the scrollbar. Mark drags an area on a page; Capture crops a page, or takes all of
 * it with a press.
 */
export default function AttachmentPagesBody({
  pointing,
  pages,
  pageSourceOf,
  drawn,
  sidebarShown,
  onDownload,
  onShare,
  onPage,
  document,
  onShowSidebar,
  start = {},
}: AttachmentPagesBodyProps) {
  const { theme, status } = useNativeTheme()
  const scroll = useRef<ScrollView | null>(null)
  const [room, setRoom] = useState({ width: 0, height: 0 })
  const [zoom, setZoom] = useState(start.zoom ?? 1)
  const [rotation, setRotation] = useState<PageRotation>(start.rotation ?? 0)
  const [current, setCurrent] = useState(pointing.place.page ?? 1)
  const currentRef = useRef(current)
  currentRef.current = current
  const [typed, setTyped] = useState<string | null>(null)
  const [tools, setTools] = useState(start.tools ?? false)
  const [finding, setFinding] = useState(start.find !== undefined)
  const [query, setQuery] = useState(start.find ?? '')
  const [matches, setMatches] = useState<PdfFindMatch[]>([])
  const [matchAt, setMatchAt] = useState(0)
  const [outline, setOutline] = useState<PdfOutlineEntry[]>([])
  const [tab, setTab] = useState<'pages' | 'outline'>(start.outline ? 'outline' : 'pages')
  const seeking = useRef(false)

  const width = room.width - ATTACHMENT_VIEWER_GUTTER * 2 - ATTACHMENT_TICK_WIDTH
  const laid = useMemo(() => {
    let top = ATTACHMENT_PAGE_GAP
    return pages.map((size) => {
      const turned = attachmentTurnedSize(size, rotation)
      const scale = pdfFitWidthScale(turned.width, width) * zoom
      const drawnWidth = turned.width * scale
      const drawnHeight = turned.height * scale
      const at = { top, drawnWidth, drawnHeight, scale, size }
      top += drawnHeight + ATTACHMENT_PAGE_GAP
      return at
    })
  }, [pages, rotation, width, zoom])
  const total = laid.length ? laid.at(-1)!.top + laid.at(-1)!.drawnHeight : 0

  const goTo = (page: number) => {
    const at = laid[pdfPageWithin(page, pages.length) - 1]
    if (at) scroll.current?.scrollTo({ y: at.top - ATTACHMENT_PAGE_GAP, animated: true })
  }

  useEffect(() => {
    if (!document) return
    let live = true
    document.outline().then(
      (entries) => live && setOutline(entries),
      () => {},
    )
    return () => {
      live = false
    }
  }, [document])

  const sought = finding ? query : ''
  useEffect(() => {
    if (!document) return
    let live = true
    document.find(sought).then(
      (found) => {
        if (!live) return
        setMatches(found)
        setMatchAt(0)
        seeking.current = found.length > 0
      },
      () => {},
    )
    return () => {
      live = false
    }
  }, [document, sought])

  const stepMatch = (by: 1 | -1) => {
    if (!matches.length) return
    const next = (matchAt + by + matches.length) % matches.length
    setMatchAt(next)
    goTo(matches[next]!.page)
  }
  const currentMatch = matches[matchAt]

  const wanted = pointing.place.page
  const laidOut = width > 0 && laid.length > 0
  const opened = useRef(false)
  useEffect(() => {
    if (!laidOut) return
    if (!opened.current) {
      opened.current = true
      const at = laid[currentRef.current - 1]
      if (currentRef.current > 1 && at)
        scroll.current?.scrollTo({ y: at.top - ATTACHMENT_PAGE_GAP, animated: false })
      return
    }
    if (wanted !== undefined && wanted !== currentRef.current) goTo(wanted)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wanted, laid, laidOut])

  useEffect(() => {
    if (!laidOut || !seeking.current || !matches[0]) return
    seeking.current = false
    goTo(matches[0].page)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [matches, laidOut])

  useEffect(() => {
    onPage?.(current)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current])

  const counts = attachmentPageNoteCounts(
    drawn.map((one) => one.note),
    pages.length,
  )
  const ticks = attachmentNoteTicks(
    drawn.map((one) => one.note),
    { pageHeights: pages.map((size) => size.height) },
  )
  const divider = <View style={{ width: 1, height: 18, backgroundColor: theme.border.default }} />
  const muted = theme.text.secondary

  const shownTab = tab === 'outline' && outline.length ? 'outline' : 'pages'
  const pagesStrip = (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{
        gap: nativeSpace[3],
        paddingHorizontal: nativeSpace[4],
        paddingTop: 8,
      }}
    >
      {counts.map((count) => {
        const on = count.page === current
        const thumb = pageSourceOf(count.page)
        const notes = count.mine + count.agent
        return (
          <Pressable
            key={count.page}
            accessibilityRole="button"
            accessibilityLabel={
              notes
                ? `${PDF_VIEWER_TEXT.pageLabel(count.page)} · ${PDF_VIEWER_TEXT.noteCount(notes)}`
                : PDF_VIEWER_TEXT.pageLabel(count.page)
            }
            accessibilityState={{ selected: on }}
            onPress={() => goTo(count.page)}
            style={{
              ...ATTACHMENT_PAGE_THUMB,
              borderWidth: on ? 2 : 1,
              borderColor: on ? theme.accent.primary : theme.border.default,
              backgroundColor: '#ffffff',
            }}
          >
            {thumb ? (
              <Image
                source={thumb}
                resizeMode="contain"
                style={{ width: '100%', height: '100%' }}
              />
            ) : null}
            {notes ? (
              <View
                style={{
                  position: 'absolute',
                  right: -8,
                  top: -8,
                  minWidth: 18,
                  height: 18,
                  borderRadius: 9,
                  paddingHorizontal: 4,
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderWidth: 2,
                  borderColor: '#ffffff',
                  backgroundColor: count.mine ? theme.accent.primary : status.running.bg,
                }}
              >
                <Text style={{ fontSize: 10, fontWeight: '600', color: '#ffffff' }}>{notes}</Text>
              </View>
            ) : null}
          </Pressable>
        )
      })}
    </ScrollView>
  )
  const outlineList = (
    <ScrollView style={{ maxHeight: 160 }} contentContainerStyle={{ paddingHorizontal: 8 }}>
      {outline.map((entry, index) => (
        <Pressable
          key={`${index}-${entry.title}`}
          accessibilityRole="button"
          accessibilityLabel={entry.title}
          disabled={entry.page === null}
          onPress={() => entry.page !== null && goTo(entry.page)}
          style={{
            paddingVertical: 6,
            paddingRight: 8,
            paddingLeft: 8 + (entry.level - 1) * ATTACHMENT_OUTLINE_INDENT,
          }}
        >
          <Text numberOfLines={1} style={{ fontSize: 13, color: theme.text.secondary }}>
            {entry.title}
          </Text>
        </Pressable>
      ))}
    </ScrollView>
  )
  const menu = (
    <View
      accessibilityRole="menu"
      style={{
        position: 'absolute',
        top: 44,
        right: nativeSpace[4],
        zIndex: 2,
        minWidth: 180,
        paddingVertical: nativeSpace[2],
        borderRadius: nativeRadii[3],
        borderWidth: 1,
        borderColor: theme.border.default,
        backgroundColor: theme.surface.raised,
        shadowColor: '#000000',
        shadowOpacity: 0.15,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 4 },
        elevation: 6,
      }}
    >
      {document ? (
        <MenuItem
          label={PDF_VIEWER_TEXT.find}
          onPress={() => {
            setFinding(true)
            setTools(false)
          }}
        >
          <IconSearch size={16} color={muted} />
        </MenuItem>
      ) : null}
      {outline.length ? (
        <MenuItem
          label={PDF_VIEWER_TEXT.outline}
          onPress={() => {
            setTab('outline')
            onShowSidebar?.()
            setTools(false)
          }}
        >
          <IconList size={16} color={muted} />
        </MenuItem>
      ) : null}
      <MenuItem
        label={PDF_VIEWER_TEXT.rotate}
        onPress={() => {
          setRotation(pdfNextRotation(rotation))
          setTools(false)
        }}
      >
        <IconRotate size={16} color={muted} />
      </MenuItem>
      {onShare ? (
        <MenuItem
          label={ATTACHMENT_POINTING_TEXT.printOrShare}
          onPress={() => {
            setTools(false)
            onShare()
          }}
        >
          <IconShare size={16} color={muted} />
        </MenuItem>
      ) : null}
      {onDownload ? (
        <MenuItem
          label={PDF_VIEWER_TEXT.download}
          onPress={() => {
            setTools(false)
            onDownload()
          }}
        >
          <IconDownload size={16} color={muted} />
        </MenuItem>
      ) : null}
    </View>
  )

  return (
    <View style={{ flex: 1, backgroundColor: theme.surface.muted }}>
      <View
        accessibilityRole="toolbar"
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: nativeSpace[1],
          paddingHorizontal: nativeSpace[3],
          paddingVertical: 6,
          borderBottomWidth: 1,
          borderBottomColor: theme.border.subtle,
          backgroundColor: theme.surface.raised,
        }}
      >
        <ToolButton label={PDF_VIEWER_TEXT.zoomOut} onPress={() => setZoom(pdfZoomStep(zoom, -1))}>
          <IconZoomOut size={16} color={muted} />
        </ToolButton>
        <Text style={{ width: 40, textAlign: 'center', fontSize: 12, color: muted }}>
          {PDF_VIEWER_TEXT.zoomPercent(zoom)}
        </Text>
        <ToolButton label={PDF_VIEWER_TEXT.zoomIn} onPress={() => setZoom(pdfZoomStep(zoom, 1))}>
          <IconZoomIn size={16} color={muted} />
        </ToolButton>
        {divider}
        <TextInput
          accessibilityLabel={PDF_VIEWER_TEXT.page}
          keyboardType="number-pad"
          value={typed ?? String(current)}
          onChangeText={setTyped}
          onSubmitEditing={() => {
            if (typed !== null) goTo(pdfPageWithin(Number(typed), pages.length))
            setTyped(null)
          }}
          onBlur={() => setTyped(null)}
          style={{
            width: 36,
            height: 26,
            marginLeft: nativeSpace[1],
            padding: 0,
            textAlign: 'center',
            fontSize: 12,
            color: theme.text.primary,
            borderWidth: 1,
            borderColor: theme.border.default,
            borderRadius: nativeRadii[2],
            backgroundColor: theme.surface.base,
          }}
        />
        <Text style={{ fontSize: 12, color: muted }}>{PDF_VIEWER_TEXT.ofPages(pages.length)}</Text>
        <View style={{ flex: 1 }} />
        <ToolButton label={PDF_VIEWER_TEXT.tools} pressed={tools} onPress={() => setTools(!tools)}>
          <IconDotsVertical size={16} color={tools ? theme.accent.primary : muted} />
        </ToolButton>
      </View>
      {tools ? menu : null}

      {document && finding ? (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: nativeSpace[2],
            paddingHorizontal: nativeSpace[4],
            paddingVertical: 6,
            borderBottomWidth: 1,
            borderBottomColor: theme.border.subtle,
            backgroundColor: theme.surface.raised,
          }}
        >
          <IconSearch size={14} color={theme.text.muted} />
          <TextInput
            accessibilityLabel={PDF_VIEWER_TEXT.find}
            placeholder={PDF_VIEWER_TEXT.find}
            placeholderTextColor={theme.text.muted}
            returnKeyType="search"
            submitBehavior="submit"
            blurOnSubmit={false}
            autoFocus={start.find === undefined}
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={() => stepMatch(1)}
            style={{ flex: 1, height: 28, padding: 0, fontSize: 13, color: theme.text.primary }}
          />
          {query.trim() ? (
            <Text style={{ fontSize: 12, color: theme.text.muted, fontVariant: ['tabular-nums'] }}>
              {PDF_VIEWER_TEXT.findCount(matches.length ? matchAt + 1 : 0, matches.length)}
            </Text>
          ) : null}
          <ToolButton label={PDF_VIEWER_TEXT.previousMatch} onPress={() => stepMatch(-1)}>
            <IconChevronLeft size={16} color={muted} />
          </ToolButton>
          <ToolButton label={PDF_VIEWER_TEXT.nextMatch} onPress={() => stepMatch(1)}>
            <IconChevronRight size={16} color={muted} />
          </ToolButton>
          <ToolButton
            label={PDF_VIEWER_TEXT.closeFind}
            onPress={() => {
              setFinding(false)
              setQuery('')
            }}
          >
            <IconClose size={16} color={muted} />
          </ToolButton>
        </View>
      ) : null}

      {sidebarShown ? (
        <View
          style={{
            gap: nativeSpace[2],
            paddingVertical: nativeSpace[3],
            borderBottomWidth: 1,
            borderBottomColor: theme.border.subtle,
            backgroundColor: theme.surface.raised,
          }}
        >
          {outline.length ? (
            <View
              style={{
                flexDirection: 'row',
                alignSelf: 'flex-start',
                marginHorizontal: nativeSpace[4],
                padding: 2,
                borderRadius: 999,
                backgroundColor: theme.surface.muted,
              }}
            >
              {(['pages', 'outline'] as const).map((value) => (
                <Pressable
                  key={value}
                  accessibilityRole="button"
                  accessibilityState={{ selected: shownTab === value }}
                  onPress={() => setTab(value)}
                  style={{
                    paddingHorizontal: 10,
                    paddingVertical: 3,
                    borderRadius: 999,
                    backgroundColor: shownTab === value ? theme.accent.primary : 'transparent',
                  }}
                >
                  <Text
                    style={{
                      fontSize: 12,
                      color: shownTab === value ? theme.text.onAccent : theme.text.secondary,
                    }}
                  >
                    {value === 'pages' ? PDF_VIEWER_TEXT.pages : PDF_VIEWER_TEXT.outline}
                  </Text>
                </Pressable>
              ))}
            </View>
          ) : null}
          {shownTab === 'outline' ? outlineList : pagesStrip}
        </View>
      ) : null}

      <View
        style={{ flex: 1 }}
        onLayout={(event) =>
          setRoom({
            width: event.nativeEvent.layout.width,
            height: event.nativeEvent.layout.height,
          })
        }
      >
        <ScrollView
          ref={scroll}
          scrollEventThrottle={64}
          onScroll={(event) => {
            const page = pdfPageAtScroll(
              laid.map((at) => at.top),
              event.nativeEvent.contentOffset.y,
              room.height,
            )
            if (page === currentRef.current) return
            setCurrent(page)
            pointing.setPlace({ ...pointing.place, page })
          }}
        >
          <ScrollView horizontal scrollEnabled={zoom > 1} showsHorizontalScrollIndicator={zoom > 1}>
            <View
              style={{
                width: Math.max(
                  room.width - ATTACHMENT_TICK_WIDTH,
                  ...laid.map((at) => at.drawnWidth),
                ),
                alignItems: 'center',
                gap: ATTACHMENT_PAGE_GAP,
                paddingVertical: ATTACHMENT_PAGE_GAP,
              }}
            >
              {laid.map((at, index) => {
                const page = index + 1
                const source = pageSourceOf(page)
                const upright = rotation === 0 || rotation === 180
                const imageWidth = upright ? at.drawnWidth : at.drawnHeight
                const imageHeight = upright ? at.drawnHeight : at.drawnWidth
                const found = matches.filter((match) => match.page === page)
                return (
                  <View
                    key={page}
                    accessibilityLabel={PDF_VIEWER_TEXT.pageLabel(page)}
                    style={{
                      backgroundColor: '#ffffff',
                      borderWidth: 1,
                      borderColor: theme.border.subtle,
                    }}
                  >
                    <AttachmentPointedMedia
                      pointing={pointing}
                      drawn={drawn}
                      shown={{
                        drawnWidth: at.drawnWidth,
                        drawnHeight: at.drawnHeight,
                        naturalWidth: at.size.width,
                        naturalHeight: at.size.height,
                        rotation,
                      }}
                      place={{ ...pointing.place, page }}
                      wholeOnPress={pointing.mode === 'capture'}
                    >
                      {source ? (
                        <Image
                          source={source}
                          resizeMode="stretch"
                          style={{
                            position: 'absolute',
                            left: (at.drawnWidth - imageWidth) / 2,
                            top: (at.drawnHeight - imageHeight) / 2,
                            width: imageWidth,
                            height: imageHeight,
                            transform: [{ rotate: `${rotation}deg` }],
                          }}
                        />
                      ) : null}
                      {found.length ? (
                        <View
                          pointerEvents="none"
                          style={{
                            position: 'absolute',
                            left: (at.drawnWidth - imageWidth) / 2,
                            top: (at.drawnHeight - imageHeight) / 2,
                            width: imageWidth,
                            height: imageHeight,
                            transform: [{ rotate: `${rotation}deg` }],
                          }}
                        >
                          {found.flatMap((match) =>
                            match.boxes.map((box, index) => (
                              <View
                                key={`${match.index}-${index}`}
                                testID={
                                  match === currentMatch ? 'find-match-current' : 'find-match'
                                }
                                style={{
                                  position: 'absolute',
                                  left: box.x * at.scale,
                                  top: box.y * at.scale,
                                  width: box.width * at.scale,
                                  height: box.height * at.scale,
                                  borderRadius: 2,
                                  backgroundColor:
                                    match === currentMatch
                                      ? ATTACHMENT_FIND_MATCH.current
                                      : ATTACHMENT_FIND_MATCH.other,
                                }}
                              />
                            )),
                          )}
                        </View>
                      ) : null}
                    </AttachmentPointedMedia>
                  </View>
                )
              })}
            </View>
          </ScrollView>
        </ScrollView>
        {total > 0 ? (
          <View
            pointerEvents="box-none"
            style={{
              position: 'absolute',
              top: 0,
              bottom: 0,
              right: 0,
              width: ATTACHMENT_TICK_WIDTH,
            }}
          >
            {ticks.map((tick) => (
              <Pressable
                key={tick.noteId}
                accessibilityRole="button"
                accessibilityLabel={attachmentTickLabel(drawn, tick.noteId)}
                onPress={() => pointing.showNote(tick.noteId)}
                hitSlop={8}
                style={{
                  position: 'absolute',
                  right: 0,
                  top: `${tick.at * 100}%`,
                  width: ATTACHMENT_TICK_WIDTH,
                  height: 4,
                  borderRadius: 2,
                  backgroundColor: tick.agent ? status.running.bg : theme.accent.primary,
                }}
              />
            ))}
          </View>
        ) : null}
      </View>
    </View>
  )
}
