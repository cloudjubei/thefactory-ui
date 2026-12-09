import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { createPortal } from 'react-dom'
import { useApi } from '../../../headless/api/ApiContext'
import type { ChatContext } from '../../../headless/api/generated'
import { projectAppRecordRelay } from '../../../headless/api/ProjectAppRecordRelay'
import { useChats } from '../../../headless/contexts/createChatsContext'
import { useAppPointing } from '../../../headless/hooks/useAppPointing'
import { useOpenAssistantWith } from '../../../headless/hooks/useOpenAssistantWith'
import { useReportIssue, type UseReportIssue } from '../../../headless/hooks/useReportIssue'
import type { AppPointingCaptureHost } from '../../../headless/utils/appNotesTypes'
import {
  recordingPillOf,
  reportIssueMarkRows,
  reportIssueStreamRows,
  reportIssueWhere,
  screenAccessBlocked,
} from '../../../headless/utils/reportIssue'
import type { ReportIssueProject } from '../../../headless/utils/reportIssueTypes'
import {
  DisplayMediaHost,
  browserClipPlatform,
  browserRecorderSources,
} from '../../utils/browserRecorder'
import { useViewRect } from '../../hooks/useViewRect'
import { overseerCaptureAdapter, windowScreenAccess } from '../../utils/reportIssueHosts'
import { ReportIssueShortcut } from '../shortcuts/ReportIssueShortcut'
import OverseerPointingLayer from './OverseerPointingLayer'
import RecordingPill from './RecordingPill'
import ReportIssueBar from './ReportIssueBar'
import ReportIssueReviewSheet from './ReportIssueReviewSheet'

export type ReportIssueFrameProps = {
  /**
   * Overseer's shell: pushed down while the bar is docked, dimmed while pointing. The bar, the
   * pointing layer and the recording pill are drawn above everything, Overseer's dialogs too.
   */
  children: ReactNode
  /** How the client opens a chat: the report's new Assistant chat. */
  onOpenChat: (context: ChatContext) => void
  /** The project shown now; absent on a screen that is no project's. */
  project?: ReportIssueProject
  /** The projects the review's Project picker offers. */
  projects: readonly ReportIssueProject[]
  /** The screen as the bar names it; the window's title when left out. */
  screen?: string
  /**
   * The screen's address as the recording and its notes name it; the window's address when left
   * out. A shell that routes inside the hash passes its route here.
   */
  path?: string
  className?: string
}

/** Opens report mode from elsewhere in the shell, e.g. the command menu. */
export type ReportIssueApi = { open: () => void }

const ReportIssueContext = createContext<ReportIssueApi | null>(null)

/** Report mode's opener, inside `ReportIssueFrame`; null outside it. */
export function useReportIssueApi(): ReportIssueApi | null {
  return useContext(ReportIssueContext)
}

function screenPath(path: string | undefined): string {
  if (path !== undefined) return path
  const { pathname, search, hash } = window.location
  return `${pathname}${search}${hash}`
}

function useObjectUrl(blob: Blob | null | undefined): string | null {
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    if (!blob) {
      setUrl(null)
      return
    }
    const made = URL.createObjectURL(blob)
    setUrl(made)
    return () => URL.revokeObjectURL(made)
  }, [blob])
  return url
}

function ReportIssuePointing({
  report,
  where,
  capture,
  onOpenScreenSettings,
  rootRef,
  mediaHost,
  slot,
  onBar,
}: {
  report: UseReportIssue
  where: string
  capture: AppPointingCaptureHost
  onOpenScreenSettings: (() => void) | undefined
  rootRef: { current: HTMLElement | null }
  mediaHost: DisplayMediaHost
  slot: { x: number; y: number; width: number } | null
  onBar: (bar: HTMLDivElement | null) => void
}) {
  const { state } = report
  const recording = state.phase === 'recording'
  const pointing = useAppPointing({
    projectId: state.projectId,
    context: state.context!,
    source: report.noteSource,
    name: report.noteSource.title,
    notes: state.notes,
    onChangeNotes: report.setNotes,
    onClose: report.close,
    capture,
  })
  return (
    <>
      {recording
        ? null
        : createPortal(
            <div
              ref={onBar}
              className="fixed z-[1002]"
              style={
                slot
                  ? { left: slot.x, top: slot.y, width: slot.width }
                  : { left: 0, top: 0, right: 0 }
              }
            >
              <ReportIssueBar
                pointing={pointing.bar}
                where={where}
                noteCount={state.notes.length}
                onRecord={() => report.record(mediaHost)}
                onOpen={() => void report.openInAssistant()}
                {...(onOpenScreenSettings ? { onOpenScreenSettings } : {})}
                error={state.error}
                busy={state.phase === 'opening' || report.starting}
              />
            </div>,
            document.body,
          )}
      <OverseerPointingLayer
        pointing={recording ? { ...pointing.page, mode: 'browse' } : pointing.page}
        rootRef={rootRef}
        dim={!recording}
      />
    </>
  )
}

/**
 * Report an issue on Overseer itself, around the shell: the shortcut (or `useReportIssueApi`)
 * dims Overseer a little and docks the pointing bar at the top, pushing the page down, for Pick /
 * Mark / Capture over Overseer, Record and Open in Assistant. Record asks for the screen inside
 * its click; the clip runs under the recording pill; its stop opens the review sheet; Open in
 * Assistant keeps the recording in a new Assistant chat and opens it with everything waiting in
 * the composer. While a clip runs, the project App pages shown add their console, network and
 * errors to it, Overseer is not dimmed and the notes keep their badges.
 */
