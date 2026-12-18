import { FAKE_BROWSER_LOCAL_HOST_PATTERN } from './fakeRemoteBrowserConstants'

/** The host and port of an address on this computer or its network; `undefined` for any other. Pure. */
export function fakeLocalHostOf(url: string): string | undefined {
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    return undefined
  }
  return FAKE_BROWSER_LOCAL_HOST_PATTERN.test(parsed.hostname) ? parsed.host : undefined
}
