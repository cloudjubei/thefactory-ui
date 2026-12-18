import { useEffect, useMemo, useRef, useState } from 'react'
import type { ChatAppNoteKind, ChatAppNoteTarget } from 'thefactory-tools/types'
import { getChatContextKey } from 'thefactory-tools/utils'
import { readChatAttachmentMedia, type ChatAttachmentMedia } from '../api/attachmentMediaApi'
import { useOptionalApi } from '../api/ApiContext'
import type { ChatContext } from '../api/generated'
import { liveAgentAppNoteReplies } from '../utils/appNoteChanges'
import { withAppNote } from '../utils/appNotes'
import { APP_NOTE_FLASH_MS, APP_POINTING_TEXT, NO_AGENT_REPLIES } from '../utils/appNotesConstants'
import type {
  AppNote,
  AppNoteSocket,
  AppNoteSource,
  AppPointingMode,
  AttachmentPlace,
} from '../utils/appNotesTypes'
import {
  attachmentFileNotes,
  attachmentMediaOn,
  attachmentNoteSource,
  attachmentPlaceOf,
  attachmentPointingAdapter,
  attachmentPointingFirstMode,
  attachmentPointingModes,
  attachmentPointingPlace,
  attachmentWithPagesVisited,
} from '../utils/attachmentPointing'
import { attachedHtmlNoteSource } from '../utils/attachedHtmlFrame'
import type { AttachedHtmlFrameState } from '../utils/attachedHtmlFrameTypes'
import type {
  AttachmentEarlierNotes,
  AttachmentFile,
  AttachmentFileNotes,
  AttachmentLeftFile,
  AttachmentNoteDraft,
  AttachmentPointingAdapter,
  AttachmentPointingModeEntry,
} from '../utils/attachmentPointingTypes'
import {
  REMOTE_BROWSER_AGENT_CLEAR_MS,
  REMOTE_BROWSER_EVENT,
} from '../utils/remoteBrowserConstants'
import type {
  RemoteBrowserAgentActivity,
  RemoteBrowserAgentActivityEvent,
} from '../utils/remoteBrowserTypes'
import { momentWithPage } from '../utils/recordingPages'
import { useLiveAgentAppNoteChanges } from './useLiveAgentAppNotes'

/** A file's signed address as the viewer loads it. */
export type AttachmentMediaState =
  | { status: 'loading' }
  | { status: 'ready'; media: ChatAttachmentMedia }
  | { status: 'failed'; error: string }

export type UseAttachmentPointingOptions = {
  attachment: AttachmentFile
  /** The chat it is attached in: a project, group or Overseer chat. */
  context: ChatContext
  /** The chat's project, or empty in a group or Overseer chat (a note on a file needs none). */
  projectId: string
  /** The composer's notes, on every file and page. */
  notes: readonly AppNote[]
  onChangeNotes: (notes: AppNote[]) => void
  /**
   * The agent's stored replies' notes, one list per reply (`agentAppNoteReplies(messages)`), so
   * each keeps its number in its reply; live changes are laid over.
   */
  agentReplies?: readonly (readonly AppNote[])[]
  /** Point at it was pressed: Pick or Mark is ready. Otherwise the file is only shown (Browse). */
  pointing: boolean
  /** Opens at a note's place, or where the agent showed it. */
  initialPlace?: AttachmentPlace
  /** Defaults to the app's socket. */
  socket?: AppNoteSocket
  /** A fixed answer instead of asking the backend, for showcase scenes. */
  fixedMedia?: ChatAttachmentMedia
  /**
   * An HTML file's frame as the viewer follows it (`nextAttachedHtmlFrame`): once its page left the
   * file, the bar points at that page and notes made then are on it. Other files have none.
   */
  frame?: AttachedHtmlFrameState
  /**
   * A sent message's notes on the file (`sentNoteFileNotes`): drawn, flagged, ticked and shown in
   * place of the composer's and the agent's, each with the message's number. The composer is
   * never touched by them.
   */
  messageNotes?: AttachmentFileNotes
  /**
   * Pointing again from a sent note (`chatFileEarlierNotes`): the notes already sent on the file,
   * listed faded under Earlier and drawn dimmed, never mixed with the new ones.
   */
  earlier?: AttachmentEarlierNotes
}