export default function ReportIssueFrame({
  children,
  onOpenChat,
  project,
  projects,
  screen,
  path,
  className,
}: ReportIssueFrameProps) {
  const api = useApi()
  const { uploadAttachment } = useChats()
  const wsState = useRef(api.wsState)
  wsState.current = api.wsState
  const latest = useRef({ project, screen, path })
  latest.current = { project, screen, path }
  const sources = useMemo(
    () => [
      ...browserRecorderSources({
        wsState: () => wsState.current,
        route: () => screenPath(latest.current.path),
      }),
      ...projectAppRecordRelay.sources(),
    ],
    [],
  )
  const clip = useMemo(() => browserClipPlatform(), [])
  const mediaHost = useMemo(() => new DisplayMediaHost(), [])
  const screenAccess = useMemo(() => windowScreenAccess(), [])
  const rootRef = useRef<HTMLDivElement>(null)
  const captureAdapter = useMemo(
    () =>
      overseerCaptureAdapter(undefined, undefined, () => {
        const box = rootRef.current?.getBoundingClientRect()
        return box ? { x: box.left, y: box.top, width: box.width, height: box.height } : null
      }),
    [],
  )
  const openAssistantWith = useOpenAssistantWith(onOpenChat)
  const [screenOff, setScreenOff] = useState(false)
  const screenCheck = useRef(0)
  const readScreenAccess = () => {
    if (!screenAccess) return
    const mine = ++screenCheck.current
    void screenAccess.status().then(
      (status) => mine === screenCheck.current && setScreenOff(screenAccessBlocked(status)),
      () => mine === screenCheck.current && setScreenOff(false),
    )
  }

  const report = useReportIssue({
    sources,
    ...(clip ? { clip } : {}),
    client: { app: api.client === 'desktop' ? 'desktop' : 'web' },
    screen: () => ({
      path: screenPath(latest.current.path),
      title: latest.current.screen ?? document.title,
    }),
    currentProjectId: () => latest.current.project?.id ?? '',
    openAssistantWith,
    uploadClip: uploadAttachment,
    onRecordFailed: readScreenAccess,
  })
  const { state } = report
  const phase = state.phase

  useEffect(() => {
    if (phase !== 'idle' && phase !== 'recording') return
    screenCheck.current += 1
    setScreenOff(false)
  }, [phase])

  const [slot, setSlot] = useState<HTMLDivElement | null>(null)
  const slotRect = useViewRect(slot)
  const [bar, setBar] = useState<HTMLDivElement | null>(null)
  const barRect = useViewRect(bar)
  const clipUrl = useObjectUrl(state.recording?.clip?.blob)
  const opener = useMemo<ReportIssueApi>(() => ({ open: () => report.open() }), [report])
  const where = reportIssueWhere({
    ...(project ? { projectTitle: project.title } : {}),
    screen: screen ?? '',
  })
  const capture = useMemo<AppPointingCaptureHost>(
    () => ({ adapter: captureAdapter, upload: uploadAttachment }),
    [captureAdapter, uploadAttachment],
  )
  const openScreenSettings =
    screenOff && screenAccess
      ? () => {
          void screenAccess.openSettings()
          setScreenOff(false)
        }
      : undefined
  const reviewing = !!state.recording && (phase === 'review' || phase === 'opening')
  const marking =
    phase === 'pointing' || phase === 'recording' || (phase === 'opening' && !state.recording)
  const barHeight = marking && phase !== 'recording' ? (barRect?.height ?? 0) : 0

  return (
    <ReportIssueContext.Provider value={opener}>
      <ReportIssueShortcut onReport={() => report.open()} />
      <div className={`flex min-h-0 min-w-0 flex-1 flex-col ${className ?? ''}`}>
        <div ref={setSlot} className="shrink-0" style={{ height: barHeight }} />
        <div ref={rootRef} className="relative flex min-h-0 min-w-0 flex-1 flex-col">
          {children}
        </div>
      </div>
      {marking && state.context ? (
        <ReportIssuePointing
          report={report}
          where={where}
          capture={capture}
          onOpenScreenSettings={openScreenSettings}
          rootRef={rootRef}
          mediaHost={mediaHost}
          slot={slotRect}
          onBar={setBar}
        />
      ) : null}
      {phase === 'recording' ? (
        <RecordingPill
          view={recordingPillOf(report.elapsedMs, report.maxClipMs)}
          toast={report.toast}
          onMark={report.mark}
          onStop={report.stop}
        />
      ) : null}
      {reviewing && state.recording ? (
        <ReportIssueReviewSheet
          clipUrl={clipUrl}
          durationMs={state.recording.durationMs}
          capped={state.capped}
          maxClipMs={report.maxClipMs}
          marks={reportIssueMarkRows(state.marks, state.recording.durationMs)}
          onMarkNote={report.setMarkNote}
          onRemoveMark={report.removeMark}
          notes={state.notes}
          streams={reportIssueStreamRows(state.recording, state.ticked, state.marks.length)}
          onTick={report.tick}
          projects={projects}
          projectId={state.projectId}
          onProject={report.setProject}
          text={state.text}
          onText={report.setText}
          error={state.error}
          opening={phase === 'opening'}
          onDiscard={report.close}
          onRecordAgain={() => report.record(mediaHost)}
          {...(openScreenSettings ? { onOpenScreenSettings: openScreenSettings } : {})}
          starting={report.starting}
          onOpen={() => void report.openInAssistant()}
        />
      ) : null}
    </ReportIssueContext.Provider>
  )
}
