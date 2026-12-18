import type { AppNoteActivity } from 'thefactory-tools/types'
import type { RemoteBrowserSession, UiScreencastFrame } from '../headless/api/generated/types.gen'

/** One plan card on the fake's pricing page. */
export interface FakeRemoteBrowserPlan {
  name: string
  price: string
  items: readonly string[]
  /** The card's button. */
  go: string
  slug: string
}

export interface FakeRemoteBrowserBox {
  x: number
  y: number
  width: number
  height: number
}

export interface FakeRemoteBrowserViewport {
  width: number
  height: number
}

/** Something on the page a pick can hit. */
export interface FakeRemoteBrowserElement {
  selector: string
  outerHtml: string
  box: FakeRemoteBrowserBox
}

/** One browser beside a chat, as the fake keeps it: its scope is the project it is listed under. */
export interface FakeRemoteBrowserSession extends Omit<RemoteBrowserSession, 'scope'> {
  viewport: FakeRemoteBrowserViewport
}

export type FakeRemoteBrowserFrame = UiScreencastFrame

/** One step the fake agent takes on its page, before it names the page and the phase. */
export type FakeAgentStep = Omit<AppNoteActivity, 'sessionId' | 'phase'>
