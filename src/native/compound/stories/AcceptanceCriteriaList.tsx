import { useMemo } from 'react'
import { Text, View } from 'react-native'
import type { AcceptanceOutsideLine } from 'thefactory-tools/types'

import { acceptanceOutsideByCriterion, useAcceptanceOutsideRows } from '../../../headless'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import Markdown from '../Markdown'
import AcceptanceOutsideMark from './AcceptanceOutsideMark'

export interface AcceptanceCriteriaListProps {
  criteria: readonly string[]
  /** The feature's acceptance points another project owns, each marked under its criterion. */
  outside?: readonly AcceptanceOutsideLine[]
}

/**
 * Native peer of web's `AcceptanceCriteriaList`: the criteria as bullets, each
 * one another project owns marked "Belongs to <project>" under it; a point no
 * criterion matches is warned of after them.
 */
export default function AcceptanceCriteriaList({ criteria, outside }: AcceptanceCriteriaListProps) {
  const { theme } = useNativeTheme()
  const rows = useAcceptanceOutsideRows(outside)
  const { marks, rest } = useMemo(
    () => acceptanceOutsideByCriterion(criteria, rows),
    [criteria, rows],
  )
  return (
    <>
      {criteria.map((c, i) => {
        const mark = marks[i]
        return (
          <View key={i} style={{ flexDirection: 'row', gap: 6 }}>
            <Text style={{ fontSize: 13, color: theme.text.secondary }}>•</Text>
            <View style={{ flex: 1, gap: 2 }}>
              <Markdown text={c} inline textStyle={{ fontSize: 13, color: theme.text.primary }} />
              {mark ? <AcceptanceOutsideMark row={mark} /> : null}
            </View>
          </View>
        )
      })}
      {rest.map((row) => (
        <AcceptanceOutsideMark key={row.key} row={row} withLine />
      ))}
    </>
  )
}
