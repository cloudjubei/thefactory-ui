import type { StoryReadinessProblem } from 'thefactory-tools/types'

/** A story's readiness badge: whether it shows, whether it is ready, what that means, and what it lacks. */
export interface StoryReadinessView {
  /** Off for a story that is done or deferred: neither is run, so neither needs readying. */
  shown: boolean
  ready: boolean
  label: string
  /** What the label means, on hover or atop the list. */
  hint: string
  tone: 'done' | 'on_hold'
  problems: (StoryReadinessProblem & { key: string })[]
}

/** What "Fix these" tells the screen: the chat opening, and a refusal. */
export interface StoryReadinessFixHandlers {
  /** Show the story's chat opening, at once. */
  onOpen: () => void
  /** The chat was refused or failed to start: why. */
  onError: (message: string) => void
}
