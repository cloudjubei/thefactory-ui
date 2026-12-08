import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import {
  CONNECTION_SCOPE_COPY,
  USED_BY_DEFAULT_LAYOUT,
  toggleUsedBy,
  usedByChanged,
  usedByDraftOf,
  usedByEverywhere,
  usedByHint,
  usedByOptions,
  usedByScopeOf,
  type ConnectionScopeChange,
  type ConnectionScopeNames,
  type ProviderConnectionScope,
  type UsedByLayout,
  type UsedByOption,
} from '../../../headless'
import { nativeRadii, nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { IconCheck } from '../../icons'
import { Button } from '../../primitives/Button'
import { Switch } from '../../primitives/Switch'

export type ConnectionUsedByEditorProps = {
  /** Who uses the connection now; absent is everywhere. */
  scope: ProviderConnectionScope | undefined
  names: ConnectionScopeNames
  /** Store the Used by; `null` is everywhere. */
  onSave: (change: ConnectionScopeChange) => void
  onCancel: () => void
  layout?: UsedByLayout
}

function Pill({ option, onPress }: { option: UsedByOption; onPress: () => void }) {
  const { theme } = useNativeTheme()
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: option.on }}
      accessibilityLabel={option.label}
      hitSlop={4}
      onPress={onPress}
      style={{
        borderRadius: nativeRadii.round,
        borderWidth: 1,
        borderColor: option.on ? theme.accent.primary : theme.border.subtle,
        backgroundColor: option.on ? theme.accent.softBg : 'transparent',
        paddingHorizontal: 10,
        paddingVertical: 4,
      }}
    >
      <Text style={{ fontSize: 12, color: option.on ? theme.text.primary : theme.text.muted }}>
        {option.label}
      </Text>
    </Pressable>
  )
}

function Row({
  option,
  divided,
  onPress,
}: {
  option: UsedByOption
  divided: boolean
  onPress: () => void
}) {
  const { theme } = useNativeTheme()
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: option.on }}
      accessibilityLabel={option.label}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 44,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: nativeSpace[2],
        paddingHorizontal: nativeSpace[3],
        backgroundColor: pressed ? theme.surface.hover : 'transparent',
        ...(divided ? { borderTopWidth: 1, borderTopColor: theme.border.subtle } : {}),
      })}
    >
      <Text style={{ fontSize: 14, color: option.on ? theme.text.primary : theme.text.secondary }}>
        {option.label}
      </Text>
      {option.on ? <IconCheck size={16} color={theme.accent.primary} /> : null}
    </Pressable>
  )
}

function Options({
  title,
  options,
  layout,
  onToggle,
}: {
  title: string
  options: UsedByOption[]
  layout: UsedByLayout
  onToggle: (option: UsedByOption) => void
}) {
  const { theme } = useNativeTheme()
  if (options.length === 0) return null
  return (
    <View style={{ gap: 6 }}>
      <Text style={{ fontSize: 12, fontWeight: '500', color: theme.text.secondary }}>{title}</Text>
      {layout === 'pills' ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {options.map((o) => (
            <Pill key={o.id} option={o} onPress={() => onToggle(o)} />
          ))}
        </View>
      ) : (
        <View
          style={{
            borderWidth: 1,
            borderColor: theme.border.subtle,
            borderRadius: nativeRadii[2],
            overflow: 'hidden',
          }}
        >
          {options.map((o, i) => (
            <Row key={o.id} option={o} divided={i > 0} onPress={() => onToggle(o)} />
          ))}
        </View>
      )}
    </View>
  )
}

/** Native peer of web's `ConnectionUsedByEditor`: everywhere, or the groups and projects chosen, saved as one change. */
export default function ConnectionUsedByEditor({
  scope,
  names,
  onSave,
  onCancel,
  layout = USED_BY_DEFAULT_LAYOUT,
}: ConnectionUsedByEditorProps) {
  const { theme } = useNativeTheme()
  const [draft, setDraft] = useState(() => usedByDraftOf(scope))
  const options = usedByOptions(draft, names)
  const toggle = (option: UsedByOption) => setDraft(toggleUsedBy(draft, option.kind, option.id))

  return (
    <View style={{ gap: nativeSpace[3] }}>
      <View style={{ gap: nativeSpace[1] }}>
        <Switch
          checked={draft.everywhere}
          onCheckedChange={(on) => setDraft(usedByEverywhere(draft, on))}
          label={CONNECTION_SCOPE_COPY.everywhere}
        />
        <Text style={{ fontSize: 12, color: theme.text.secondary }}>{usedByHint(draft)}</Text>
      </View>
      {draft.everywhere ? null : (
        <>
          <Options
            title={CONNECTION_SCOPE_COPY.groups}
            options={options.filter((o) => o.kind === 'group')}
            layout={layout}
            onToggle={toggle}
          />
          <Options
            title={CONNECTION_SCOPE_COPY.projects}
            options={options.filter((o) => o.kind === 'project')}
            layout={layout}
            onToggle={toggle}
          />
        </>
      )}
      <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: nativeSpace[2] }}>
        <Button variant="outline" onPress={onCancel}>
          Cancel
        </Button>
        <Button
          onPress={() => onSave(usedByScopeOf(draft))}
          disabled={!usedByChanged(scope, draft)}
        >
          Save
        </Button>
      </View>
    </View>
  )
}
