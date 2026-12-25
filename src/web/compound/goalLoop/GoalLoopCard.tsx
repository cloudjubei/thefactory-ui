import type { ReactNode } from 'react'
import { cn } from '../../utils/cn'

export type GoalLoopCardProps = {
  title: string
  /** The muted line beside the title. */
  meta?: string
  /** What stands at the right end of the title's row. */
  end?: ReactNode
  children: ReactNode
  className?: string
}

/** One card of the Loop tab: its title, a word about it, and what it holds. */
export default function GoalLoopCard({ title, meta, end, children, className }: GoalLoopCardProps) {
  return (
    <section
      aria-label={title}
      className={cn(
        'min-w-0 rounded-xl border border-(--border-subtle) bg-(--surface-raised)',
        className,
      )}
    >
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 px-4 pt-3 pb-2">
        <h2 className="m-0 text-[14px] font-semibold text-(--text-primary)">{title}</h2>
        {meta ? <span className="text-[12.5px] text-(--text-muted)">{meta}</span> : null}
        {end ? <span className="ml-auto inline-flex items-center">{end}</span> : null}
      </div>
      {children}
    </section>
  )
}
