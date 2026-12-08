import { Text, View } from 'react-native'

import type { PlanGateFieldView } from '../../../../headless'
import { nativeRadii } from '../../../../tokens/native'
import { useNativeTheme } from '../../../hooks/useNativeTheme'
import PlanGateFieldDetail from '../../process/PlanGateFieldDetail'

export type StoryPlanFieldBoxesProps = {
  fields: PlanGateFieldView[]
}

/** Native peer of the web `StoryPlanFieldBoxes`: the boxes stack on a phone. */
export default function StoryPlanFieldBoxes({ fields }: StoryPlanFieldBoxesProps) {
  const { theme } = useNativeTheme()
  return (
    <View style={{ gap: 10 }}>
      {fields.map((field) => (
        <View
          key={field.field}
          style={{
            gap: 4,
            paddingHorizontal: 10,
            paddingVertical: 8,
            borderRadius: nativeRadii[2],
            borderWidth: 1,
            borderColor: theme.border.subtle,
            backgroundColor: theme.surface.base,
          }}
        >
          <Text style={{ fontSize: 12.5, fontWeight: '600', color: theme.text.primary }}>
            {field.label}
          </Text>
          <PlanGateFieldDetail field={field} isNew={false} />
        </View>
      ))}
    </View>
  )
}
