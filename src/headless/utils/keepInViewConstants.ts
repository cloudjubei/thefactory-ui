/** How long a view is kept in view after it was last scrolled to, in ms, unless the person scrolls first. */
export const KEEP_IN_VIEW_MAX_MS = 15000

/** How long a view opened on is kept in view at most, in ms, however late what is above it keeps arriving. */
export const KEEP_IN_VIEW_HARD_MS = 60000

/** How far a view must have moved from where it was last scrolled to, in px, before it is scrolled to again. */
export const KEEP_IN_VIEW_MIN_SHIFT_PX = 2

/** How often where a view kept in view is gets looked at again, in ms. */
export const KEEP_IN_VIEW_POLL_MS = 150
