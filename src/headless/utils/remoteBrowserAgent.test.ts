import { describe, expect, it } from 'vitest'
import {
  agentActivityCaption,
  agentActivityMark,
  agentPageCaption,
  agentPageOf,
  driverBadge,
} from './remoteBrowserAgent'
import { REMOTE_BROWSER_EMPTY_STATE } from './remoteBrowserConstants'
import type {
  RemoteBrowserAgentActivity,
  RemoteBrowserSession,
  RemoteBrowserState,
} from './remoteBrowserTypes'

const step = (
  action: RemoteBrowserAgentActivity['action'],
  patch: Partial<RemoteBrowserAgentActivity> = {},
): RemoteBrowserAgentActivity => ({ sessionId: 'agent', action, phase: 'start', ...patch })

const session = (
  sessionId: string,
  kind: 'agent' | 'person',
  createdAt: number,
): RemoteBrowserSession => ({
  sessionId,
  scope: 'p1',
  url: `https://acme.dev/${sessionId}`,
  title: sessionId,
  holder: kind === 'agent' ? { kind, runId: 'r1' } : { kind },
  createdAt,
})

describe('agentActivityCaption', () => {
  it('says nothing while the agent says nothing', () => {
    expect(agentActivityCaption(null)).toBeNull()
    expect(agentActivityCaption(undefined)).toBeNull()
  })

  it('reads the page and marks an area', () => {
    expect(agentActivityCaption(step('reading'))).toBe('Reading the page')
    expect(agentActivityCaption(step('marking', { label: 'Area on Pricing' }))).toBe(
      'Marking an area',
    )
    expect(agentActivityCaption(step('capturing'))).toBe('Taking a picture')
  })

  it('opens a page by its host, from its label or else the page’s address', () => {
    expect(
      agentActivityCaption(step('opening', { label: 'https://acme.dev/pricing?plan=team' })),
    ).toBe('Opening acme.dev')
    expect(agentActivityCaption(step('opening', { label: 'Pricing' }))).toBe('Opening Pricing')
    expect(agentActivityCaption(step('opening'), 'http://localhost:5173/projects/a/app')).toBe(
      'Opening localhost:5173',
    )
    expect(agentActivityCaption(step('opening'), 'not an address')).toBe('Opening a page')
    expect(agentActivityCaption(step('opening'))).toBe('Opening a page')
  })

  it('picks what its label names', () => {
    expect(agentActivityCaption(step('picking', { label: '“Start trial” button' }))).toBe(
      'Picking “Start trial” button',
    )
    expect(agentActivityCaption(step('picking'))).toBe('Picking on the page')
  })

  it('scrolls a way, to something, or just the page', () => {
    expect(agentActivityCaption(step('scrolling', { label: 'down' }))).toBe('Scrolling down')
    expect(agentActivityCaption(step('scrolling', { label: 'up' }))).toBe('Scrolling up')
    expect(agentActivityCaption(step('scrolling', { label: 'Heading “Main gaps”' }))).toBe(
      'Scrolling to Heading “Main gaps”',
    )
    expect(agentActivityCaption(step('scrolling'))).toBe('Scrolling the page')
  })
})

