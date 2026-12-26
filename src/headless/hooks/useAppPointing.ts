import { useEffect, useMemo, useRef, useState } from 'react'
import type { ChatContext } from '../api/generated'
import type { AppDeepLink } from '../utils/appDeepLink'
import { withAppNote } from '../utils/appNotes'
import {
  APP_NOTE_FLASH_MS,
  APP_POINTING_DEFAULT_OPTIONS,
  NO_APP_NOTES,
} from '../utils/appNotesConstants'
import type {
  AppNote,
  AppNotePage,
  AppNotePageName,
  AppNoteSocket,
  AppNoteSource,
  AppNoteTarget,
  AppPagePointing,
  AppPointing,
  AppPointingCaptureHost,
  AppPointingMode,
  AppPointingOptions,
} from '../utils/appNotesTypes'
import { remoteBrowserBarName } from '../utils/remoteBrowser'
import { remoteBrowserBarRecording } from '../utils/remoteBrowserRecording'
import type { RemoteBrowserState } from '../utils/remoteBrowserTypes'
import type { RemoteBrowserStore } from '../utils/remoteBrowserStore'
import { useAppPageCapture } from './useAppPageCapture'
import { useLiveAgentAppNotes } from './useLiveAgentAppNotes'

export type UseAppPointingOptions = {
  /**
   * The project whose app or pages the chat points at, and that its notes and the remote-browser
   * routes name. A project's chat passes its own. A group or Overseer chat has none of its own, so
   * the host passes the project the person chose for the page beside the chat; the host decides
   * it, never a silent first project of the group.
   */
  projectId: string
  /** The chat pointing: a project, group or Overseer chat. Its agent's live notes are followed. */
  context: ChatContext
  /** The page open beside the chat. */
  source: AppNoteSource
  /** What the bar calls it: `Acme app`, `Website`. */
  name: string
  /** The composer's notes. */
  notes: readonly AppNote[]
  onChangeNotes: (notes: AppNote[]) => void
  /**
   * Notes on the agent's stored replies (`agentAppNotesOf(messages)`); they show on the page beside
   * the person's. What `chats:app-note` says since is laid over them, and a note the agent shows
   * flashes.
   */
  agentNotes?: readonly AppNote[]
  /** Defaults to the app's socket. */
  socket?: AppNoteSocket
  /**
   * Names a page opened to be used rather than picked on, such as the app of a run's test: pointing
   * starts in Browse as it opens. Absent, it keeps the mode it is in, Pick at first.
   */
  opensToUse?: string
  /** The app view a pick is made on. */
  deepLink?: AppDeepLink | null
  /**
   * Show the page a note the agent shows is on, in whichever of the chat's projects it is
   * (`RemoteBrowserStore.showPage`); the note flashes once it settles. Without it the note flashes
   * on the page shown.
   */
  onShowPage?: (page: AppNotePage) => void | Promise<void>
  /** Stop pointing and close the page. */
  onClose: () => void
  /** How the host takes a picture of the page shown; absent, the bar has no Capture. */
  capture?: AppPointingCaptureHost
  /**
   * The chat's in-app browser (`useRemoteBrowser`): while a website is pointed at, the bar offers
   * Record and says why a recording stopped by itself, wherever it is drawn, and names a local
   * address waiting to be allowed.
   */
  browser?: {
    state: Pick<RemoteBrowserState, 'shownId' | 'recording' | 'localAddress'>
    store: Pick<RemoteBrowserStore, 'startRecording'>
  }
}

export type UseAppPointingResult = {
  /** For the pointing bar above the composer (or under the page on a phone). */
  bar: AppPointing
  /** For the app or website view. */
  page: AppPagePointing
  /** For the composer's note rows. */
  linkedNoteId: string | null
  onLinkNote: (id: string | null) => void
  /** A row's Show on page: the note flashes on the page. */
  showNote: (id: string) => void
}

/**
 * One chat pointing at a page: the mode and options the bar changes, the notes the page draws,
 * the row and badge under the pointer, and a note flashing when shown, on its own page first when
 * the agent shows one on another page of the chat. A pick or mark becomes a
 * note through {@link withAppNote}, the one helper every host uses. Capture takes the page's
 * picture on its press and, once its crop is added or cancelled, goes back to the mode before.
 */
