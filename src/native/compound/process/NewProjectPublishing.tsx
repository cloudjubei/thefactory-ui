import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'

import {
  GROUP_PLAN_PUBLISHING_COPY,
  type GroupPlanPublishingChip,
  type GroupPlanPublishingField,
} from '../../../headless'
import { nativeRadii } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import SegmentedControl from '../../primitives/SegmentedControl'

export type NewProjectPublishingProps = {
  chips: readonly GroupPlanPublishingChip[]
  /** Changes one choice; the chips read only when unset. */
  onChoose?: (field: GroupPlanPublishingField, value: string) => void
  /** The chip shown open at first, as a tap would open it. */
  initialOpen?: GroupPlanPublishingField
}

/** Native peer of the web `NewProjectPublishing`. */
export default function NewProjectPublishing({
  chips,
  onChoose,
  initialOpen,
}: NewProjectPublishingProps) {
  const { theme } = useNativeTheme()
  const [open, setOpen] = useState<GroupPlanPublishingField | undefined>(
    onChoose ? initialOpen : undefined,
  )
  const opened = chips.find((c) => c.field === open)
  const chipStyle = (active: boolean) => ({
    fontSize: 11.5,
    color: theme.text.primary,
    backgroundColor: active ? theme.accent.softBg : theme.surface.raised,
    borderColor: active ? theme.accent.softBorder : theme.border.subtle,
    borderWidth: 1,
    borderRadius: nativeRadii.round,
    paddingHorizontal: 8,
    paddingVertical: 1,
    overflow: 'hidden' as const,
  })
  return (
    <View style={{ gap: 6 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
        {chips.map((chip) =>
          onChoose ? (
            <Pressable
              key={chip.field}
              accessibilityRole="button"
              accessibilityLabel={GROUP_PLAN_PUBLISHING_COPY.change(
                GROUP_PLAN_PUBLISHING_COPY.fields[chip.field],
              )}
              accessibilityState={{ expanded: open === chip.field }}
              onPress={() => setOpen(open === chip.field ? undefined : chip.field)}
            >
              <Text style={chipStyle(open === chip.field)}>{chip.label}</Text>
            </Pressable>
          ) : (
            <Text key={chip.field} style={chipStyle(false)}>
              {chip.label}
            </Text>
          ),
        )}
      </View>
      {opened && onChoose ? (
        <SegmentedControl
          size="sm"
          ariaLabel={GROUP_PLAN_PUBLISHING_COPY.fields[opened.field]}
          options={opened.options.filter((o) => !o.disabled)}
          value={opened.value}
          onChange={(value) => {
            onChoose(opened.field, value)
            setOpen(undefined)
          }}
        />
      ) : null}
    </View>
  )
}
