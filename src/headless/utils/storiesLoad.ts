/**
 * The error a stories list shows in place of its stories: its load failed and
 * it holds none to show. `null` while it loads, when it holds stories (a
 * failed refresh keeps them in view) and when nothing failed (an empty
 * project reads as empty). Pure.
 */
export function storiesLoadFailure(state: {
  isLoaded: boolean
  loadError: Error | null
  storyCount: number
}): Error | null {
  return state.isLoaded && state.storyCount === 0 ? state.loadError : null
}
