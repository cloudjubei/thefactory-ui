/** How long a view opened on is kept in view while the layout above it settles, in ms. */
export const KEEP_IN_VIEW_SETTLE_MS = 4000

/** How far a view must have moved, in px, before it is scrolled to again. */
export const KEEP_IN_VIEW_MIN_SHIFT_PX = 2

/** How often a phone looks again where a view kept in view is, in ms: it has no resize observer. */
export const KEEP_IN_VIEW_POLL_MS = 150
