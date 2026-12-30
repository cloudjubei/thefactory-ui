import type { GoalLoopBanner as GoalLoopBannerView } from '../../../headless'
import { Button } from '../../primitives/Button'

export type GoalLoopBannerProps = {
  banner: GoalLoopBannerView
  /** Goes on after a fault of the host, or without changes that no longer hold. */
  onGoOn: () => void
  onRaiseBudget: (byUsd: number) => void
  onNewLoop: () => void
}

/** What a loop that waits or reached its target leads with: what happened, and the way on. */
export default function GoalLoopBanner({
  banner,
  onGoOn,
  onRaiseBudget,
  onNewLoop,
}: GoalLoopBannerProps) {
  const act = (action: GoalLoopBannerView['actions'][number]) => {
    if (action.kind === 'go-on') onGoOn()
    else if (action.kind === 'budget') onRaiseBudget(action.byUsd)
    else onNewLoop()
  }
  return (
    <section
      aria-label={banner.title}
      className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border px-4 py-3 @max-[521px]:-order-3"
      style={{
        borderColor: `var(--status-${banner.tone}-soft-border)`,
        background: `color-mix(in srgb, var(--status-${banner.tone}-soft-bg) 60%, var(--surface-raised))`,
      }}
    >
      <div className="flex min-w-0 flex-[1_1_260px] flex-col [overflow-wrap:anywhere]">
        <b className="text-[15px] font-bold">{banner.title}</b>
        <span>{banner.body}</span>
      </div>
      <div className="flex flex-wrap gap-2">
        {banner.actions.map((action, i) => (
          <Button
            key={action.label}
            size="sm"
            variant={i === 0 && action.kind !== 'new-loop' ? 'primary' : 'secondary'}
            onClick={() => act(action)}
          >
            {action.label}
          </Button>
        ))}
      </div>
    </section>
  )
}
