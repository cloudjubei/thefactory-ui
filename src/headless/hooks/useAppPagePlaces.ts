import { useEffect, useRef, useState } from 'react'
import { appNoteRect, appPageMarks, appPageTitle } from '../utils/appNotes'
import { APP_PAGE_RELOCATE_SETTLE_MS } from '../utils/appNotesConstants'
import type {
  AppNote,
  AppNoteBox,
  AppNotePageName,
  AppPageFound,
  AppPageMark,
} from '../utils/appNotesTypes'

export type UseAppPagePlacesOptions = {
  /** The app view's host calls (`AppCaptureRequests`); `null` before the view is mounted. */
  requests: { locate: (selectors: readonly string[]) => Promise<AppPageFound> } | null
  /** The chat's notes: badges number over all of them. */
  notes: readonly AppNote[]
  /** Whether a note was made on this page; only those are drawn and placed. Every note when left out. */
  onPage?: (note: AppNote) => boolean
  /** The address the app is served from: a route is read past it. */
  url: string | undefined
  /** Changes when the app loads again. */
  mountKey: string
}

export type UseAppPagePlacesResult = {
  /** The notes as the page draws them, each where it sits now when the app says so. */
  marks: AppPageMark[]
  /** The page changed size: place the notes again once it settles. */
  relocate: () => void
  /** Read the page now, so a note about to be written can name it. */
  readPage: () => void
  /** The page's name as the app last said it, for a note written now. */
  pageName: () => AppNotePageName | undefined
}

type Placed = { selector: string; id: string }

const everyNote = () => true

function placedOf(notes: readonly AppNote[]): Placed[] {
  return notes.flatMap((note) => {
    const target = note.targets.find((item) => item.kind === 'element')
    return target?.kind === 'element' ? [{ id: note.id, selector: target.selector }] : []
  })
}

/**
 * Where an app page's notes sit now. A note keeps the box it was made with until the app says
 * where its element is: when notes come or go, when the app loads, and once a resize settles. An
 * element the app no longer shows leaves its note off the page. The same answer names the page, so
 * a note written on it reads `Pick · Billing`.
 */
export function useAppPagePlaces({
  requests,
  notes: allNotes,
  onPage = everyNote,
  url,
  mountKey,
}: UseAppPagePlacesOptions): UseAppPagePlacesResult {
  const notes = allNotes.filter(onPage)
  const [places, setPlaces] = useState<ReadonlyMap<string, AppNoteBox | null>>(() => new Map())
  const page = useRef<AppNotePageName | undefined>(undefined)
  const latest = useRef({ requests, notes, url })
  latest.current = { requests, notes, url }
  const asked = useRef(0)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const gone = useRef(false)

  const ask = () => {
    const current = latest.current
    if (!current.requests || gone.current) return
    const placed = placedOf(current.notes)
    const call = ++asked.current
    current.requests.locate(placed.map((item) => item.selector)).then(
      (found) => {
        if (gone.current || call !== asked.current) return
        const title = appPageTitle(found, latest.current.url)
        page.current = title ? { title } : undefined
        setPlaces(new Map(placed.map((item, index) => [item.id, found.rects[index] ?? null])))
      },
      () => {},
    )
  }

  const noteKey = placedOf(notes)
    .map((item) => `${item.id}:${item.selector}`)
    .join('\n')
  useEffect(() => {
    ask()
  }, [noteKey, mountKey, url, requests])

  useEffect(() => {
    gone.current = false
    return () => {
      gone.current = true
      if (timer.current) clearTimeout(timer.current)
    }
  }, [])

  return {
    marks: appPageMarks(allNotes, (note) =>
      !onPage(note)
        ? null
        : places.has(note.id)
          ? (places.get(note.id) ?? null)
          : appNoteRect(note),
    ),
    relocate: () => {
      if (timer.current) clearTimeout(timer.current)
      timer.current = setTimeout(() => {
        timer.current = null
        ask()
      }, APP_PAGE_RELOCATE_SETTLE_MS)
    },
    readPage: ask,
    pageName: () => page.current,
  }
}
