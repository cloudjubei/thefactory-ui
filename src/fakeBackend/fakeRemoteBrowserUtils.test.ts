import { describe, expect, it } from 'vitest'
import { fakeLocalHostOf } from './fakeRemoteBrowserUtils'

describe('fakeLocalHostOf', () => {
  it.each([
    ['http://192.168.1.20:8080/', '192.168.1.20:8080'],
    ['http://127.0.0.1/', '127.0.0.1'],
    ['http://10.0.0.5/', '10.0.0.5'],
    ['http://172.20.1.1/', '172.20.1.1'],
    ['http://printer.local/', 'printer.local'],
  ])('names %s as the local %s', (url, host) => {
    expect(fakeLocalHostOf(url)).toBe(host)
  })

  it.each(['https://acme.dev/', 'http://172.40.1.1/', 'not a url'])(
    'names no host for %s',
    (url) => {
      expect(fakeLocalHostOf(url)).toBeUndefined()
    },
  )
})
