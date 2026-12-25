import type { ReactNode } from 'react'
import type { GoalTestLine } from '../../../headless'

export type GoalLoopFactProps = { title: string; children: ReactNode }

/** One thing a round or a sign-off says, under its name. */
export default function GoalLoopFact({ title, children }: GoalLoopFactProps) {
  return (
    <section className="flex flex-col gap-[5px]">
      <h4 className="m-0 text-[12px] font-semibold text-(--text-secondary)!">{title}</h4>
      {children}
    </section>
  )
}

export type GoalTestsProps = {
  title: string
  tests: readonly GoalTestLine[]
  /** `good` — they pass now; `bad` — they passed before; `plain` — neither. */
  tone: 'good' | 'bad' | 'plain'
}

const EDGE: Record<GoalTestsProps['tone'], string> = {
  good: 'border-(--status-done-bg)',
  bad: 'border-(--status-stuck-bg)',
  plain: 'border-(--border-strong)',
}

/** Tests by name, each file named once above its own. */
export function GoalTests({ title, tests, tone }: GoalTestsProps) {
  return (
    <GoalLoopFact title={title}>
      <div className="flex max-h-72 flex-col gap-[3px] overflow-y-auto font-mono text-[12px] leading-[1.35]">
        {tests.map((test, i) => (
          <div key={test.id} className="[overflow-wrap:anywhere]">
            {test.file && test.file !== tests[i - 1]?.file ? (
              <div className="pb-[3px] text-[11.5px] text-(--text-muted)">{test.file}</div>
            ) : null}
            <div className={`border-l-2 pl-2.5 ${EDGE[tone]}`}>
              {test.name}
              {test.note ? <span className="text-(--text-muted)"> · {test.note}</span> : null}
            </div>
          </div>
        ))}
      </div>
    </GoalLoopFact>
  )
}
