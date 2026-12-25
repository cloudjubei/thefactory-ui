import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from 'react'

import { StopDraftStore } from '../hooks/stopDraftStore'
import type { StopDraftForm, StopPlace, UnsentStopDraft } from '../utils/stopDraftTypes'

const StopDraftsContext = createContext<
  { store: StopDraftStore; stop: string | undefined } | undefined
>(undefined)

const silent = () => () => {}
const nothing = () => undefined

/**
 * Keeps what a person has open at a stop above the cards that show it. Wrap
 * the whole page or panel, not a card: words outlive a card that is gone while
 * the run goes on to its next stop. `stop` is the stop shown, `undefined`
 * while there is none, and `place` whose it is, so words written for one
 * feature say so at another's; `owner` is the page they belong to — another
 * starts empty, and the first has its own again when it is back.
 */
export function StopDrafts({
  stop,
  place,
  owner = '',
  children,
}: {
  stop: string | undefined
  place?: StopPlace | undefined
  owner?: string
  children: ReactNode
}) {
  const [stores] = useState(() => new Map<string, StopDraftStore>())
  const store = stores.get(owner) ?? new StopDraftStore()
  stores.set(owner, store)
  const placeId = place?.id
  const label = place?.label
  useLayoutEffect(
    () => store.moved(stop, placeId ? { id: placeId, ...(label ? { label } : {}) } : undefined),
    [store, stop, placeId, label],
  )
  const value = useMemo(() => ({ store, stop }), [store, stop])
  return <StopDraftsContext.Provider value={value}>{children}</StopDraftsContext.Provider>
}

/**
 * Says what this field, form or question holds while it is `open`, so its words
 * are kept when the stop changes or the answer they go with is refused. With a
 * `form`, what it stood at comes back to {@link useStopFormBack}: its value
 * keeps its identity while nothing in it changes.
 */
export function useStopDraft({
  open,
  words = '',
  form,
}: {
  open: boolean
  words?: string
  form?: StopDraftForm
}): void {
  const store = useContext(StopDraftsContext)?.store
  const id = useId()
  const name = form?.name
  const value = form?.value
  useEffect(
    () =>
      store?.report(
        id,
        open ? { words, ...(name === undefined ? {} : { form: { name, value } }) } : undefined,
      ),
    [store, id, open, words, name, value],
  )
  useEffect(() => () => store?.report(id, undefined), [store, id])
}

/** The form its answer was refused with at this stop, for a composer opening again to start from. */
export function useStopFormBack<T>(name: string): T | undefined {
  const at = useContext(StopDraftsContext)
  const [back] = useState(() => at?.store.formBack(name, at.stop) as T | undefined)
  return back
}

/**
 * A form open at a stop, as its composer keeps it: from where its answer was
 * refused at this stop, else from `start`, with its words kept meanwhile.
 */
export function useStopForm<T>(
  name: string,
  start: (back: T | undefined) => T,
  wordsOf: (value: T) => string,
): [T, Dispatch<SetStateAction<T>>] {
  const back = useStopFormBack<T>(name)
  const [value, setValue] = useState<T>(() => start(back))
  useStopDraft({ open: true, words: wordsOf(value), form: { name, value } })
  return [value, setValue]
}

/** Words kept from a stop that changed, for a note field to start with: they are taken up as it opens. */
export function useUnsentWords(wanted = true): string {
  const store = useContext(StopDraftsContext)?.store
  const [words] = useState(() => (wanted ? (store?.toStartWith() ?? '') : ''))
  useEffect(() => {
    if (words) store?.drop()
  }, [store, words])
  return words
}

/** What was not sent when the stop changed, and putting it away. */
export function useUnsentStopDraft(): { unsent: UnsentStopDraft | undefined; drop: () => void } {
  const store = useContext(StopDraftsContext)?.store
  const unsent = useSyncExternalStore(
    store?.subscribe ?? silent,
    store?.unsent ?? nothing,
    store?.unsent ?? nothing,
  )
  const drop = useCallback(() => store?.drop(), [store])
  return { unsent, drop }
}

/**
 * Marks what is open as sent with the answer on its way: `false`, or a failure,
 * says it was refused, and gives the words back.
 */
export function useStopDraftSent(): (sending: Promise<unknown> | void) => void {
  const store = useContext(StopDraftsContext)?.store
  return useCallback((sending) => store?.sent(sending), [store])
}
