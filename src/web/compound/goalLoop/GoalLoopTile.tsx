import { IconLoop } from '../../icons'

export type GoalLoopTileProps = {
  /** `md` — the header's 32px tile; `lg` — the start page's 52px one. */
  size?: 'md' | 'lg'
}

/** The loop's own tile, in the shape every page's header leads with. */
export default function GoalLoopTile({ size = 'md' }: GoalLoopTileProps) {
  return (
    <span
      aria-hidden
      className={`inline-flex shrink-0 items-center justify-center border border-(--color-brand-600)/30 bg-(--color-brand-600)/10 ${size === 'md' ? 'size-8 rounded-lg' : 'size-13 rounded-[14px]'}`}
    >
      <IconLoop className={size === 'md' ? 'size-4.5' : 'size-7'} />
    </span>
  )
}