/** What a viewer of one attached file draws and does, pointing or not. */
export type AttachmentPointing = {
  attachment: AttachmentFile
  media: AttachmentMediaState
  /** The moment, page or line the viewer is at. */
  place: AttachmentPlace
  setPlace: (place: AttachmentPlace) => void
  mode: AppPointingMode
  modes: AttachmentPointingModeEntry[]
  setMode: (mode: AppPointingMode) => void
  /** The hint under the bar's title for the mode on this file. */
  hint: string
  /** `Pointing at pricing-spec.pdf`, or `Pointing at acme.com/pricing` once an HTML file left it. */
  title: string
  /** Set once an HTML file's page left the file: the header's caption, the bar's where line, the way back. */
  left: AttachmentLeftFile | null
  /** Turns a drag into a target and back, for images, videos and pages; none for lines and HTML. */
  adapter: AttachmentPointingAdapter | undefined
  /** A pick, mark or capture waiting for its comment in the note box. */
  draft: AttachmentNoteDraft | null
  startDraft: (target: ChatAppNoteTarget, kind?: ChatAppNoteKind) => void
  cancelDraft: () => void
  /** Keeps the draft with its comment as a composer note (and its picture, if the viewer cropped one). */
  addNote: (comment: string, screenshotFile?: string) => void
  /**
   * The notes on this file: the composer's and the agent's, and how many are elsewhere. None are
   * drawn while an HTML file's page has left the file: their boxes belong to the file.
   */
  notes: AttachmentFileNotes
  linkedNoteId: string | null
  onLinkNote: (id: string | null) => void
  /** A note shown just now: it flashes. */
  flashNoteId: string | null
  /** The note shown last, kept once its flash is over: a shared flag goes on from it. */
  shownNoteId: string | null
  /** Goes to a note's place and flashes it. */
  showNote: (id: string) => void
  /** What the agent is doing on this file now, while it does it. */
  agentActivity: RemoteBrowserAgentActivity | null
}

const KIND_TITLES: Record<ChatAppNoteKind, (number: number) => string> = {
  pick: APP_POINTING_TEXT.pickTitle,
  mark: APP_POINTING_TEXT.markTitle,
  capture: APP_POINTING_TEXT.captureTitle,
}

function sourceOf(options: UseAttachmentPointingOptions): AppNoteSource {
  const file = attachmentNoteSource(options.attachment)
  return options.frame ? attachedHtmlNoteSource(options.frame, file) : file
}

function kindOfMode(mode: AppPointingMode, target: ChatAppNoteTarget): ChatAppNoteKind {
  if (mode === 'capture') return 'capture'
  return mode === 'pick' && target.kind === 'element' ? 'pick' : 'mark'
}

/**
 * One chat pointing at one of its files, as `useAppPointing` does at a page: the file's signed
 * address (with a PDF's pages or a text file's lines), the place the viewer is at, the mode and
 * its hint for that kind of file, a pick, mark or capture waiting for its comment, the file's notes
 * (the composer's and the agent's, live), the note under the pointer and the one flashing, and what
 * the agent does on the file now. A note is made through `withAppNote`, the one helper every host
 * uses, on the file (or where an HTML file went).
 */
