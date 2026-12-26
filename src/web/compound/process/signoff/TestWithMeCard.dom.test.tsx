import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { TestSessionDisplay } from '../../../../headless'

const session = vi.hoisted(() => ({ value: {} as Record<string, unknown> }))
vi.mock('../../../../headless', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../../../headless')>()),
  useTestSession: () => session.value,
  useLaunchAgentPick: () => ({ pick: undefined, slot: {} }),
}))

import TestWithMeCard from './TestWithMeCard'

const HREF = 'http://127.0.0.1:41873'
const CHAT = { type: 'PROJECT_TOPIC', projectId: 'web', topicId: 'process-run-r1' }
const display = (busy = false) =>
  ({
    title: 'Test with me',
    headline: 'Running',
    tone: 'done',
    open: { href: HREF, label: 'Open app', busy },
    counts: [],
    lines: [],
    proof: [],
    showsFindings: false,
  }) as unknown as TestSessionDisplay

function show(over: Record<string, unknown>, onOpenTestApp?: () => void) {
  session.value = {
    display: display(),
    start: vi.fn(),
    stop: vi.fn(),
    opensHere: false,
    openApp: vi.fn(async () => CHAT),
    ...over,
  }
  render(<TestWithMeCard runId="r1" {...(onOpenTestApp ? { onOpenTestApp } : {})} />)
}

afterEach(cleanup)

describe('Open app', () => {
  it('stays a link on the machine the app is served on, and for a host that opens none', () => {
    show({ opensHere: true }, vi.fn())
    expect(screen.getByRole('link', { name: 'Open app' }).getAttribute('href')).toBe(HREF)
    cleanup()
    show({})
    expect(screen.getByRole('link', { name: 'Open app' })).toBeTruthy()
  })

  it('hands the run’s chat to the host on any other device, never the loopback address', async () => {
    const onOpenTestApp = vi.fn()
    show({}, onOpenTestApp)
    expect(screen.queryByRole('link')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Open app' }))
    await waitFor(() => expect(onOpenTestApp).toHaveBeenCalledWith(CHAT, 'r1'))
  })

  it('goes nowhere when the chat did not open', async () => {
    const onOpenTestApp = vi.fn()
    const openApp = vi.fn(async () => undefined)
    show({ openApp }, onOpenTestApp)
    fireEvent.click(screen.getByRole('button', { name: 'Open app' }))
    await waitFor(() => expect(openApp).toHaveBeenCalled())
    expect(onOpenTestApp).not.toHaveBeenCalled()
  })
})
