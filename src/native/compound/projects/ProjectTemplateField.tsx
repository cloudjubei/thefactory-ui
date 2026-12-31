import { Pressable, Text, View } from 'react-native'

import {
  isTemplateFixedTab,
  isTemplateTabPicked,
  PROJECT_VIEW_COPY,
  projectIsTemplate,
  SHELL_TAB_DEFS,
  withTemplateTab,
} from '../../../headless'
import { nativeRadii, nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { IconCheck } from '../../icons'
import { Switch } from '../../primitives/Switch'

export type ProjectTemplateFieldProps = {
  /** The project's metadata. */
  metadata: Record<string, unknown>
  /** The metadata with the choice as edited. */
  onChange: (metadata: Record<string, unknown>) => void
}

/** Native peer of the web `ProjectTemplateField`. */
export default function ProjectTemplateField({ metadata, onChange }: ProjectTemplateFieldProps) {
  const { theme } = useNativeTheme()
  const on = projectIsTemplate(metadata)
  const title = { fontSize: 14, fontWeight: '500', color: theme.text.primary } as const
  const hint = { fontSize: 12, color: theme.text.secondary }
  return (
    <View style={{ gap: nativeSpace[4] }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: nativeSpace[4] }}>
        <View style={{ flex: 1 }}>
          <Text style={title}>{PROJECT_VIEW_COPY.isTemplate}</Text>
          <Text style={hint}>{PROJECT_VIEW_COPY.isTemplateHint}</Text>
        </View>
        <Switch
          checked={on}
          accessibilityLabel={PROJECT_VIEW_COPY.isTemplate}
          testID="project-is-template"
          onCheckedChange={(isTemplate) => onChange({ ...metadata, isTemplate })}
        />
      </View>
      {on ? (
        <View
          style={{
            gap: nativeSpace[2],
            padding: nativeSpace[5],
            borderWidth: 1,
            borderColor: theme.border.subtle,
            borderRadius: nativeRadii[2],
          }}
        >
          <Text style={title}>{PROJECT_VIEW_COPY.tabs}</Text>
          <Text style={hint}>{PROJECT_VIEW_COPY.tabsHint}</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            {SHELL_TAB_DEFS.map(({ key, label }) => (
              <TabTick
                key={key}
                label={label}
                testID={`project-template-tab-${key}`}
                checked={isTemplateTabPicked(key, metadata)}
                fixed={isTemplateFixedTab(key)}
                onChange={(checked) => onChange(withTemplateTab(metadata, key, checked))}
              />
            ))}
          </View>
        </View>
      ) : null}
    </View>
  )
}

function TabTick({
  label,
  checked,
  fixed,
  testID,
  onChange,
}: {
  label: string
  checked: boolean
  fixed: boolean
  testID: string
  onChange: (checked: boolean) => void
}) {
  const { theme } = useNativeTheme()
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      accessibilityState={{ checked, disabled: fixed }}
      disabled={fixed}
      testID={testID}
      onPress={() => onChange(!checked)}
      style={{
        width: '50%',
        minHeight: 44,
        flexDirection: 'row',
        alignItems: 'center',
        gap: nativeSpace[4],
        opacity: fixed ? 0.55 : 1,
      }}
    >
      <View
        style={{
          width: 20,
          height: 20,
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: 4,
          borderWidth: 1,
          borderColor: checked ? theme.accent.primary : theme.border.default,
          backgroundColor: checked ? theme.accent.primary : 'transparent',
        }}
      >
        {checked ? <IconCheck size={14} color={theme.text.inverted} /> : null}
      </View>
      <Text style={{ fontSize: 14, color: theme.text.primary }}>{label}</Text>
    </Pressable>
  )
}
