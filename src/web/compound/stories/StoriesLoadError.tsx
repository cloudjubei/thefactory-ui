import { STORIES_LOAD_ERROR_COPY } from '../../../headless/utils/storiesLoadConstants'
import { Button } from '../../primitives/Button'

export type StoriesLoadErrorProps = {
  /** Why the stories did not load. */
  error: Error
  /** Reads the stories again. */
  onRetry: () => void
}

/**
 * What a stories list shows in place of its stories when they could not load
 * and it holds none (`storiesLoadFailure`): never an empty "0 of 0" list.
 */
export default function StoriesLoadError({ error, onRetry }: StoriesLoadErrorProps) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center h-full gap-2 px-6 text-center"
    >
      <span className="text-sm font-semibold text-(--text-primary)">
        {STORIES_LOAD_ERROR_COPY.title}
      </span>
      <span className="text-sm text-(--text-muted)">{error.message}</span>
      <Button variant="secondary" size="sm" onClick={onRetry}>
        {STORIES_LOAD_ERROR_COPY.retry}
      </Button>
    </div>
  )
}
