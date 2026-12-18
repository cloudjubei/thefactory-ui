import { Text, View } from 'react-native'

import type { UseRunFullAuto } from '../../../headless/hooks/useRunFullAuto'
import { FULL_AUTO_COPY } from '../../../headless/utils/fullAutoCardConstants'
import { formatDateTime } from '../../../headless/utils/time'
import { nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import FullAutoCard from '../supervisor/FullAutoCard'

export type RunFullAutoAnswersProps = {
  fullAuto: UseRunFullAuto
}

/** Native peer of web's `RunFullAutoAnswers`: what full auto answered and handed over on the run, with Undo. */
export default function RunFullAutoAnswers({ fullAuto }: RunFullAutoAnswersProps) {
  const { theme, status } = useNativeTheme()
  return (
    <View
      accessibilityLabel={FULL_AUTO_COPY.heading}
      style={{ gap: nativeSpace[2], marginHorizontal: nativeSpace[3], marginTop: nativeSpace[3] }}
    >
      <Text
        style={{
          fontSize: 10,
          fontWeight: '600',
          letterSpacing: 0.6,
          textTransform: 'uppercase',
          color: theme.text.muted,
        }}
      >
        {FULL_AUTO_COPY.heading}
      </Text>
      {fullAuto.error ? (
        <Text accessibilityRole="alert" style={{ fontSize: 12, color: status.stuck.softFg }}>
          {fullAuto.error}
        </Text>
      ) : null}
      {fullAuto.cards.length === 0 ? (
        <Text style={{ fontSize: 12, color: theme.text.muted }}>{FULL_AUTO_COPY.none}</Text>
      ) : (
        fullAuto.cards.map((card) => (
          <FullAutoCard
            key={card.id}
            card={card}
            at={formatDateTime(new Date(card.at))}
            onUndo={fullAuto.undo}
          />
        ))
      )}
    </View>
  )
}
