import { Text, View, type StyleProp, type ViewStyle } from 'react-native'

import { unsentStopLine, useUnsentStopDraft } from '../../../headless'
import Alert, { useAlertTextStyle } from '../../primitives/Alert'

/** Native peer of the web `UnsentStopWords`. */
export default function UnsentStopWords({ style }: { style?: StyleProp<ViewStyle> }) {
  const { unsent, drop } = useUnsentStopDraft()
  const words = useAlertTextStyle('info')
  if (!unsent) return null
  return (
    <Alert variant="info" onDismiss={drop} style={style}>
      <View style={{ gap: 4 }}>
        <Text style={words}>{unsentStopLine(unsent)}</Text>
        {unsent.words ? (
          <Text selectable style={words}>
            {unsent.words}
          </Text>
        ) : null}
      </View>
    </Alert>
  )
}