export function useAttachmentPointing(options: UseAttachmentPointingOptions): AttachmentPointing {
  const { context, socket } = options
  const app = useOptionalApi()
  const usedSocket = socket ?? app?.ws
  const chatKey = getChatContextKey(context)
  const latest = useRef(options)
  latest.current = options
  const [media, setMedia] = useState<AttachmentMediaState>(
    options.fixedMedia ? { status: 'ready', media: options.fixedMedia } : { status: 'loading' },
  )
  const answered = media.status === 'ready' ? media.media.pagesVisited : undefined
  const attachment = useMemo(
    () => attachmentWithPagesVisited(options.attachment, answered),
    [options.attachment, answered],
  )
  const attachmentRef = useRef(attachment)
  attachmentRef.current = attachment
  const [place, setPlace] = useState<AttachmentPlace>(options.initialPlace ?? {})
  const [chosenMode, setModeState] = useState<AppPointingMode>(
    options.pointing ? attachmentPointingFirstMode(attachment) : 'browse',
  )
  const [draft, setDraft] = useState<AttachmentNoteDraft | null>(null)
  const draftKind = useRef<ChatAppNoteKind>('mark')
  const [linkedNoteId, setLinkedNoteId] = useState<string | null>(null)
  const [flashNoteId, setFlashNoteId] = useState<string | null>(null)
  const [shownNoteId, setShownNoteId] = useState<string | null>(null)
  const [agentActivity, setAgentActivity] = useState<RemoteBrowserAgentActivity | null>(null)
  const flashTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const clearTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(
    () => () => {
      if (flashTimer.current) clearTimeout(flashTimer.current)
      if (clearTimer.current) clearTimeout(clearTimer.current)
    },
    [],
  )

  useEffect(() => {
    if (options.pointing) {
      setModeState((now) => (now === 'browse' ? attachmentPointingFirstMode(attachment) : now))
      return
    }
    setModeState('browse')
    setDraft(null)
  }, [options.pointing, attachment])

  const fixedMedia = options.fixedMedia
  useEffect(() => {
    if (fixedMedia) {
      setMedia({ status: 'ready', media: fixedMedia })
      return
    }
    let live = true
    setMedia({ status: 'loading' })
    readChatAttachmentMedia(context, attachment.file).then(
      (answer) => {
        if (live)
          setMedia({ status: 'ready', media: attachmentMediaOn(answer, app?.apiBaseUrl ?? null) })
      },
      (err: unknown) => {
        if (live)
          setMedia({ status: 'failed', error: err instanceof Error ? err.message : String(err) })
      },
    )
    return () => {
      live = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chatKey, attachment.file, fixedMedia, app?.apiBaseUrl])

  const flash = (id: string) => {
    if (flashTimer.current) clearTimeout(flashTimer.current)
    setFlashNoteId(id)
    flashTimer.current = setTimeout(() => {
      flashTimer.current = null
      setFlashNoteId(null)
    }, APP_NOTE_FLASH_MS)
  }

  const liveChanges = useLiveAgentAppNoteChanges({
    context,
    onShown: (id) => showNoteRef.current(id),
    ...(socket ? { socket } : {}),
  })
  const storedReplies = options.agentReplies ?? NO_AGENT_REPLIES
  const agentReplies = useMemo(
    () => liveAgentAppNoteReplies(storedReplies, liveChanges),
    [storedReplies, liveChanges],
  )
  const pointingPlace = attachmentPointingPlace(attachment, sourceOf(options))
  const leftFile = !!pointingPlace.left
  const messageNotes = options.messageNotes
  const earlier = options.earlier
  const notes = useMemo(() => {
    const onFile = messageNotes ?? attachmentFileNotes(options.notes, agentReplies, attachment.file)
    const withEarlier = earlier ? { ...onFile, earlier } : onFile
    return leftFile
      ? {
          ...withEarlier,
          drawn: [],
          ...(earlier ? { earlier: { ...earlier, drawn: [] } } : {}),
        }
      : withEarlier
  }, [messageNotes, options.notes, agentReplies, attachment.file, leftFile, earlier])

  const showNote = (id: string) => {
    const shown = [
      ...(latest.current.messageNotes?.drawn ?? [...latest.current.notes, ...agentReplies.flat()]),
      ...(latest.current.earlier?.drawn ?? []),
    ]
    const note = shown.find((one) => one.id === id)
    if (!note || note.source?.kind !== 'attachment' || note.source.file !== attachment.file) return
    setPlace((now) => ({ ...now, ...attachmentPlaceOf(note.targets[0]) }))
    setShownNoteId(id)
    flash(id)
  }
  const showNoteRef = useRef(showNote)
  showNoteRef.current = showNote

  useEffect(() => {
    if (!usedSocket) return
    return usedSocket.on(REMOTE_BROWSER_EVENT.agentActivity, (data: unknown) => {
      const event = data as RemoteBrowserAgentActivityEvent | null
      const activity = event?.activity
      if (!event || event.chatKey !== chatKey || activity?.file !== attachment.file) return
      if (clearTimer.current) clearTimeout(clearTimer.current)
      if (activity.phase === 'start') {
        setAgentActivity(activity)
        const at = activity.rect
        if (at?.timeSec !== undefined || at?.page !== undefined || activity.lines)
          setPlace((now) => ({
            ...now,
            ...(at?.timeSec !== undefined ? { timeSec: at.timeSec } : {}),
            ...(at?.page !== undefined ? { page: at.page } : {}),
            ...(activity.lines ? { line: activity.lines.startLine } : {}),
          }))
        return
      }
      clearTimer.current = setTimeout(() => {
        clearTimer.current = null
        setAgentActivity(null)
      }, REMOTE_BROWSER_AGENT_CLEAR_MS)
    })
  }, [usedSocket, chatKey, attachment.file])

  const modes = useMemo(
    () => attachmentPointingModes(attachment, !leftFile),
    [attachment, leftFile],
  )
  const mode = modes.some((entry) => entry.value === chosenMode)
    ? chosenMode
    : (modes.find((entry) => entry.value !== 'browse')?.value ?? 'browse')
  const setMode = (next: AppPointingMode) => {
    if (!modes.some((entry) => entry.value === next)) return
    setDraft(null)
    setModeState(next)
  }

  const composerCount = options.notes.filter((note) => note.author !== 'agent').length
  const startDraft = (target: ChatAppNoteTarget, kind?: ChatAppNoteKind) => {
    const made = kind ?? kindOfMode(mode, target)
    draftKind.current = made
    setDraft({ target, title: KIND_TITLES[made](composerCount + 1) })
  }

  const addNote = (comment: string, screenshotFile?: string) => {
    if (!draft) return
    const current = latest.current
    current.onChangeNotes(
      withAppNote(current.notes, {
        projectId: current.projectId,
        target: momentWithPage(draft.target, attachmentRef.current.pagesVisited),
        comment,
        source: sourceOf(current),
        kind: draftKind.current,
        ...(screenshotFile ? { screenshotFile } : {}),
      }),
    )
    setDraft(null)
  }

  return {
    attachment,
    media,
    place,
    setPlace,
    mode,
    modes,
    setMode,
    hint: modes.find((entry) => entry.value === mode)?.hint ?? '',
    title: pointingPlace.title,
    left: pointingPlace.left,
    adapter: attachmentPointingAdapter(attachment.viewer),
    draft,
    startDraft,
    cancelDraft: () => setDraft(null),
    addNote,
    notes,
    linkedNoteId,
    onLinkNote: setLinkedNoteId,
    flashNoteId,
    shownNoteId,
    showNote,
    agentActivity,
  }
}
