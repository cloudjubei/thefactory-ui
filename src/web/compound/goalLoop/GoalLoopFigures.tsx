import type { GoalLoopTile } from '../../../headless'

export type GoalLoopFiguresProps = { tiles: readonly GoalLoopTile[] }

function Figure({ tile }: { tile: GoalLoopTile }) {
  const percent = tile.bar === undefined ? undefined : Math.round(tile.bar * 100)
  return (
    <div className="flex min-w-0 flex-col gap-[3px] rounded-xl border border-(--border-subtle) bg-(--surface-raised) px-4 py-3 text-(--text-secondary) @max-[521px]:px-3 @max-[521px]:py-2.5">
      <span className="text-[12px] leading-4">{tile.label}</span>
      <span className="text-[28px] leading-[34px] font-semibold text-(--text-primary) tabular-nums @max-[521px]:text-[24px] @max-[521px]:leading-[30px]">
        {tile.value}
      </span>
      {percent !== undefined ? (
        <div
          role="meter"
          aria-label={tile.label}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
          className="mt-0.5 mb-[3px] h-1.5 overflow-hidden rounded-full bg-(--surface-muted)"
        >
          <span
            className={`block h-full rounded-full ${tile.spent ? 'bg-(--status-working-bg)' : 'bg-(--accent-primary)'}`}
            style={{ width: `${percent}%` }}
          />
        </div>
      ) : null}
      <span className="text-[12px]">{tile.sub}</span>
    </div>
  )
}

/** The loop's four figures: where its number is, how far to the target, its rounds, its budget. */
export default function GoalLoopFigures({ tiles }: GoalLoopFiguresProps) {
  return (
    <div className="grid grid-cols-4 gap-3 @max-[761px]:grid-cols-2 @max-[521px]:gap-2">
      {tiles.map((tile) => (
        <Figure key={tile.key} tile={tile} />
      ))}
    </div>
  )
}
