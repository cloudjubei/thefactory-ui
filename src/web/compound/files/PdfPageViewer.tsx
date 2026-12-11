import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { ATTACHMENT_POINTING_TEXT } from '../../../headless/utils/attachmentPointingConstants'
import type {
  AttachmentNoteTick,
  AttachmentPageNoteCount,
  PageRotation,
  ShownMedia,
} from '../../../headless/utils/attachmentPointingTypes'
import {
  pdfFitWidthScale,
  pdfNextRotation,
  pdfPageAtScroll,
  pdfPageWithin,
  pdfThumbScale,
  pdfZoomStep,
} from '../../../headless/utils/pdfDocument'
import { PDF_VIEWER_TEXT } from '../../../headless/utils/pdfDocumentConstants'
import type {
  PdfFindMatch,
  PdfLink,
  PdfOutlineEntry,
  PdfPageSize,
  PdfTextLayerRun,
} from '../../../headless/utils/pdfDocumentTypes'
import {
  IconDownload,
  IconPrint,
  IconRotate,
  IconSearch,
  IconZoomIn,
  IconZoomOut,
} from '../../icons'
import { downloadFileFrom, printFileFrom } from '../../utils/fileBlob'
import { useElementSize } from '../chat/signoff/useElementSize'
import type { PdfPagesDocument, PdfPagesLoader, PdfPageViewerStart } from './pdfPageViewerTypes'

export type PdfPageViewerProps = {
  url: string
  /** The file's name, for Download. */
  title: string
  load: PdfPagesLoader
  /** The Pages (or Outline) sidebar. */
  sidebar?: boolean
  /** Where it starts (showcase scenes). */
  start?: PdfPageViewerStart
  /** The page the host shows: the viewer goes there when it changes. */
  page?: number
  /** The page in view, and how many there are, as the reader scrolls or goes to one. */
  onPage?: (page: number, count: number) => void
  /** Drawn over each page, as it is shown: notes, Mark and Capture. */
  pageOverlay?: (page: number, shown: ShownMedia) => ReactNode
  /** How many of the person's notes and the agent's a page has, for its thumbnail. */
  noteCount?: (page: number) => AttachmentPageNoteCount
  /** The notes' ticks by the scrollbar, from the pages' heights in points. */
  ticksOf?: (pageHeights: readonly number[]) => AttachmentNoteTick[]
}

const PAGE_GAP_PX = 16
const ROOM_PX = 48

type Loaded = {
  document: PdfPagesDocument
  sizes: PdfPageSize[]
  outline: PdfOutlineEntry[]
}

const turned = (size: PdfPageSize, rotation: PageRotation) =>
  rotation === 90 || rotation === 270 ? { width: size.height, height: size.width } : size

function layerTurn(rotation: PageRotation, size: PdfPageSize, scale: number): CSSProperties {
  const width = size.width * scale
  const height = size.height * scale
  const at = {
    0: '',
    90: `translate(${height}px, 0) rotate(90deg)`,
    180: `translate(${width}px, ${height}px) rotate(180deg)`,
    270: `translate(0, ${width}px) rotate(270deg)`,
  }[rotation]
  return { width, height, transform: at || undefined, transformOrigin: '0 0' }
}

