import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'

import { type PlanGateFeatureView } from '../../../headless'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { IconChevronDown, IconChevronRight } from '../../icons'
import PlanGateFieldDetail from './PlanGateFieldDetail'
import PlanGateMarkChip from './PlanGateMarkChip'

export type PlanGateFeatureChangesProps = {
  feature: PlanGateFeatureView
  /** The field shown open at first, as a tap would open it. */
  initialOpen?: string
}

/** Native peer of the web `PlanGateFeatureChanges`. */
export default function PlanGateFeatureChanges({
  feature,
  initialOpen,
}: PlanGateFeatureChangesProps) {
  const { theme } = useNativeTheme()
  const [open, setOpen] = useState<string | undefined>(initialOpen)
  const isNew = feature.mark === 'new'
  return (
    <View style={{ gap: 4 }} testID={`plan-gate-feature-${feature.featureId}`}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
        <PlanGateMarkChip mark={feature.mark} />
        <Text style={{ flex: 1, fontSize: 12.5, color: theme.text.primary }}>{feature.title}</Text>
      </View>
      <View
        style={{
          marginLeft: 4,
          paddingLeft: 12,
          borderLeftWidth: 1,
          borderLeftColor: theme.border.subtle,
        }}
      >
        {feature.fields.map((f) => {
          const isOpen = open === f.field
          return (
            <View key={f.field} style={{ gap: 4, paddingVertical: 4 }}>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded: isOpen }}
                onPress={() => setOpen(isOpen ? undefined : f.field)}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}
              >
                {isOpen ? (
                  <IconChevronDown size={12} color={theme.text.muted} />
                ) : (
                  <IconChevronRight size={12} color={theme.text.muted} />
                )}
                <Text style={{ fontSize: 12, fontWeight: '500', color: theme.text.primary }}>
                  {f.label}
                </Text>
                {f.note ? (
                  <Text style={{ fontSize: 11, color: theme.text.muted }}>{f.note}</Text>
                ) : null}
                {!isOpen && f.preview ? (
                  <Text
                    numberOfLines={1}
                    style={{ flex: 1, fontSize: 12, color: theme.text.secondary }}
                  >
                    {f.preview}
                  </Text>
                ) : null}
              </Pressable>
              {isOpen ? (
                <View style={{ paddingLeft: 20 }}>
                  <PlanGateFieldDetail field={f} isNew={isNew} />
                </View>
              ) : null}
            </View>
          )
        })}
      </View>
    </View>
  )
}
