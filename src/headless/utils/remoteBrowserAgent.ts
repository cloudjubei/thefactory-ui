import {
  REMOTE_BROWSER_AGENT_TEXT,
  REMOTE_BROWSER_SCROLL_DIRECTIONS,
  REMOTE_BROWSER_TEXT,
} from './remoteBrowserConstants'
import type {
  RemoteBrowserAgentActivity,
  RemoteBrowserAgentMark,
  RemoteBrowserBox,
  RemoteBrowserDriverBadge,
  RemoteBrowserSession,
  RemoteBrowserState,
} from './remoteBrowserTypes'

function hostOf(text: string | undefined): string | null {
  if (!text) return null
  try {
    return new URL(text).host || null
  } catch {
    return null
  }
}

/** What the agent is doing, as its band says it: `Picking “Start trial” button`. */
export function agentActivityCaption(
  activity: RemoteBrowserAgentActivity | null | undefined,
  address?: string,
): string | null {
  if (!activity) return null
  const { label } = activity
  switch (activity.action) {
    case 'reading':
      return REMOTE_BROWSER_AGENT_TEXT.reading
    case 'opening': {
      const host = hostOf(label) ?? label ?? hostOf(address)
      return host ? REMOTE_BROWSER_AGENT_TEXT.opening(host) : REMOTE_BROWSER_AGENT_TEXT.openingPage
    }
    case 'picking':
      return label
        ? REMOTE_BROWSER_AGENT_TEXT.picking(label)
        : REMOTE_BROWSER_AGENT_TEXT.pickingSomething
    case 'marking':
      return REMOTE_BROWSER_AGENT_TEXT.marking
    case 'capturing':
      return REMOTE_BROWSER_AGENT_TEXT.capturing
    case 'scrolling':
      if (label && REMOTE_BROWSER_SCROLL_DIRECTIONS.includes(label))
        return REMOTE_BROWSER_AGENT_TEXT.scrolling(label)
      return label
        ? REMOTE_BROWSER_AGENT_TEXT.scrollingTo(label)
        : REMOTE_BROWSER_AGENT_TEXT.scrollingPage
  }
}

/**
 * What the agent does on the shown page as the view draws it: the box from the page's viewport
 * mapped onto the frame as drawn at `fit`, and its pointer at the box's middle. `null` while the
 * agent does nothing on the shown page.
 */
export function agentActivityMark(
  state: RemoteBrowserState,
  fit: RemoteBrowserBox,
): RemoteBrowserAgentMark | null {
  const activity = state.agentActivity
  const metadata = state.frame?.metadata
  if (!activity || !metadata || activity.sessionId !== state.shownId) return null
  const scale = metadata.deviceWidth > 0 ? fit.width / metadata.deviceWidth : 0
  const rect = activity.rect
  const box =
    rect && scale > 0
      ? {
          x: fit.x + rect.x * scale,
          y: fit.y + rect.y * scale,
          width: rect.width * scale,
          height: rect.height * scale,
        }
      : null
  return {
    action: activity.action,
    box,
    pointer: box ? { x: box.x + box.width / 2, y: box.y + box.height / 2 } : null,
  }
}

/** The page the chat's agent uses: the shown one when it holds it, else its newest. */
export function agentPageOf(state: RemoteBrowserState): RemoteBrowserSession | undefined {
  const agents = state.sessions.filter((session) => session.holder?.kind === 'agent')
  return (
    agents.find((session) => session.sessionId === state.shownId) ??
    agents.reduce<RemoteBrowserSession | undefined>(
      (best, session) => (!best || session.createdAt > best.createdAt ? session : best),
      undefined,
    )
  )
}

/**
 * What the band of the agent's page says the agent is doing: a step on that page, or a page it is
 * opening that is not listed yet. `null` otherwise.
 */
export function agentPageCaption(
  page: RemoteBrowserSession,
  activity: RemoteBrowserAgentActivity | null | undefined,
): string | null {
  if (!activity) return null
  if (activity.sessionId === page.sessionId) return agentActivityCaption(activity, page.url)
  return activity.action === 'opening' ? agentActivityCaption(activity) : null
}

/**
 * The page view's badge of who drives the page shown: `Agent driving` while the agent holds it and
 * drives it now (`agentDriving`), `Agent’s page`, quietly, while it holds it idle, else the person.
 */
export function driverBadge(agentHolds: boolean, agentDriving: boolean): RemoteBrowserDriverBadge {
  if (!agentHolds) return { tone: 'empty', label: REMOTE_BROWSER_TEXT.youDrive }
  return agentDriving
    ? { tone: 'running', label: REMOTE_BROWSER_TEXT.agentDrives }
    : { tone: 'empty', label: REMOTE_BROWSER_TEXT.agentPage }
}