export function useAppPointing(options: UseAppPointingOptions): UseAppPointingResult {
  const [mode, setMode] = useState<AppPointingMode>(options.opensToUse ? 'browse' : 'pick')
  const [pointingOptions, setPointingOptions] = useState<AppPointingOptions>(
    APP_POINTING_DEFAULT_OPTIONS,
  )
  const [linkedNoteId, setLinkedNoteId] = useState<string | null>(null)
  const [flashNoteId, setFlashNoteId] = useState<string | null>(null)
  const latest = useRef(options)
  latest.current = options
  const keepPicking = useRef(pointingOptions.keepPicking)
  keepPicking.current = pointingOptions.keepPicking
  const flashTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const gone = useRef(false)

  useEffect(() => {
    gone.current = false
    return () => {
      gone.current = true
      if (flashTimer.current) clearTimeout(flashTimer.current)
    }
  }, [])

  const afterNote = () => {
    if (!keepPicking.current) setMode('browse')
  }

  const beforeCapture = useRef<AppPointingMode>('pick')
  const pageCapture = useAppPageCapture({
    host: options.capture,
    context: options.context,
    projectId: options.projectId,
    deepLink: options.deepLink ?? null,
    source: options.source,
    notes: options.notes,
    onChangeNotes: options.onChangeNotes,
    onEnd: (added) => setMode(added && !keepPicking.current ? 'browse' : beforeCapture.current),
  })
  const capturing = mode === 'capture'
  const leaveCapture = () => {
    pageCapture.cancel()
    setMode(beforeCapture.current)
  }
  const changeMode = (next: AppPointingMode) => {
    if (next === mode) return
    if (next === 'capture') {
      if (!pageCapture.capture) return
      beforeCapture.current = mode
      setMode('capture')
      pageCapture.start()
      return
    }
    if (capturing) pageCapture.cancel()
    setMode(next)
  }
  const offered = !!pageCapture.capture
  const pageKey = `${options.projectId}:${options.source.kind}`
  useEffect(() => {
    if (capturing) leaveCapture()
    // Only another page, or Capture no longer offered, ends a Capture under way.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pageKey, offered])

  useEffect(() => {
    if (options.opensToUse) setMode('browse')
  }, [options.opensToUse])

  const showNote = (id: string) => {
    if (gone.current) return
    if (flashTimer.current) clearTimeout(flashTimer.current)
    setFlashNoteId(id)
    flashTimer.current = setTimeout(() => {
      flashTimer.current = null
      setFlashNoteId(null)
    }, APP_NOTE_FLASH_MS)
  }

  const { notes, agentNotes, source, name, context, socket, browser } = options
  const liveAgentNotes = useLiveAgentAppNotes({
    context,
    agentNotes: agentNotes ?? NO_APP_NOTES,
    onShown: (id, shownPage) => {
      const showPage = latest.current.onShowPage
      if (!shownPage || !showPage) {
        showNote(id)
        return
      }
      const flash = () => showNote(id)
      void Promise.resolve(showPage(shownPage)).then(flash, flash)
    },
    ...(socket ? { socket } : {}),
  })
  const pageNotes = useMemo(() => [...notes, ...liveAgentNotes], [notes, liveAgentNotes])

  return {
    bar: {
      source,
      name: browser && source.kind === 'website' ? remoteBrowserBarName(browser.state, name) : name,
      mode,
      onModeChange: changeMode,
      options: pointingOptions,
      onOptionsChange: setPointingOptions,
      onClose: () => {
        if (capturing) leaveCapture()
        latest.current.onClose()
      },
      ...(pageCapture.capture ? { capture: pageCapture.capture } : {}),
      ...(browser && source.kind === 'website'
        ? {
            recording: remoteBrowserBarRecording(
              browser.state,
              () => void browser.store.startRecording(),
            ),
          }
        : {}),
    },
    page: {
      mode,
      options: pointingOptions,
      ...(pageCapture.capture ? { capture: pageCapture.capture } : {}),
      notes: pageNotes,
      linkedNoteId,
      onLinkNote: setLinkedNoteId,
      flashNoteId,
      onAddNote: (target: AppNoteTarget, comment: string, page?: AppNotePageName) => {
        const current = latest.current
        current.onChangeNotes(
          withAppNote(current.notes, {
            projectId: current.projectId,
            target,
            comment,
            source: current.source,
            deepLink: current.deepLink,
            ...(page ? { page } : {}),
          }),
        )
        afterNote()
      },
      onNoteAdded: afterNote,
    },
    linkedNoteId,
    onLinkNote: setLinkedNoteId,
    showNote,
  }
}
