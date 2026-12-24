import {
  LINKED_TEXT_ADDRESS,
  LINKED_TEXT_CLOSERS,
  LINKED_TEXT_FOREIGN_SITE,
  LINKED_TEXT_OWN_DEVICE_SITE,
  LINKED_TEXT_PLAIN_SITE,
  LINKED_TEXT_PUNYCODE_SITE,
  LINKED_TEXT_SHORTENED,
  LINKED_TEXT_TRAILING_MARKS,
} from './linkedTextConstants'
import type { LinkedTextPart } from './linkedTextTypes'

/**
 * Where the page an address names ends in it: before the marks that end a
 * sentence after it and the closing brackets it never opened. `undefined` when
 * it runs into the mark of a shortened reason, as it then opens no page.
 */
function pageEnd(address: string): number | undefined {
  const unopened = new Map<string, number>()
  for (const [closer, opener] of Object.entries(LINKED_TEXT_CLOSERS)) {
    unopened.set(closer, address.split(closer).length - address.split(opener).length)
  }
  let end = address.length
  while (end > 0) {
    const last = address.charAt(end - 1)
    if (last === LINKED_TEXT_SHORTENED) return undefined
    const surplus = unopened.get(last) ?? 0
    if (surplus > 0) unopened.set(last, surplus - 1)
    else if (!LINKED_TEXT_TRAILING_MARKS.includes(last)) break
    end -= 1
  }
  return end
}

/**
 * The link to the page at `address` as a browser reads it: opened at the
 * address the browser would open, named by the site that address is on.
 * `undefined` when no browser reads a site from it, when that site is the
 * device the link is opened on, or when it is written in, or read as, anything
 * but plain ASCII, so it cannot pass for another site.
 */
function pageLink(address: string): LinkedTextPart | undefined {
  if (LINKED_TEXT_FOREIGN_SITE.test(address) || !URL.canParse(address)) return undefined
  const { href, hostname } = new URL(address)
  const site = hostname.toLowerCase()
  if (!LINKED_TEXT_PLAIN_SITE.test(site) || LINKED_TEXT_PUNYCODE_SITE.test(site)) return undefined
  if (LINKED_TEXT_OWN_DEVICE_SITE.test(site)) return undefined
  return { kind: 'link', url: href, label: site }
}

/**
 * Text cut into its words and the web pages it names, in order, so a screen
 * can show each page as a link the person opens: a failed sign-in that names
 * the page to verify an account on, for one. A page is named by the site it
 * opens, and the marks that end a sentence after it stay in the words; an
 * address cut short, one of the device itself, or one whose site could pass for
 * another stays in the words too. Pure.
 */
export function linkedTextParts(text: string): LinkedTextPart[] {
  const parts: LinkedTextPart[] = []
  let at = 0
  const addresses = new RegExp(LINKED_TEXT_ADDRESS.source, `${LINKED_TEXT_ADDRESS.flags}g`)
  for (const match of text.matchAll(addresses)) {
    const end = pageEnd(match[0])
    if (end === undefined) continue
    const link = pageLink(match[0].slice(0, end))
    if (!link) continue
    if (match.index > at) parts.push({ kind: 'text', text: text.slice(at, match.index) })
    parts.push(link)
    at = match.index + end
  }
  if (at < text.length) parts.push({ kind: 'text', text: text.slice(at) })
  return parts
}
