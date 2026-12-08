import { STORY_READINESS_COPY } from '../../../headless/utils/storyReadinessViewConstants'
import type { StoryReadinessView } from '../../../headless/utils/storyReadinessViewTypes'
import { IconClose } from '../../icons'
import { Button } from '../../primitives/Button'
import Tooltip from '../../primitives/Tooltip'

export type StoryReadinessBadgeProps = {
  view: StoryReadinessView
  /** Open the feature a problem names. */
  onOpenFeature?: (featureId: string) => void
  /** Start a chat whose agent fills in what the story lacks; "Fix these" shows only when given. */
  onFix?: () => void
}

const PLACEMENTS: ('bottom' | 'top' | 'right' | 'left')[] = ['bottom', 'top', 'right', 'left']

function ReadinessPanel({
  view,
  onOpenFeature,
  onFix,
  close,
}: {
  view: StoryReadinessView
  onOpenFeature: StoryReadinessBadgeProps['onOpenFeature'] | undefined
  onFix: StoryReadinessBadgeProps['onFix'] | undefined
  close: () => void
}) {
  return (
    <div
      role="dialog"
      aria-label={STORY_READINESS_COPY.heading}
      className="flex w-80 max-w-full flex-col gap-2 rounded-lg border border-(--border-subtle) bg-(--surface-raised) p-3 shadow-xl"
    >
      <div className="flex items-start gap-2">
        <p className="m-0 min-w-0 flex-1 text-[12px] leading-snug text-(--text-secondary)">
          {view.hint}
        </p>
        <button
          type="button"
          aria-label={STORY_READINESS_COPY.close}
          title={STORY_READINESS_COPY.close}
          onClick={close}
          className="inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-(--text-secondary) hover:bg-(--surface-hover)"
        >
          <IconClose className="size-3.5" />
        </button>
      </div>
      <span className="text-[11px] font-semibold uppercase tracking-wide text-(--text-secondary)">
        {STORY_READINESS_COPY.heading}
      </span>
      <ul className="m-0 flex max-h-[50vh] list-none flex-col gap-1 overflow-auto p-0">
        {view.problems.map((problem) => {
          const featureId = problem.featureId
          return (
            <li key={problem.key} className="text-[13px] text-(--text-primary)">
              {featureId && onOpenFeature ? (
                <button
                  type="button"
                  onClick={() => onOpenFeature(featureId)}
                  className="cursor-pointer text-left hover:underline"
                >
                  {problem.message}
                </button>
              ) : (
                problem.message
              )}
            </li>
          )
        })}
      </ul>
      {onFix ? (
        <Button
          variant="primary"
          size="sm"
          className="self-start"
          onClick={() => {
            close()
            onFix()
          }}
        >
          {STORY_READINESS_COPY.fix}
        </Button>
      ) : null}
    </div>
  )
}

/**
 * A story's readiness: "Ready", or "Not ready · n", each explained on hover —
 * none on a story done or deferred. "Not ready" floats the list of what the
 * story lacks over the page, never moving it: hover shows it, a click pins it
 * until its close button, a click outside or Escape. A feature's problem
 * opens its feature; "Fix these" starts a chat to fill it all in. Native
 * peer: `native/compound/stories/StoryReadinessBadge`.
 */
export default function StoryReadinessBadge({
  view,
  onOpenFeature,
  onFix,
}: StoryReadinessBadgeProps) {
  if (!view.shown) return null
  const chip = (
    <span
      className="inline-flex items-center rounded-full border px-2 text-[11px] font-semibold leading-[18px] whitespace-nowrap"
      style={{
        background: `var(--status-${view.tone}-soft-bg)`,
        color: `var(--status-${view.tone}-soft-fg)`,
        borderColor: `var(--status-${view.tone}-soft-border)`,
      }}
    >
      {view.label}
    </span>
  )
  if (view.ready) {
    return (
      <Tooltip
        content={view.hint}
        placement="bottom"
        allowedPlacements={PLACEMENTS}
        disableClickToggle
        anchorTabIndex={0}
        anchorClassName="inline-flex"
      >
        {chip}
      </Tooltip>
    )
  }
  return (
    <Tooltip
      variant="bare"
      placement="bottom"
      allowedPlacements={PLACEMENTS}
      zIndex={2000}
      anchorAs="button"
      anchorClassName="inline-flex cursor-pointer"
      content={(close) => (
        <ReadinessPanel view={view} onOpenFeature={onOpenFeature} onFix={onFix} close={close} />
      )}
    >
      {chip}
    </Tooltip>
  )
}
