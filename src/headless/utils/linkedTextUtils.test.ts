import { afterEach, describe, expect, it, vi } from 'vitest'

import { LINKED_TEXT_ADDRESS } from './linkedTextConstants'
import type { LinkedTextPart } from './linkedTextTypes'
import { linkedTextParts } from './linkedTextUtils'

const words = (text: string): LinkedTextPart[] => [{ kind: 'text', text }]

const SETUP: LinkedTextPart = {
  kind: 'link',
  url: 'https://example.com/setup',
  label: 'example.com',
}

const READER = URL

/** An address reader that keeps a site's capitals, as the phone's does. */
class CaseKeepingReader {
  static canParse(address: string): boolean {
    return READER.canParse(address)
  }

  readonly href: string
  readonly hostname: string

  constructor(address: string) {
    const url = new READER(address)
    this.href = url.href
    this.hostname = url.hostname.toUpperCase()
  }
}

describe('linkedTextParts', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('keeps text that names no page as one piece', () => {
    expect(linkedTextParts('The login exited before it saved a credential.')).toEqual([
      { kind: 'text', text: 'The login exited before it saved a credential.' },
    ])
  })

  it('makes the page a failed sign-in names a link, named by its site, with the words around it', () => {
    const page =
      'https://accounts.google.com/v3/signin/continue?plt=x&continue=https://developers.google.com/gemini-code-assist/auth/auth_success_gemini&authuser'
    expect(
      linkedTextParts(
        `Antigravity sign-in stopped: Account verification is required. Verify your account to continue. (${page})`,
      ),
    ).toEqual([
      {
        kind: 'text',
        text: 'Antigravity sign-in stopped: Account verification is required. Verify your account to continue. (',
      },
      { kind: 'link', url: page, label: 'accounts.google.com' },
      { kind: 'text', text: ')' },
    ])
  })

  it('leaves the marks that end a sentence after an address in the words', () => {
    expect(linkedTextParts('Open https://example.com/a.')).toEqual([
      { kind: 'text', text: 'Open ' },
      { kind: 'link', url: 'https://example.com/a', label: 'example.com' },
      { kind: 'text', text: '.' },
    ])
  })

  it('links each of several pages, whatever their port', () => {
    expect(linkedTextParts('See https://a.example/x or http://b.example:8080/y')).toEqual([
      { kind: 'text', text: 'See ' },
      { kind: 'link', url: 'https://a.example/x', label: 'a.example' },
      { kind: 'text', text: ' or ' },
      { kind: 'link', url: 'http://b.example:8080/y', label: 'b.example' },
    ])
  })

  it('names the site without the sign-in part an address carries', () => {
    expect(linkedTextParts('https://someone:secret@c.example/z')).toEqual([
      { kind: 'link', url: 'https://someone:secret@c.example/z', label: 'c.example' },
    ])
  })

  it('is nothing for no text', () => {
    expect(linkedTextParts('')).toEqual([])
  })

  it.each<[string, string, LinkedTextPart[]]>([
    [
      'a backslash before its sign-in part',
      'Verify at https://evil.example\\@accounts.google.com/v3/signin now.',
      [
        { kind: 'text', text: 'Verify at ' },
        {
          kind: 'link',
          url: 'https://evil.example/@accounts.google.com/v3/signin',
          label: 'evil.example',
        },
        { kind: 'text', text: ' now.' },
      ],
    ],
    [
      'a backslash before letters of another script',
      'https://evil.example\\аccounts.google.com',
      [
        {
          kind: 'link',
          url: 'https://evil.example/%D0%B0ccounts.google.com',
          label: 'evil.example',
        },
      ],
    ],
    [
      'more than one @',
      'https://x@accounts.google.com@evil.example/v3/signin',
      [
        {
          kind: 'link',
          url: 'https://x%40accounts.google.com@evil.example/v3/signin',
          label: 'evil.example',
        },
      ],
    ],
  ])(
    'names a page by the site it opens, never a site its address only spells, with %s',
    (_, text, parts) => {
      expect(linkedTextParts(text)).toEqual(parts)
    },
  )

  it.each([
    ['a look-alike letter', 'https://аccounts.google.com/v3/signin'],
    ['a look-alike slash', 'Open https://accounts.google.com∕evil.example/ to continue'],
    ['wide letters', '(https://ｅｖｉｌ.example/verify)'],
    ['letters written as %', 'https://%D0%B0ccounts.google.com/ and try again'],
    ['a Punycode label', 'See https://xn--ccounts-1fg.google.com/v3/signin.'],
    ['a Punycode label past its first', 'https://accounts.xn--ggle-55da.com/v3/signin'],
    ['a Punycode label no browser reads', 'https://xn--a.example/'],
    ['marks no site name holds', 'https://accounts.google.com&evil.example/signin'],
  ])('leaves an address in the words when its site holds %s', (_, text) => {
    expect(linkedTextParts(text)).toEqual(words(text))
  })

  it.each([
    ['javascript:', 'Run javascript:alert(1) now'],
    ['data:', 'data:text/html,<script>alert(1)</script>'],
    ['file:', 'Saved to file:///Users/someone/.config/auth.json'],
    ['smb:', 'Mount smb://files.example/share first.'],
    ['ftp:', '(ftp://files.example/pub)'],
  ])('never links an address that is no web page: %s', (_, text) => {
    expect(linkedTextParts(text)).toEqual(words(text))
  })

  it.each([
    ['localhost', 'Open http://localhost:1455/auth/callback to finish.'],
    ['localhost in capitals', 'https://LOCALHOST/ready'],
    ['localhost with its closing dot', '(http://localhost.:3000)'],
    ['a name under localhost', 'See http://app.localhost:5173/, then sign in'],
    ['127.0.0.1', 'Listening on http://127.0.0.1:8976.'],
    ['another 127 address', 'http://127.8.4.2/status'],
    ['a shortened 127 address', 'Nothing answers at http://127.1:3000/'],
    ['127.0.0.1 as one number', 'http://2130706433/'],
    ['[::1]', 'Reach http://[::1]:8080/status first'],
    ['[::1] in full', 'http://[0:0:0:0:0:0:0:1]'],
    ['every address of the device', 'Local: http://0.0.0.0:3000/'],
    ['every address of the device as one number', 'http://0:8080, then sign in'],
    ['every IPv6 address of the device', 'Serving at http://[::]:8000.'],
    ['127.0.0.1 written as IPv6', 'http://[::ffff:127.0.0.1]:80/x'],
    ['another 127 address written as IPv6', '(http://[::FFFF:7f08:402])'],
    ['every address of the device written as IPv6', 'http://[::ffff:0.0.0.0]/'],
    ['localhost behind a sign-in part', 'http://example.com@localhost:8080/x'],
  ])('leaves an address of the device itself in the words: %s', (_, text) => {
    expect(linkedTextParts(text)).toEqual(words(text))
    vi.stubGlobal('URL', CaseKeepingReader)
    expect(linkedTextParts(text)).toEqual(words(text))
  })

  it.each([
    ['http://localhost.example/x', 'localhost.example'],
    ['http://mylocalhost/x', 'mylocalhost'],
    ['http://127.0.0.1.example/x', '127.0.0.1.example'],
    ['http://128.0.0.1/x', '128.0.0.1'],
    ['http://10.127.0.0/x', '10.127.0.0'],
    ['http://[::1:1]/x', '[::1:1]'],
    ['http://0.0.0.1/x', '0.0.0.1'],
    ['http://10.0.0.0/x', '10.0.0.0'],
    ['http://0.0.0.0.example/x', '0.0.0.0.example'],
    ['http://[::ffff:8000:1]/x', '[::ffff:8000:1]'],
    ['http://[::ffff:7f:1]/x', '[::ffff:7f:1]'],
    ['http://[2001:db8::]/x', '[2001:db8::]'],
    ['http://[2001:db8::1]/x', '[2001:db8::1]'],
  ])('links an address that only resembles one of the device itself: %s', (url, label) => {
    expect(linkedTextParts(url)).toEqual([{ kind: 'link', url, label }])
  })

  it('links the page a sign-in names beside an address of the device itself', () => {
    expect(
      linkedTextParts('http://localhost:1455 did not answer: open https://example.com/setup'),
    ).toEqual([{ kind: 'text', text: 'http://localhost:1455 did not answer: open ' }, SETUP])
  })

  it('links an address whatever the case of its kind and site, named in small letters', () => {
    expect(linkedTextParts('HTTPS://Accounts.Google.com/v3/signin')).toEqual([
      { kind: 'link', url: 'https://accounts.google.com/v3/signin', label: 'accounts.google.com' },
    ])
  })

  it('names a site in small letters where the address reader keeps its capitals', () => {
    vi.stubGlobal('URL', CaseKeepingReader)
    expect(linkedTextParts('Open https://Accounts.Google.com/v3/signin')).toEqual([
      { kind: 'text', text: 'Open ' },
      { kind: 'link', url: 'https://accounts.google.com/v3/signin', label: 'accounts.google.com' },
    ])
  })

  it('opens a page at the address a browser reads from the words', () => {
    expect(linkedTextParts('https://b.example and https://de.wikipedia.org/wiki/Straße')).toEqual([
      { kind: 'link', url: 'https://b.example/', label: 'b.example' },
      { kind: 'text', text: ' and ' },
      {
        kind: 'link',
        url: 'https://de.wikipedia.org/wiki/Stra%C3%9Fe',
        label: 'de.wikipedia.org',
      },
    ])
  })

  it.each([
    ['a backtick', 'Run `https://example.com/setup` first', 'Run `', '` first'],
    ['a bar', '|https://example.com/setup|', '|', '|'],
    ['quotes', 'Open "https://example.com/setup" now', 'Open "', '" now'],
    ['single quotes', "Open 'https://example.com/setup'", "Open '", "'"],
    ['angles', '<https://example.com/setup>', '<', '>'],
    ['brackets', '[https://example.com/setup]', '[', ']'],
    ['braces', '{https://example.com/setup}', '{', '}'],
    ['parentheses', '(https://example.com/setup)', '(', ')'],
    ['emphasis', '**https://example.com/setup**', '**', '**'],
    ['curly quotes', '“https://example.com/setup”', '“', '”'],
    ['single curly quotes', '‘https://example.com/setup’', '‘', '’'],
    ['guillemets', '«https://example.com/setup»', '«', '»'],
  ])('ends an address at %s around it', (_, text, before, after) => {
    expect(linkedTextParts(text)).toEqual([
      { kind: 'text', text: before },
      SETUP,
      { kind: 'text', text: after },
    ])
  })

  it.each(['.', ',', ';', ':', '!', '?', '?!', '...', ').', '*', '”', '’', '»'])(
    'leaves %s after an address in the words',
    (marks) => {
      expect(linkedTextParts(`Open https://example.com/setup${marks}`)).toEqual([
        { kind: 'text', text: 'Open ' },
        SETUP,
        { kind: 'text', text: marks },
      ])
    },
  )

  it('keeps marks inside an address in it', () => {
    expect(linkedTextParts('https://example.com/v1.2/a,b;c:d!e?f*g')).toEqual([
      { kind: 'link', url: 'https://example.com/v1.2/a,b;c:d!e?f*g', label: 'example.com' },
    ])
  })

  it('keeps the brackets an address opens and closes, and leaves one it never opened', () => {
    expect(linkedTextParts('(see https://en.wikipedia.org/wiki/Foo_(bar))')).toEqual([
      { kind: 'text', text: '(see ' },
      { kind: 'link', url: 'https://en.wikipedia.org/wiki/Foo_(bar)', label: 'en.wikipedia.org' },
      { kind: 'text', text: ')' },
    ])
  })

  it.each<[string, string, LinkedTextPart[]]>([
    [
      'an IPv6 address',
      'Reach http://[2001:db8::1]:8080/status.',
      [
        { kind: 'text', text: 'Reach ' },
        { kind: 'link', url: 'http://[2001:db8::1]:8080/status', label: '[2001:db8::1]' },
        { kind: 'text', text: '.' },
      ],
    ],
    [
      'an underscore',
      'Log at https://build_cache.example/log',
      [
        { kind: 'text', text: 'Log at ' },
        { kind: 'link', url: 'https://build_cache.example/log', label: 'build_cache.example' },
      ],
    ],
  ])('links a page whose site is %s', (_, text, parts) => {
    expect(linkedTextParts(text)).toEqual(parts)
  })

  it.each([
    [
      'at the end of the text',
      'Verify your account. (https://accounts.google.com/v3/signin/continue?plt=aaaa…',
    ],
    ['before more words', 'Open https://example.com/abc…. Then try again.'],
  ])('leaves an address cut short with … in the words, %s', (_, text) => {
    expect(linkedTextParts(text)).toEqual(words(text))
  })

  it.each(['https://.', 'http://', 'See https:// for more', 'https://?x', 'https:///'])(
    'leaves an address that names no site in the words: %s',
    (text) => {
      expect(() => linkedTextParts(text)).not.toThrow()
      expect(linkedTextParts(text)).toEqual(words(text))
    },
  )

  it('reads each text whole, whatever the address pattern matched before', () => {
    LINKED_TEXT_ADDRESS.test('see the page https://a.example now')
    expect(LINKED_TEXT_ADDRESS.lastIndex).toBe(0)
    expect(linkedTextParts('https://b.example and https://c.example')).toEqual([
      { kind: 'link', url: 'https://b.example/', label: 'b.example' },
      { kind: 'text', text: ' and ' },
      { kind: 'link', url: 'https://c.example/', label: 'c.example' },
    ])
  })
})
