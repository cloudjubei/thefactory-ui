import type { RemoteBrowserState } from './remoteBrowserTypes'
import type { TestAppPageCover, TestAppPageState } from './testAppPageTypes'

const LOOPBACK_HOST = /^(localhost|127(\.\d{1,3}){3}|\[::1\])$/

/**
 * Whether the app of a test, served on the backend's machine alone, opens in this device's own
 * browser: only when the app reaches the backend on a loopback address, so it is that machine.
 * An address it cannot read, or none, is another device. Pure.
 */
export function testAppOpensHere(apiBaseUrl: string | null | undefined): boolean {
  try {
    return LOOPBACK_HOST.test(new URL(apiBaseUrl ?? '').hostname)
  } catch {
    return false
  }
}

/**
 * What to show in place of the page of a run's test: that it is opening until its first picture,
 * and that the test stopped once its own page is gone, whatever other page the chat has. A page the
 * person took elsewhere is still there after the test stops, so it stays. Pure.
 */
export function testAppPageCover(
  state: TestAppPageState,
  { sessions, shownId, status }: Pick<RemoteBrowserState, 'sessions' | 'shownId' | 'status'>,
): TestAppPageCover | undefined {
  if (state.phase === 'stopped') {
    const id = state.page?.session.sessionId
    const open =
      sessions.some((session) => session.sessionId === id) &&
      !(shownId === id && status === 'ended')
    return state.reached && open ? undefined : { kind: 'stopped', busy: state.stopping }
  }
  if (state.phase !== 'open') return { kind: 'opening' }
  return state.reached || status === 'ended' || status === 'reconnecting'
    ? undefined
    : { kind: 'opening' }
}