/** One page on a canvas; a new draw waits for the one before, as pdf.js draws a canvas once at a time. */
function PageCanvas({
  document,
  page,
  scale,
  rotation,
  className,
}: {
  document: PdfPagesDocument
  page: number
  scale: number
  rotation: PageRotation
  className?: string
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  const drawing = useRef<Promise<void>>(Promise.resolve())
  useEffect(() => {
    let live = true
    drawing.current = drawing.current.then(async () => {
      if (live && ref.current)
        await document.render(page, ref.current, scale, rotation).catch(() => {})
    })
    return () => {
      live = false
    }
  }, [document, page, scale, rotation])
  return <canvas ref={ref} aria-hidden className={className} />
}

function TextLayer({
  runs,
  scale,
  matches,
  current,
}: {
  runs: readonly PdfTextLayerRun[]
  scale: number
  matches: readonly PdfFindMatch[]
  current: PdfFindMatch | undefined
}) {
  return (
    <>
      {runs.map((run, index) => (
        <span
          key={index}
          className="absolute whitespace-pre text-transparent selection:bg-(--accent-primary)/30"
          style={{
            left: run.x * scale,
            top: run.y * scale,
            width: run.width * scale,
            height: run.height * scale,
            fontSize: run.height * scale,
            lineHeight: 1,
          }}
        >
          {run.str}
          {run.endsLine ? '\n' : ''}
        </span>
      ))}
      {matches.flatMap((match) =>
        match.boxes.map((box, index) => (
          <span
            key={`${match.page}-${match.index}-${index}`}
            data-find-match={match === current ? 'current' : 'other'}
            aria-hidden
            className={`pointer-events-none absolute rounded-xs ${
              match === current ? 'bg-amber-400/60' : 'bg-amber-300/35'
            }`}
            style={{
              left: box.x * scale,
              top: box.y * scale,
              width: box.width * scale,
              height: box.height * scale,
            }}
          />
        )),
      )}
    </>
  )
}

function LinkLayer({
  links,
  scale,
  onGoTo,
}: {
  links: readonly PdfLink[]
  scale: number
  onGoTo: (page: number) => void
}) {
  return (
    <>
      {links.map((link, index) => {
        const style = {
          left: link.box.x * scale,
          top: link.box.y * scale,
          width: link.box.width * scale,
          height: link.box.height * scale,
        }
        const to = link.to
        return to.kind === 'address' ? (
          <a
            key={index}
            href={to.url}
            target="_blank"
            rel="noreferrer noopener"
            aria-label={to.url}
            title={to.url}
            className={LINK}
            style={style}
          />
        ) : (
          <button
            key={index}
            type="button"
            aria-label={PDF_VIEWER_TEXT.goToPage(to.page)}
            title={PDF_VIEWER_TEXT.goToPage(to.page)}
            onClick={() => onGoTo(to.page)}
            className={LINK}
            style={style}
          />
        )
      })}
    </>
  )
}

const LINK =
  'absolute block cursor-pointer rounded-xs hover:bg-(--accent-primary)/10 focus:outline-none focus:ring-2 focus:ring-(--focus-ring)'

const STRIP_BUTTON =
  'inline-flex size-7 shrink-0 items-center justify-center rounded-md text-(--text-secondary) hover:bg-(--surface-hover) hover:text-(--text-primary) focus:outline-none focus:ring-2 focus:ring-(--focus-ring)'

const NO_NOTES = (page: number): AttachmentPageNoteCount => ({ page, mine: 0, agent: 0 })

/**
 * A PDF drawn page by page with pdf.js, the one PDF preview: its own strip keeps what a browser's
 * PDF viewer gives (Find with matches highlighted and counted and Enter stepping through them,
 * zoom and Fit width, the page box, Rotate, Print and Download, wrapping where it is narrow), the
 * text can be selected and copied, its links go to their page or open outside, and the sidebar lists the Pages (with their note counts) or the PDF's own Outline. A host
 * lays its notes and Mark over each page and its ticks by the scrollbar.
 */
export default function PdfPageViewer({
  url,
  title,
  load,
  sidebar = true,
  start,
  page: hostPage,
  onPage,
  pageOverlay,
  noteCount = NO_NOTES,
  ticksOf,
}: PdfPageViewerProps) {
  const [loaded, setLoaded] = useState<Loaded | null>(null)
  const [failed, setFailed] = useState(false)
  const [scale, setScale] = useState<number | null>(start?.scale ?? null)
  const [rotation, setRotation] = useState<PageRotation>(start?.rotation ?? 0)
  const [tab, setTab] = useState<'pages' | 'outline'>(start?.outline ? 'outline' : 'pages')
  const [query, setQuery] = useState(start?.find ?? '')
  const [matches, setMatches] = useState<PdfFindMatch[]>([])
  const [matchAt, setMatchAt] = useState(0)
  const [runs, setRuns] = useState<Record<number, PdfTextLayerRun[]>>({})
  const [links, setLinks] = useState<Record<number, PdfLink[]>>({})
  const [pageBox, setPageBox] = useState('')
  const [scroller, setScroller] = useState<HTMLDivElement | null>(null)
  const room = useElementSize(scroller)
  const shownPage = useRef(0)
  const target = useRef<number | null>(hostPage ?? start?.page ?? null)
  const scrolledTo = useRef<number | null>(null)
  const goToRef = useRef<(page: number) => void>(() => {})
  const [ownPage, setOwnPage] = useState(start?.page ?? 1)
  const page = hostPage ?? ownPage
  const tellPage = useRef(onPage)
  tellPage.current = onPage
  const setPage = (at: number) => {
    setOwnPage(at)
    tellPage.current?.(at, loaded?.sizes.length ?? 0)
  }

  useEffect(() => {
    let live = true
    let kept: PdfPagesDocument | null = null
    setLoaded(null)
    setFailed(false)
    load(url).then(
      async (document) => {
        if (!live) {
          document.destroy()
          return
        }
        kept = document
        const [sizes, outline] = await Promise.all([
          document.model.pageSizes(),
          document.model.outline(),
        ])
        if (live) setLoaded({ document, sizes, outline })
      },
      () => {
        if (live) setFailed(true)
      },
    )
    return () => {
      live = false
      kept?.destroy()
    }
  }, [url, load])

  useEffect(() => {
    if (!loaded) return
    let live = true
    const model = loaded.document.model
    void Promise.all(
      loaded.sizes.map(async (_, index) => [index + 1, await model.textRuns(index + 1)] as const),
    ).then((all) => {
      if (live) setRuns(Object.fromEntries(all))
    })
    void Promise.all(
      loaded.sizes.map(async (_, index) => [index + 1, await model.links(index + 1)] as const),
    ).then(
      (all) => {
        if (live) setLinks(Object.fromEntries(all))
      },
      () => {},
    )
    return () => {
      live = false
    }
  }, [loaded])

  useEffect(() => {
    if (!loaded) return
    let live = true
    void loaded.document.model.find(query).then((found) => {
      if (!live) return
      setMatches(found)
      setMatchAt(0)
      const first = found[0]
      if (first) goToRef.current(first.page)
    })
    return () => {
      live = false
    }
  }, [loaded, query])

  const widest = loaded ? Math.max(...loaded.sizes.map((size) => turned(size, rotation).width)) : 0
  const fitWidth = room ? pdfFitWidthScale(widest, room.w - ROOM_PX) : 1
  const shownScale = scale ?? Math.min(fitWidth, 1.5)
  const count = loaded?.sizes.length ?? 0

  const pageTops = useMemo(() => {
    if (!loaded) return []
    let top = PAGE_GAP_PX
    return loaded.sizes.map((size) => {
      const at = top
      top += turned(size, rotation).height * shownScale + PAGE_GAP_PX
      return at
    })
  }, [loaded, rotation, shownScale])

  const scrollTo = (box: HTMLDivElement, top: number) => {
    box.scrollTop = top
    scrolledTo.current = box.scrollTop
  }

  const goTo = (to: number) => {
    const within = pdfPageWithin(to, count)
    target.current = null
    shownPage.current = within
    setPage(within)
    if (scroller) scrollTo(scroller, (pageTops[within - 1] ?? 0) - PAGE_GAP_PX)
  }
  goToRef.current = goTo

  const measured = !!room
  useEffect(() => {
    if (page !== shownPage.current) target.current = page
    const to = target.current
    if (!loaded || !scroller || to === null) return
    shownPage.current = to
    scrollTo(scroller, (pageTops[to - 1] ?? 0) - PAGE_GAP_PX)
    if (measured) target.current = null
  }, [page, loaded, scroller, pageTops, measured])
  const letGo = () => {
    target.current = null
  }

  useEffect(() => {
    if (count) tellPage.current?.(page, count)
    setPageBox(String(page))
  }, [page, count])

  const current = matches[matchAt]
  const stepMatch = (by: 1 | -1) => {
    if (!matches.length) return
    const next = (matchAt + by + matches.length) % matches.length
    setMatchAt(next)
    const found = matches[next]
    if (found) goTo(found.page)
  }

  const ticks = loaded && ticksOf ? ticksOf(loaded.sizes.map((size) => size.height)) : []

  if (failed || !loaded)
    return (
      <div className="flex flex-1 items-center justify-center text-[13px] text-(--text-muted)">
        {ATTACHMENT_POINTING_TEXT.loading}
      </div>
    )

  const { document } = loaded
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div
        role="toolbar"
        aria-label={PDF_VIEWER_TEXT.tools}
        className="flex shrink-0 flex-wrap items-center gap-x-1 gap-y-1 border-b border-(--border-subtle) bg-(--surface-raised) px-3 py-1.5 text-[12px] text-(--text-secondary)"
      >
        <label className="flex h-7 w-[220px] max-w-full items-center gap-1.5 rounded-md border border-(--border-default) bg-(--surface-base) px-2 focus-within:ring-2 focus-within:ring-(--focus-ring)">
          <IconSearch className="size-3.5 shrink-0 text-(--text-muted)" />
          <input
            aria-label={PDF_VIEWER_TEXT.find}
            placeholder={PDF_VIEWER_TEXT.find}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') stepMatch(event.shiftKey ? -1 : 1)
            }}
            className="min-w-0 flex-1 bg-transparent text-(--text-primary) outline-none placeholder:text-(--text-muted)"
          />
          {query.trim() ? (
            <span className="shrink-0 tabular-nums text-(--text-muted)">
              {PDF_VIEWER_TEXT.findCount(matches.length ? matchAt + 1 : 0, matches.length)}
            </span>
          ) : null}
        </label>
        <span aria-hidden className="mx-1.5 h-[18px] w-px bg-(--border-default)" />
        <button
          type="button"
          aria-label={PDF_VIEWER_TEXT.zoomOut}
          title={PDF_VIEWER_TEXT.zoomOut}
          onClick={() => setScale(pdfZoomStep(shownScale, -1))}
          className={STRIP_BUTTON}
        >
          <IconZoomOut className="size-4" />
        </button>
        <button
          type="button"
          aria-label={PDF_VIEWER_TEXT.fitWidth}
          title={PDF_VIEWER_TEXT.fitWidth}
          onClick={() => setScale(fitWidth)}
          className="w-11 shrink-0 rounded-md text-center tabular-nums hover:bg-(--surface-hover)"
        >
          {PDF_VIEWER_TEXT.zoomPercent(shownScale)}
        </button>
        <button
          type="button"
          aria-label={PDF_VIEWER_TEXT.zoomIn}
          title={PDF_VIEWER_TEXT.zoomIn}
          onClick={() => setScale(pdfZoomStep(shownScale, 1))}
          className={STRIP_BUTTON}
        >
          <IconZoomIn className="size-4" />
        </button>
        <span aria-hidden className="mx-1.5 h-[18px] w-px bg-(--border-default)" />
        <span>{PDF_VIEWER_TEXT.page}</span>
        <input
          aria-label={PDF_VIEWER_TEXT.page}
          inputMode="numeric"
          value={pageBox}
          onChange={(event) => setPageBox(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') goTo(Number(pageBox))
          }}
          onBlur={() => setPageBox(String(page))}
          className="h-[26px] w-9 rounded-md border border-(--border-default) bg-(--surface-base) text-center text-(--text-primary) tabular-nums focus:outline-none focus:ring-2 focus:ring-(--focus-ring)"
        />
        <span>{PDF_VIEWER_TEXT.ofPages(count)}</span>
        <span aria-hidden className="mx-1.5 h-[18px] w-px bg-(--border-default)" />
        <button
          type="button"
          aria-label={PDF_VIEWER_TEXT.rotate}
          title={PDF_VIEWER_TEXT.rotate}
          onClick={() => setRotation(pdfNextRotation(rotation))}
          className={STRIP_BUTTON}
        >
          <IconRotate className="size-4" />
        </button>
        <span className="flex-1" />
        <button
          type="button"
          aria-label={PDF_VIEWER_TEXT.print}
          title={PDF_VIEWER_TEXT.print}
          onClick={() => void printFileFrom(url).catch(() => {})}
          className={STRIP_BUTTON}
        >
          <IconPrint className="size-4" />
        </button>
        <button
          type="button"
          aria-label={PDF_VIEWER_TEXT.download}
          title={PDF_VIEWER_TEXT.download}
          onClick={() => void downloadFileFrom(url, title).catch(() => {})}
          className={STRIP_BUTTON}
        >
          <IconDownload className="size-4" />
        </button>
      </div>
      <div className="flex min-h-0 flex-1">
        {sidebar ? (
          <nav
            aria-label={tab === 'pages' ? PDF_VIEWER_TEXT.pages : PDF_VIEWER_TEXT.outline}
            className="flex w-[124px] shrink-0 flex-col gap-2 overflow-y-auto border-r border-(--border-subtle) bg-(--surface-raised) p-2"
          >
            {loaded.outline.length ? (
              <div className="flex rounded-full bg-(--surface-muted) p-0.5 text-[12px]">
                {(['pages', 'outline'] as const).map((value) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={tab === value}
                    onClick={() => setTab(value)}
                    className={`flex-1 rounded-full px-1.5 py-0.5 ${
                      tab === value
                        ? 'bg-(--accent-primary) text-(--text-on-accent)'
                        : 'text-(--text-secondary)'
                    }`}
                  >
                    {value === 'pages' ? PDF_VIEWER_TEXT.pages : PDF_VIEWER_TEXT.outline}
                  </button>
                ))}
              </div>
            ) : null}
            {tab === 'outline' && loaded.outline.length ? (
              <ul className="m-0 flex list-none flex-col gap-0.5 p-0">
                {loaded.outline.map((entry, index) => (
                  <li key={index}>
                    <button
                      type="button"
                      disabled={entry.page === null}
                      onClick={() => entry.page && goTo(entry.page)}
                      className="w-full truncate rounded-md px-1.5 py-1 text-left text-[12px] text-(--text-secondary) hover:bg-(--surface-hover) hover:text-(--text-primary)"
                      style={{ paddingLeft: 6 + (entry.level - 1) * 10 }}
                    >
                      {entry.title}
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <ul className="m-0 flex list-none flex-col items-center gap-3 p-0">
                {loaded.sizes.map((size, index) => {
                  const at = index + 1
                  const count = noteCount(at)
                  const noted = count.mine + count.agent
                  return (
                    <li key={at} className="flex flex-col items-center gap-1">
                      <button
                        type="button"
                        aria-label={PDF_VIEWER_TEXT.pageLabel(at)}
                        aria-current={at === page ? 'page' : undefined}
                        onClick={() => goTo(at)}
                        className={`relative block overflow-hidden border bg-white ${
                          at === page
                            ? 'border-2 border-(--accent-primary)'
                            : 'border-(--border-subtle)'
                        }`}
                      >
                        <PageCanvas
                          document={document}
                          page={at}
                          scale={pdfThumbScale(turned(size, rotation).width)}
                          rotation={rotation}
                          className="block"
                        />
                        {noted ? (
                          <span
                            data-note-count
                            className={`absolute right-0.5 top-0.5 rounded-full px-1 text-[10px] font-semibold ${
                              count.mine
                                ? 'bg-(--accent-primary) text-(--text-on-accent)'
                                : 'bg-(--status-running-bg) text-(--status-running-fg)'
                            }`}
                          >
                            {noted}
                          </span>
                        ) : null}
                      </button>
                      <span className="text-[11px] text-(--text-secondary)">
                        {at}
                        {noted ? ` · ${PDF_VIEWER_TEXT.noteCount(noted)}` : ''}
                      </span>
                    </li>
                  )
                })}
              </ul>
            )}
          </nav>
        ) : null}
        <div className="relative min-h-0 min-w-0 flex-1">
          <div
            ref={setScroller}
            data-pages-body
            onWheel={letGo}
            onPointerDown={letGo}
            onTouchStart={letGo}
            onKeyDown={letGo}
            onScroll={(event) => {
              const box = event.currentTarget
              if (target.current !== null || box.scrollTop === scrolledTo.current) return
              scrolledTo.current = null
              const at = pdfPageAtScroll(pageTops, box.scrollTop, box.clientHeight)
              if (at === shownPage.current) return
              shownPage.current = at
              setPage(at)
            }}
            className="absolute inset-0 overflow-auto bg-(--surface-muted)"
          >
            <div
              className="flex flex-col items-center"
              style={{ gap: PAGE_GAP_PX, padding: `${PAGE_GAP_PX}px 0` }}
            >
              {loaded.sizes.map((size, index) => {
                const at = index + 1
                const shown = turned(size, rotation)
                return (
                  <div
                    key={at}
                    data-page={at}
                    className="relative shrink-0 bg-white shadow-(--shadow-2)"
                    style={{ width: shown.width * shownScale, height: shown.height * shownScale }}
                  >
                    <PageCanvas
                      document={document}
                      page={at}
                      scale={shownScale}
                      rotation={rotation}
                      className="absolute inset-0"
                    />
                    <div
                      className="absolute left-0 top-0 overflow-hidden"
                      style={layerTurn(rotation, size, shownScale)}
                    >
                      <TextLayer
                        runs={runs[at] ?? []}
                        scale={shownScale}
                        matches={matches.filter((match) => match.page === at)}
                        current={current}
                      />
                      <LinkLayer links={links[at] ?? []} scale={shownScale} onGoTo={goTo} />
                    </div>
                    {pageOverlay?.(at, {
                      drawnWidth: shown.width * shownScale,
                      drawnHeight: shown.height * shownScale,
                      naturalWidth: size.width,
                      naturalHeight: size.height,
                      rotation,
                    })}
                  </div>
                )
              })}
            </div>
          </div>
          <div aria-hidden className="pointer-events-none absolute inset-y-0 right-0 w-1.5">
            {ticks.map((tick) => (
              <span
                key={tick.noteId}
                data-tick={tick.noteId}
                className={`absolute right-0 h-1 w-1.5 rounded-sm ${
                  tick.agent ? 'bg-(--status-running-bg)' : 'bg-(--accent-primary)'
                }`}
                style={{ top: `${tick.at * 100}%` }}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
