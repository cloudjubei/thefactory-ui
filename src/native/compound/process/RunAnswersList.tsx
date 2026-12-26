import { Text, View } from 'react-native'

import { formatFriendlyTimestamp, type ProcessRunAnswerRow } from '../../../headless'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import ToneBadge from '../chips/ToneBadge'
import RichText from '../files/RichText'

/** Native peer of [web's `RunAnswersList`](../../../web/compound/process/RunAnswersList.tsx). */
export default function RunAnswersList({ rows }: { rows: readonly ProcessRunAnswerRow[] }) {
  const { theme } = useNativeTheme()
  return (
    <View style={{ gap: 10 }}>
      {rows.map(({ key, label, tone, step, decidedBy, at, note }) => (
        <View key={key} style={{ gap: 3 }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
            <ToneBadge tone={tone} label={label} />
            {step ? (
              <Text style={{ fontSize: 12, fontWeight: '500', color: theme.text.primary }}>
                {step}
              </Text>
            ) : null}
          </View>
          {decidedBy || at !== undefined ? (
            <Text style={{ fontSize: 12, color: theme.text.secondary }}>
              {[
                decidedBy,
                at === undefined ? undefined : formatFriendlyTimestamp(new Date(at).toISOString()),
              ]
                .filter(Boolean)
                .join(' · ')}
            </Text>
          ) : null}
          {note ? (
            <RichText text={note} typedReferences textColor={theme.text.primary} fontSize={12.5} />
          ) : null}
        </View>
      ))}
    </View>
  )
}
