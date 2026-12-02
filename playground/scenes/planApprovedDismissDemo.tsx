import { useMemo, useState, useSyncExternalStore } from 'react'
import { PlanApprovedDismissals, type PlanApprovedView } from 'thefactory-ui/headless'
import PlanApprovedLine from '../../src/web/compound/process/PlanApprovedLine'

const KEEP_MS = 900

/**
 * The approved line with Dismiss wired as the app wires it, against a host
 * that keeps the dismissal (`fails` false) or refuses it: the line goes at
 * once, and comes back when the host refused.
 */
export function PlanApprovedDismissDemo({
  view,
  fails,
  onOpenRun,
}: {
  view: PlanApprovedView
  fails: boolean
  onOpenRun?: () => void
}) {
  const [round, setRound] = useState(0)
  const [kept, setKept] = useState(false)
  const dismissals = useMemo(
    () =>
      new PlanApprovedDismissals(
        () =>
          new Promise<void>((resolve, reject) =>
            setTimeout(() => {
              if (fails) reject(new Error('refused'))
              else {
                setKept(true)
                resolve()
              }
            }, KEEP_MS),
          ),
      ),
    [fails, round],
  )
  const isDismissed = () => dismissals.isDismissed(view.key)
  const dismissed = useSyncExternalStore(dismissals.subscribe, isDismissed, isDismissed)
  if (dismissed) {
    return (
      <div className="flex items-center gap-2 text-[12px] text-(--text-tertiary)">
        <span>{kept ? 'Dismissed and kept on the run.' : 'Dismissed; keeping it on the run…'}</span>
        <button
          type="button"
          className="underline"
          onClick={() => {
            setKept(false)
            setRound((n) => n + 1)
          }}
        >
          Show again
        </button>
      </div>
    )
  }
  return (
    <PlanApprovedLine
      view={view}
      {...(onOpenRun ? { onOpenRun } : {})}
      onDismiss={() => void dismissals.dismiss(view)}
    />
  )
}
