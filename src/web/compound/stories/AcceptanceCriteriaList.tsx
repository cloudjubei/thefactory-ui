import { useMemo } from 'react'
import type { AcceptanceOutsideLine } from 'thefactory-tools/types'

import { acceptanceOutsideByCriterion, useAcceptanceOutsideRows } from '../../../headless'
import Markdown from '../Markdown'
import AcceptanceOutsideMark from './AcceptanceOutsideMark'

export type AcceptanceCriteriaListProps = {
  criteria: readonly string[]
  /** The feature's acceptance points another project owns, each marked under its criterion. */
  outside?: readonly AcceptanceOutsideLine[]
}

/**
 * A feature's acceptance criteria as a list, each one another project owns
 * marked "Belongs to <project>" under it; a point no criterion matches is
 * warned of after the list.
 */
export default function AcceptanceCriteriaList({ criteria, outside }: AcceptanceCriteriaListProps) {
  const rows = useAcceptanceOutsideRows(outside)
  const { marks, rest } = useMemo(
    () => acceptanceOutsideByCriterion(criteria, rows),
    [criteria, rows],
  )
  return (
    <>
      <ul className="m-0 flex list-disc flex-col gap-1 pl-4 text-[13px] text-(--text-primary)">
        {criteria.map((c, i) => {
          const mark = marks[i]
          return (
            <li key={i}>
              <Markdown text={c} inline />
              {mark ? <AcceptanceOutsideMark row={mark} /> : null}
            </li>
          )
        })}
      </ul>
      {rest.map((row) => (
        <AcceptanceOutsideMark key={row.key} row={row} withLine />
      ))}
    </>
  )
}
