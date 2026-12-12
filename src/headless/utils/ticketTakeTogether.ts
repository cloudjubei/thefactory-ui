import { TAKE_TOGETHER_SUGGESTIONS, TAKE_TOGETHER_TEXT } from './ticketTakeTogetherConstants'
import type { TakeTogetherPlan, TakeTogetherView } from './ticketTakeTogetherTypes'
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
 * What taking the picked tickets together sends: the first in the path, the
 * rest taken with it, and the reference tickets typed, less any taken.
 * Nothing with fewer than two picked. Pure.
 */
export function takeTogetherPlan(
  picked: readonly string[],
  references: string,
): TakeTogetherPlan | undefined {
  const [ticketKey, ...alsoTicketKeys] = picked
  if (!ticketKey || alsoTicketKeys.length === 0) return undefined
  const contextTicketKeys = ticketKeysOfText(references).filter((key) => !picked.includes(key))
  return {
    ticketKey,
    body: { alsoTicketKeys, ...(contextTicketKeys.length > 0 ? { contextTicketKeys } : {}) },
  }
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
 * The bar over the Tickets tab while tickets are picked: how many, Take
 * together once two are, on its way at once once pressed, and the reference
 * tickets field with the tickets read here to pick from. Nothing while none
 * is picked. Pure.
 */
export function takeTogetherView(
  state: Pick<GroupTicketsState, 'picked' | 'references' | 'starting'> & {
    tickets: readonly { key: string; summary: string }[]
  },
): TakeTogetherView | undefined {
  const { picked, references, starting, tickets } = state
  if (picked.length === 0) return undefined
  const taking = starting?.action === 'plan' && (starting.alsoKeys?.length ?? 0) > 0
  const enough = picked.length > 1
  return {
    keys: [...picked],
    line: TAKE_TOGETHER_TEXT.picked(picked.length),
    ...(enough ? {} : { hint: TAKE_TOGETHER_TEXT.pickOneMore }),
    canTake: enough && starting === undefined,
    taking,
    button: taking ? TAKE_TOGETHER_TEXT.taking : TAKE_TOGETHER_TEXT.take,
    clear: TAKE_TOGETHER_TEXT.clear,
    references: {
      text: references,
      keys: ticketKeysOfText(references),
      suggestions: referenceSuggestions(tickets, references, picked),
      label: TAKE_TOGETHER_TEXT.references,
      placeholder: TAKE_TOGETHER_TEXT.referencesHint,
      note: TAKE_TOGETHER_TEXT.referencesNote,
    },
  }
}
