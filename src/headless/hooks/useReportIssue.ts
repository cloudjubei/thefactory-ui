import { useEffect, useReducer, useRef, useState } from 'react'
import { RECORDING_DEFAULT_MAX_CLIP_MS } from 'thefactory-tools/constants'
import type { RecordingClient, RecordingStreamName } from 'thefactory-tools/types'
import { newGlobalChatContext } from 'thefactory-tools/utils'
import type { UploadChatFile } from '../api/chatAttachmentUploadTypes'
import type { ChatAppNoteOverseerSource } from '../api/generated'
import { postChatRecording, uploadRecording } from '../api/recordingUpload'
import type { AppNote } from '../utils/appNotesTypes'
import type { OpenAssistantWith } from '../utils/assistantTypes'
import { RECORDING_UPLOAD_FAILED } from '../utils/recorderConstants'
import type {
  ClipRecorderPlatform,
  PostChatRecording,
  RecorderResult,
  RecorderSource,
  RecordingMediaHost,
} from '../utils/recorderTypes'
import {
  markedToast,
  reportIssueReducer,
  reportIssueSeed,
  stoppedAtCap,
} from '../utils/reportIssue'
import {
  REPORT_ISSUE_IDLE,
  REPORT_ISSUE_TEXT,
  REPORT_ISSUE_TICK_MS,
  REPORT_ISSUE_TOAST_MS,
} from '../utils/reportIssueConstants'
import type { ReportIssueState } from '../utils/reportIssueTypes'
import { useRecorder } from './useRecorder'

export type UseReportIssueOptions = {
  /** What the recording keeps besides the clip: page changes, console, network, errors, diagnostics. */
  sources: readonly RecorderSource[]
  clip?: ClipRecorderPlatform
  /** The longest clip; it stops on its own there. */
  maxClipMs?: number
  client: RecordingClient
  /** Overseer's screen now: its address and title, as a recording and its notes name it. */
  screen: () => { path: string; title: string }
  /** The project shown now; empty when the screen is no project's. */
  currentProjectId: () => string
  /** Opens the new Assistant chat with its composer seeded: `useOpenAssistantWith`. */
  openAssistantWith: OpenAssistantWith
  /** Sends the clip into the chat's attachment store. */
  uploadClip: UploadChatFile
  /** Keeps the bundle beside it; `POST /chat-recordings` by default. */
  postBundle?: PostChatRecording
  /** Record or Record again failed: the desktop checks whether it may record the screen. */
  onRecordFailed?: () => void
  now?: () => number
}

export type UseReportIssue = {
  state: ReportIssueState
  /** How long the clip has run, while it runs. */
  elapsedMs: number
  maxClipMs: number
  /** The screen is being asked for: Record and Record again wait. */
  starting: boolean
  /** `Marked 0:41 · …`, for a moment after a mark. */
  toast: string | null
  /** The screen notes are made on now. */
  noteSource: ChatAppNoteOverseerSource
  /** The shortcut: report mode on a new Assistant chat, about the project shown. */
  open: () => void
  /** Close or Discard: everything goes, a clip still running stops. */
  close: () => void
  setNotes: (notes: AppNote[]) => void
  /**
   * Record or Record again: asks the host for the screen before anything waits, so call it inside
   * the click that asked. With no host only the streams are recorded. A press while the screen is
   * still being asked for does nothing.
   */
  record: (host: RecordingMediaHost | null) => void
  stop: () => void
  mark: () => void
  setMarkNote: (index: number, note: string) => void
  removeMark: (index: number) => void
  tick: (stream: RecordingStreamName) => void
  setProject: (projectId: string) => void
  setText: (text: string) => void
  /**
   * Keeps the recording in the report's chat (the clip, then its bundle), then opens the chat with
   * the message, notes, recording and marks waiting in its composer. Nothing is sent. A failure
   * keeps everything and says why; trying again does not send a clip already kept.
   */
  openInAssistant: () => Promise<void>
}

const errorText = (err: unknown, fallback: string) =>
  err instanceof Error && err.message ? err.message : fallback

/**
 * One report of an issue on Overseer itself, from the shortcut to the Assistant chat: report
 * mode's notes, the clip and its marked moments on the clip's own clock, the review's ticks,
 * project and message, and the hand-over to a new Assistant chat that sends nothing.
 */
