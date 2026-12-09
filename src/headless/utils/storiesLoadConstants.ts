/**
 * Upper bound for the first read of a project's stories, when nothing is held
 * for it yet. Longer than a revalidate's bound (`REVALIDATE_TIMEOUT_MS`): a
 * large project on a busy backend may take a while, and there is nothing to
 * show meanwhile — but a read that never answers still ends, with an error.
 */
export const STORIES_FIRST_READ_TIMEOUT_MS = 120_000

/** Why a first read of a project's stories ended without them. */
export const STORIES_FIRST_READ_TIMEOUT_MESSAGE = 'Stories took too long to load.'

/** The words a stories list shows when it could not load and holds nothing. */
export const STORIES_LOAD_ERROR_COPY = {
  title: 'Couldn’t load stories',
  retry: 'Try again',
} as const
