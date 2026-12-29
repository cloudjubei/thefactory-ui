export type GoalLoopMeterProps = {
  label: string
  /** How full it is, 0 to 1. */
  share: number
  /** `accent` — how far something came; `working` — used up; `running` — time that runs. */
  tone?: 'accent' | 'working' | 'running'
  className?: string
}

const FILL: Record<NonNullable<GoalLoopMeterProps['tone']>, string> = {
  accent: 'bg-(--accent-primary)',
  working: 'bg-(--status-working-bg)',
  running: 'bg-(--status-running-bg)',
}

/** The Loop tab's one bar. */
export default function GoalLoopMeter({
  label,
  share,
  tone = 'accent',
  className = '',
}: GoalLoopMeterProps) {
  const percent = Math.round(share * 100)
  return (
    <div
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      className={`h-1.5 overflow-hidden rounded-full bg-(--surface-muted) ${className}`}
    >
      <span
        className={`block h-full rounded-full ${FILL[tone]}`}
        style={{ width: `${percent}%` }}
      />
    </div>
  )
}
