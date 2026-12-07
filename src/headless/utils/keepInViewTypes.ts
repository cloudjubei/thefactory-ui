/** A view being kept in view after it was opened on, while what is above it still loads. */
export type KeepInViewState = {
  /** When it was first scrolled to, in ms. */
  startedAt: number
  /** Where its top last was, against its scroll container; unknown before the first look. */
  top?: number
  /** The person scrolled since: it is theirs now, and nothing scrolls again. */
  stopped: boolean
}