export function useReportIssue(options: UseReportIssueOptions): UseReportIssue {
  const latest = useRef(options)
  latest.current = options
  const now = () => (latest.current.now ?? Date.now)()
  const maxClipMs = options.maxClipMs ?? RECORDING_DEFAULT_MAX_CLIP_MS
  const [state, dispatch] = useReducer(reportIssueReducer, REPORT_ISSUE_IDLE)
  const stateRef = useRef(state)
  stateRef.current = state
  const [elapsedMs, setElapsedMs] = useState(0)
  const [toast, setToast] = useState<string | null>(null)
  const [starting, setStarting] = useState(false)
  const startingRef = useRef(false)
  const keptClip = useRef<{ recording: RecorderResult; path: string } | null>(null)
  const startedAt = useRef(0)
  const attempt = useRef(0)
  const recordSource = useRef<ChatAppNoteOverseerSource | null>(null)

  const recorder = useRecorder({
    sources: options.sources,
    ...(options.clip ? { clip: options.clip } : {}),
    maxClipMs,
    ...(options.now ? { now: options.now } : {}),
    onAutoStop: (result) =>
      dispatch({
        type: 'stopped',
        recording: result,
        capped: stoppedAtCap(result.durationMs, maxClipMs),
      }),
  })

  const recording = state.phase === 'recording'
  useEffect(() => {
    if (!recording) return
    setElapsedMs(0)
    const timer = setInterval(() => setElapsedMs(now() - startedAt.current), REPORT_ISSUE_TICK_MS)
    return () => clearInterval(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recording])

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), REPORT_ISSUE_TOAST_MS)
    return () => clearTimeout(timer)
  }, [toast])

  const screen = options.screen()
  const noteSource: ChatAppNoteOverseerSource = {
    kind: 'overseer',
    path: screen.path,
    title: screen.title,
  }

  const close = () => {
    attempt.current += 1
    keptClip.current = null
    setToast(null)
    void recorder.stop()
    dispatch({ type: 'close' })
  }

  return {
    state,
    elapsedMs,
    maxClipMs,
    starting,
    toast,
    noteSource,
    open: () =>
      dispatch({
        type: 'open',
        context: newGlobalChatContext(),
        projectId: latest.current.currentProjectId(),
      }),
    close,
    setNotes: (notes) => dispatch({ type: 'notes', notes }),
    record: (host) => {
      if (startingRef.current) return
      startingRef.current = true
      setStarting(true)
      const settled = () => {
        startingRef.current = false
        setStarting(false)
      }
      const mine = ++attempt.current
      const { path, title } = latest.current.screen()
      const started = recorder.start(host)
      started.then(
        () => {
          settled()
          if (mine !== attempt.current) {
            void recorder.stop()
            return
          }
          recordSource.current = { kind: 'overseer', path, title }
          startedAt.current = now()
          dispatch({ type: 'recording' })
        },
        (err: unknown) => {
          settled()
          if (mine !== attempt.current) return
          dispatch({
            type: 'recordFailed',
            error: errorText(err, REPORT_ISSUE_TEXT.screenFailed),
          })
          latest.current.onRecordFailed?.()
        },
      )
    },
    stop: () => {
      void recorder.stop().then((result) => {
        if (result) dispatch({ type: 'stopped', recording: result, capped: false })
      })
    },
    mark: () => {
      const atMs = Math.max(0, now() - startedAt.current)
      dispatch({ type: 'mark', atMs })
      setToast(markedToast(atMs))
    },
    setMarkNote: (index, note) => dispatch({ type: 'markNote', index, note }),
    removeMark: (index) => dispatch({ type: 'markRemove', index }),
    tick: (stream) => dispatch({ type: 'tick', stream }),
    setProject: (projectId) => dispatch({ type: 'project', projectId }),
    setText: (text) => dispatch({ type: 'text', text }),
    openInAssistant: async () => {
      const current = stateRef.current
      const context = current.context
      if (!context || (current.phase !== 'pointing' && current.phase !== 'review')) return
      dispatch({ type: 'openAssistant' })
      const { client, uploadClip, postBundle, openAssistantWith } = latest.current
      let ref = null
      const recording = current.recording
      if (recording) {
        const source = recordSource.current ?? noteSource
        const kept = keptClip.current?.recording === recording ? keptClip.current.path : undefined
        try {
          ref = await uploadRecording({
            context,
            recording,
            ...(kept ? { clipPath: kept } : {}),
            onClipKept: (path) => {
              keptClip.current = { recording, path }
            },
            description: {
              source: current.projectId ? { ...source, projectId: current.projectId } : source,
              client,
              ticked: current.ticked,
            },
            uploadClip,
            postBundle: postBundle ?? postChatRecording,
          })
        } catch (err) {
          dispatch({ type: 'openFailed', error: errorText(err, RECORDING_UPLOAD_FAILED) })
          return
        }
      }
      openAssistantWith(
        reportIssueSeed({
          text: current.text,
          notes: current.notes,
          ref,
          marks: current.marks,
          projectId: current.projectId,
        }),
        context,
      )
      keptClip.current = null
      dispatch({ type: 'opened' })
    },
  }
}
