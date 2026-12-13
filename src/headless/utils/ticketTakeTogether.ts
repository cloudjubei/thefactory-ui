import { TAKE_TOGETHER_SUGGESTIONS, TAKE_TOGETHER_TEXT } from './ticketTakeTogetherConstants'
import type {
  PickedTakePlan,
  TakeTogetherTicket,
  TakeTogetherView,
} from './ticketTakeTogetherTypes'
import type { GroupTicketsState } from './groupTicketTypes'

const SEPARATORS = /[\s,;]+/

/** Every ticket key typed, split by commas or spaces, upper-cased as keys are written, each once. Pure. */
export function ticketKeysOfText(text: string): string[] {
  const keys = text
    .split(SEPARATORS)
    .map((word) => word.trim().toUpperCase())
    .filter(Boolean)
  return [...new Set(keys)]
}

/** The picked tickets once `key` is pressed: picked at the end, or unpicked when it was. Pure. */
export function withPickedTicket(picked: readonly string[], key: string): string[] {
  return picked.includes(key) ? picked.filter((k) => k !== key) : [...picked, key]
}

/**
 * What taking the picked tickets sends: the first in the path, any others
 * taken with it, and the reference tickets — the suggested ones, then those
 * typed — each once, less any taken. Nothing with none picked. Pure.
 */
export function pickedTakePlan(
  picked: readonly string[],
  references: string,
  suggested: readonly string[] = [],
): PickedTakePlan | undefined {
  const [ticketKey, ...alsoTicketKeys] = picked
  if (!ticketKey) return undefined
  const contextTicketKeys = [...new Set([...suggested, ...ticketKeysOfText(references)])].filter(
    (key) => !picked.includes(key),
  )
  return {
    ticketKey,
    body: {
      ...(alsoTicketKeys.length > 0 ? { alsoTicketKeys } : {}),
      ...(contextTicketKeys.length > 0 ? { contextTicketKeys } : {}),
    },
  }
}

/**
 * The reference tickets suggested for the picked tickets: each one's as its
 * page named them once read, its row's until then, merged in the order
 * picked, each once, leaving out the picked and the ones removed. Pure.
 */
export function suggestedReferences(state: {
  picked: readonly string[]
  removed: readonly string[]
  read: Readonly<Record<string, readonly string[]>>
  tickets: readonly Pick<TakeTogetherTicket, 'key' | 'suggestedReferenceKeys'>[]
}): string[] {
  const { picked, removed, read, tickets } = state
  const ofRow = (key: string) => tickets.find((t) => t.key === key)?.suggestedReferenceKeys
  const named = picked.flatMap((key) => read[key] ?? ofRow(key) ?? [])
  return [...new Set(named)].filter((key) => !picked.includes(key) && !removed.includes(key))
}

const typingWord = (text: string): string => text.split(SEPARATORS).pop()?.trim() ?? ''

/**
 * The tickets read here that match the word being typed in the reference
 * field, by key or words, each once, leaving out the picked ones and those
 * typed already. Nothing before a word is typed. Pure.
 */
export function referenceSuggestions(
  tickets: readonly { key: string; summary: string }[],
  text: string,
  picked: readonly string[],
): string[] {
  const word = typingWord(text).toLowerCase()
  if (!word) return []
  const typed = new Set(ticketKeysOfText(text))
  const left = tickets.filter(
    ({ key, summary }) =>
      !picked.includes(key) &&
      !typed.has(key.toUpperCase()) &&
      (key.toLowerCase().startsWith(word) || summary.toLowerCase().includes(word)),
  )
  return [...new Set(left.map((t) => t.key))].slice(0, TAKE_TOGETHER_SUGGESTIONS)
}

/** The reference field once a suggestion is picked: the key in place of the word being typed, ready for the next. Pure. */
export function withReferencePicked(text: string, key: string): string {
  const word = typingWord(text)
  const before = word ? text.slice(0, text.lastIndexOf(word)) : text
  return `${before}${key}, `
}

/**
 * The bar over the Tickets tab while tickets are picked: how many, Take for
 * one and Take together for more, on its way at once once pressed, and the
 * reference tickets field with the suggested ones to remove and the tickets
 * read here to pick from. Nothing while none is picked. Pure.
 */
export function takeTogetherView(
  state: Pick<
    GroupTicketsState,
    'picked' | 'references' | 'starting' | 'referencesRead' | 'referencesRemoved'
  > & {
    tickets: readonly TakeTogetherTicket[]
  },
): TakeTogetherView | undefined {
  const { picked, references, starting, tickets } = state
  if (picked.length === 0) return undefined
  const taking = starting?.action === 'plan' && picked.includes(starting.key)
  const together = picked.length > 1
  const suggested = suggestedReferences({
    picked,
    removed: state.referencesRemoved,
    read: state.referencesRead,
    tickets,
  })
  return {
    label: TAKE_TOGETHER_TEXT.bar,
    keys: [...picked],
    line: TAKE_TOGETHER_TEXT.picked(picked.length),
    ...(together ? {} : { hint: TAKE_TOGETHER_TEXT.pickOneMore }),
    canTake: starting === undefined,
    taking,
    button: taking
      ? TAKE_TOGETHER_TEXT.taking
      : together
        ? TAKE_TOGETHER_TEXT.take
        : TAKE_TOGETHER_TEXT.takeOne,
    clear: TAKE_TOGETHER_TEXT.clear,
    references: {
      text: references,
      keys: ticketKeysOfText(references),
      suggestions: referenceSuggestions(tickets, references, [...picked, ...suggested]),
      suggested,
      label: TAKE_TOGETHER_TEXT.references,
      placeholder: TAKE_TOGETHER_TEXT.referencesHint,
      note: TAKE_TOGETHER_TEXT.referencesNote,
    },
  }
}
