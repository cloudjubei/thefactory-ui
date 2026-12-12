import { useState, type ReactNode } from 'react'
import { Pressable, Text, View } from 'react-native'

import {
  LAUNCH_MANAGER_COPY,
  PROCESS_MANAGER_AUTONOMY_OPTIONS,
  type LaunchManagerFallbackRow,
  type LaunchManagerView,
  type LaunchModelChipSlot,
  type ProcessManagerAutonomy,
  type ProcessManagerLimitKey,
} from '../../../headless'
import { nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { IconChevron } from '../../icons'
import SegmentedControl from '../../primitives/SegmentedControl'
import { LaunchCapField } from './LaunchCapsFields'

export type LaunchManagerChipProps = {
  view: LaunchManagerView
  /** The slot the host's model chip draws the manager's model with. */
  modelSlot: LaunchModelChipSlot
  /** The app's model chip; without one the card shows the model it starts from only. */
  renderModelChip?: (slot: LaunchModelChipSlot) => ReactNode
  busy?: boolean
  /** Starts unfolded. */
  defaultOpen?: boolean
  onLimit: (key: ProcessManagerLimitKey, text: string) => void
  onAutonomy: (autonomy: ProcessManagerAutonomy) => void
  /** The fallback model a credit stop moves a run to, where defaults are kept; launch cards show none. */
  fallback?: LaunchManagerFallbackRow
}

/** Native peer of the web `LaunchManagerChip`: the run's manager on a launch card, folded to one line. */
export default function LaunchManagerChip({
  view,
  modelSlot,
  renderModelChip,
  busy = false,
  defaultOpen = false,
  onLimit,
  onAutonomy,
  fallback,
}: LaunchManagerChipProps) {
  const { theme } = useNativeTheme()
  const [open, setOpen] = useState(defaultOpen)
  const shown = open || !view.valid
  const hint = PROCESS_MANAGER_AUTONOMY_OPTIONS.find((o) => o.value === view.autonomy)?.hint
  return (
    <View style={{ gap: nativeSpace[2] }}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: shown }}
        onPress={() => setOpen(!open)}
        style={{ flexDirection: 'row', alignItems: 'center', gap: nativeSpace[2] }}
      >
        <View style={{ transform: [{ rotate: shown ? '90deg' : '0deg' }] }}>
          <IconChevron size={12} color={theme.text.muted} />
        </View>
        <Text style={{ fontSize: 12, fontWeight: '500', color: theme.text.secondary }}>
          {view.label}
        </Text>
        <Text numberOfLines={1} style={{ flexShrink: 1, fontSize: 12, color: theme.text.muted }}>
          {view.summary}
        </Text>
      </Pressable>
      {shown ? (
        <View style={{ gap: nativeSpace[2] }}>
          {renderModelChip ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: nativeSpace[2] }}>
              <Text style={{ fontSize: 11.5, color: theme.text.muted }}>
                {LAUNCH_MANAGER_COPY.model}
              </Text>
              {renderModelChip(modelSlot)}
            </View>
          ) : null}
          {fallback ? (
            <View
              style={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                alignItems: 'center',
                gap: nativeSpace[2],
              }}
            >
              <Text style={{ fontSize: 11.5, color: theme.text.muted }}>
                {LAUNCH_MANAGER_COPY.fallback}
              </Text>
              {renderModelChip ? renderModelChip(fallback.slot) : null}
              <Text style={{ fontSize: 11.5, color: theme.text.muted }}>{fallback.line}</Text>
              {fallback.onClear ? (
                <Pressable accessibilityRole="button" hitSlop={8} onPress={fallback.onClear}>
                  <Text style={{ fontSize: 11.5, color: theme.accent.primary }}>
                    {LAUNCH_MANAGER_COPY.clearFallback}
                  </Text>
                </Pressable>
              ) : null}
            </View>
          ) : null}
          <SegmentedControl
            options={PROCESS_MANAGER_AUTONOMY_OPTIONS.map(({ value, label }) => ({
              value,
              label,
            }))}
            value={view.autonomy}
            onChange={(value) => {
              if (!busy) onAutonomy(value as ProcessManagerAutonomy)
            }}
          />
          {hint ? <Text style={{ fontSize: 11.5, color: theme.text.muted }}>{hint}</Text> : null}
          {view.limits.map((field) => (
            <LaunchCapField
              key={field.key}
              field={field}
              busy={busy}
              onChange={(text) => onLimit(field.key, text)}
            />
          ))}
        </View>
      ) : null}
    </View>
  )
}
