/**
 * A web address in running text: http or https in any case, up to the first
 * space, quote, angle, backtick or bar. Holds no place between uses: read it
 * through a copy of its own.
 */
export const LINKED_TEXT_ADDRESS = /https?:\/\/[^\s<>"'`|]+/i

/** Marks that end a sentence, a quote or an emphasis right after an address rather than belong to it. */
export const LINKED_TEXT_TRAILING_MARKS = '.,;:!?*”’»'

/** Each closing bracket by the one that opens it: an address ends before a closing bracket it never opened. */
export const LINKED_TEXT_CLOSERS: Readonly<Record<string, string>> = {
  ')': '(',
  ']': '[',
  '}': '{',
}

/** The mark a shortened reason ends in: an address that runs into it was cut short and opens no page. */
export const LINKED_TEXT_SHORTENED = '…'

/** An address whose site, as written, holds more than plain ASCII: a look-alike letter, slash or dot. */
export const LINKED_TEXT_FOREIGN_SITE = /^[A-Za-z]+:[/\\]*[^/\\?#]*\P{ASCII}/u

/** A site, as a browser reads it, in plain ASCII letters, digits, dots, hyphens and underscores, or an IPv6 address. */
export const LINKED_TEXT_PLAIN_SITE = /^[a-z0-9._-]+$|^\[[0-9a-f:.]+\]$/

/**
 * A site that is the device a link is opened on, as a browser reads it:
 * localhost and names under it, 127.0.0.0/8, `[::1]`, and 0.0.0.0 and `[::]`,
 * which a server names for every address it listens on; the IPv4 ones written
 * as IPv6 too. A tool that ran elsewhere, a sandbox for one, names itself by
 * it, and it opens nothing there.
 */
export const LINKED_TEXT_OWN_DEVICE_SITE =
  /^(?:(?:.+\.)?localhost\.?|127(?:\.\d+){3}|0\.0\.0\.0|\[::1?\]|\[::ffff:(?:7f[0-9a-f]{2}:[0-9a-f]{1,4}|0:0)\])$/

/** A site with a label in Punycode: a name in other letters, spelt in ASCII. */
export const LINKED_TEXT_PUNYCODE_SITE = /(?:^|\.)xn--/
