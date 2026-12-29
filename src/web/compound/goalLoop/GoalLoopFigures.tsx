import type { GoalLoopTile } from '../../../headless'
import GoalLoopMeter from './GoalLoopMeter'

export type GoalLoopFiguresProps = { tiles: readonly GoalLoopTile[] }

function Figure({ tile }: { tile: GoalLoopTile }) {
  return (
    <div className="flex min-w-0 flex-col gap-[3px] rounded-xl border border-(--border-subtle) bg-(--surface-raised) px-4 py-3 text-(--text-secondary) @max-[521px]:px-3 @max-[521px]:py-2.5">
      <span className="text-[12px] leading-4">{tile.label}</span>
      <span className="text-[28px] leading-[34px] font-semibold text-(--text-primary) tabular-nums @max-[521px]:text-[24px] @max-[521px]:leading-[30px]">
        {tile.value}
      </span>
      {tile.bar === undefined ? null : (
        <GoalLoopMeter
          label={tile.label}
          share={tile.bar}
          tone={tile.spent ? 'working' : 'accent'}
          className="mt-0.5 mb-[3px]"
        />
      )}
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