describe('agentActivityMark', () => {
  const metadata = {
    deviceWidth: 1000,
    deviceHeight: 800,
    pageScaleFactor: 1,
    offsetTop: 0,
    scrollOffsetX: 0,
    scrollOffsetY: 300,
  }
  const live: RemoteBrowserState = {
    ...REMOTE_BROWSER_EMPTY_STATE,
    shownId: 'agent',
    frame: { data: '', metadata },
  }
  const fit = { x: 20, y: 10, width: 500, height: 400 }

  it('draws nothing while the agent does nothing', () => {
    expect(agentActivityMark(live, fit)).toBeNull()
  })

  it('draws nothing for another page than the one shown, or before a frame', () => {
    const other = { ...live, agentActivity: step('reading', { sessionId: 'elsewhere' }) }
    expect(agentActivityMark(other, fit)).toBeNull()
    const noFrame = { ...live, frame: null, agentActivity: step('reading') }
    expect(agentActivityMark(noFrame, fit)).toBeNull()
  })

  it('maps the box from the page’s viewport onto the frame as drawn, the pointer at its middle', () => {
    const picking = step('picking', { rect: { x: 100, y: 200, width: 80, height: 40 } })
    expect(agentActivityMark({ ...live, agentActivity: picking }, fit)).toEqual({
      action: 'picking',
      box: { x: 70, y: 110, width: 40, height: 20 },
      pointer: { x: 90, y: 120 },
    })
  })

  it('has no box or pointer for a step on the whole page', () => {
    expect(agentActivityMark({ ...live, agentActivity: step('scrolling') }, fit)).toEqual({
      action: 'scrolling',
      box: null,
      pointer: null,
    })
  })

  it('has no box on a frame with no width', () => {
    const flat = { ...live, frame: { data: '', metadata: { ...metadata, deviceWidth: 0 } } }
    const picking = step('picking', { rect: { x: 1, y: 1, width: 1, height: 1 } })
    expect(agentActivityMark({ ...flat, agentActivity: picking }, fit)?.box).toBeNull()
  })
})

describe('agentPageOf', () => {
  it('is none when the agent has no page', () => {
    const mine = { ...REMOTE_BROWSER_EMPTY_STATE, sessions: [session('mine', 'person', 1)] }
    expect(agentPageOf(mine)).toBeUndefined()
  })

  it('is the shown page when the agent holds it', () => {
    const state = {
      ...REMOTE_BROWSER_EMPTY_STATE,
      sessions: [session('a1', 'agent', 1), session('a2', 'agent', 2)],
      shownId: 'a1',
    }
    expect(agentPageOf(state)?.sessionId).toBe('a1')
  })

  it('is the agent’s newest page otherwise', () => {
    const state = {
      ...REMOTE_BROWSER_EMPTY_STATE,
      sessions: [session('a1', 'agent', 1), session('a2', 'agent', 3), session('me', 'person', 2)],
      shownId: 'me',
    }
    expect(agentPageOf(state)?.sessionId).toBe('a2')
  })
})

describe('agentPageCaption', () => {
  const page = session('a1', 'agent', 1)

  it('says what the agent does on its page', () => {
    expect(agentPageCaption(page, step('reading', { sessionId: 'a1' }))).toBe('Reading the page')
  })

  it('says a page it is opening, before the page is listed', () => {
    expect(
      agentPageCaption(page, step('opening', { sessionId: 'new', label: 'https://acme.dev/' })),
    ).toBe('Opening acme.dev')
    expect(agentPageCaption(page, step('opening', { sessionId: 'new' }))).toBe('Opening a page')
    expect(agentPageCaption(page, step('opening', { sessionId: 'a1' }))).toBe('Opening acme.dev')
  })

  it('says nothing of another page’s step, or with no step', () => {
    expect(agentPageCaption(page, step('reading', { sessionId: 'other' }))).toBeNull()
    expect(agentPageCaption(page, undefined)).toBeNull()
  })
})

describe('driverBadge', () => {
  it('says Agent driving while the agent drives its page now', () => {
    expect(driverBadge(true, true)).toEqual({ tone: 'running', label: 'Agent driving' })
  })

  it('names the agent’s page quietly once it is idle there', () => {
    expect(driverBadge(true, false)).toEqual({ tone: 'empty', label: 'Agent’s page' })
  })

  it('says the person drives their own page, whatever the agent does', () => {
    expect(driverBadge(false, true)).toEqual({ tone: 'empty', label: 'You’re driving' })
    expect(driverBadge(false, false)).toEqual({ tone: 'empty', label: 'You’re driving' })
  })
})
