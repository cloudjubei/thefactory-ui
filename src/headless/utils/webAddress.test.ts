import { describe, expect, it } from 'vitest'
import { normalizeAddress, shortAddress } from './webAddress'

describe('normalizeAddress', () => {
  it('keeps http and https addresses', () => {
    expect(normalizeAddress(' https://acme.dev/pricing ')).toBe('https://acme.dev/pricing')
    expect(normalizeAddress('HTTP://acme.dev')).toBe('http://acme.dev/')
  })

  it('opens an address with no scheme as https, and localhost as http', () => {
    expect(normalizeAddress('acme.dev/pricing')).toBe('https://acme.dev/pricing')
    expect(normalizeAddress('localhost:3000/a')).toBe('http://localhost:3000/a')
    expect(normalizeAddress('127.0.0.1:8080')).toBe('http://127.0.0.1:8080/')
    expect(normalizeAddress('[::1]:5173')).toBe('http://[::1]:5173/')
  })

  it('refuses other schemes, blanks and what is no address', () => {
    for (const raw of [
      '',
      '   ',
      'javascript:alert(1)',
      'file:///etc/hosts',
      'ftp://x.y',
      'a b',
      'https://',
    ])
      expect(normalizeAddress(raw)).toBeNull()
  })
})

describe('shortAddress', () => {
  it('reads an address without its scheme or a bare trailing slash', () => {
    expect(shortAddress('https://acme.dev/pricing?plan=team')).toBe('acme.dev/pricing?plan=team')
    expect(shortAddress('https://acme.dev/')).toBe('acme.dev')
    expect(shortAddress('https://acme.dev/?q=1')).toBe('acme.dev?q=1')
  })

  it('keeps what is no address as it is', () => {
    expect(shortAddress('not a url')).toBe('not a url')
  })
})
