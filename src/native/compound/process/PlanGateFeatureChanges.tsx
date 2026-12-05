import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'

import {
  PLAN_GATE_CHANGES_COPY,
  PLAN_GATE_ITEM_SIGNS,
  PLAN_GATE_ITEM_TONES,
  planGateClamp,
  type PlanGateFeatureView,
  type PlanGateFieldView,
  type PlanGateItem,
} from '../../../headless'
import { nativeFontFamilies } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { IconChevronDown, IconChevronRight } from '../../icons'
import ToneBadge from '../chips/ToneBadge'
import PlanGateMarkChip from './PlanGateMarkChip'

export type PlanGateFeatureChangesProps = {
  feature: PlanGateFeatureView
  /** The field shown open at first, as a tap would open it. */
  initialOpen?: string
}

function SideLabel({ text }: { text: string }) {
  const { theme } = useNativeTheme()
  return (
    <Text
      style={{
        fontSize: 10.5,
        fontWeight: '600',
        textTransform: 'uppercase',
        color: theme.text.muted,
      }}
    >
      {text}
    </Text>
  )
}

function Clamped({ text, struck, open }: { text: string; struck?: boolean; open: boolean }) {
  const { theme } = useNativeTheme()
  return (
    <Text
      style={{
        fontSize: 12,
        color: struck ? theme.text.muted : theme.text.primary,
        textDecorationLine: struck ? 'line-through' : 'none',
      }}
    >
      {open ? text : planGateClamp(text).text}
    </Text>
  )
}

function MoreToggle({ open, onToggle }: { open: boolean; onToggle: () => void }) {
  const { theme } = useNativeTheme()
  return (
    <Pressable accessibilityRole="button" onPress={onToggle} style={{ alignSelf: 'flex-start' }}>
      <Text
        style={{ fontSize: 11.5, color: theme.text.secondary, textDecorationLine: 'underline' }}
      >
        {open ? PLAN_GATE_CHANGES_COPY.less : PLAN_GATE_CHANGES_COPY.more}
      </Text>
    </Pressable>
  )
}

function ListItem({ item }: { item: PlanGateItem }) {
  const { theme, status } = useNativeTheme()
  const color =
    item.sign === 'kept' ? theme.text.secondary : status[PLAN_GATE_ITEM_TONES[item.sign]].softFg
  const decoration = item.sign === 'removed' ? 'line-through' : 'none'
  return (
    <View style={{ flexDirection: 'row', gap: 6 }}>
      <Text style={{ width: 10, textAlign: 'center', fontSize: 12, color }}>
        {PLAN_GATE_ITEM_SIGNS[item.sign]}
      </Text>
      <Text
        style={{
          flex: 1,
          fontFamily: nativeFontFamilies.mono,
          fontSize: 11.5,
          color,
          textDecorationLine: decoration,
        }}
      >
        {item.text}
      </Text>
    </View>
  )
}

function FieldDetail({ field, isNew }: { field: PlanGateFieldView; isNew: boolean }) {
  const [more, setMore] = useState(false)
  const toggle = () => setMore((m) => !m)
  if (field.kind === 'text') {
    return (
      <View style={{ gap: 6 }}>
        {field.before !== undefined ? (
          <View style={{ gap: 2 }}>
            <SideLabel text={PLAN_GATE_CHANGES_COPY.was} />
            <Clamped text={field.before} struck open={more} />
          </View>
        ) : null}
        <View style={{ gap: 2 }}>
          {!isNew ? <SideLabel text={PLAN_GATE_CHANGES_COPY.now} /> : null}
          <Clamped text={field.after} open={more} />
        </View>
        {field.long ? <MoreToggle open={more} onToggle={toggle} /> : null}
      </View>
    )
  }
  if (field.kind === 'list') {
    return (
      <View style={{ gap: 2 }}>
        {field.items.map((item) => (
          <ListItem key={`${item.sign}:${item.text}`} item={item} />
        ))}
      </View>
    )
  }
  const notesLong = [field.notesBefore, field.notesAfter].some(
    (n) => n !== undefined && planGateClamp(n).clamped,
  )
  return (
    <View style={{ gap: 6 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4 }}>
        {field.kinds.map((k) => (
          <ToneBadge
            key={`${k.sign}:${k.text}`}
            tone={PLAN_GATE_ITEM_TONES[k.sign]}
            label={[PLAN_GATE_ITEM_SIGNS[k.sign], k.text].filter(Boolean).join(' ')}
          />
        ))}
      </View>
      {field.notesBefore !== undefined ? (
        <Clamped text={field.notesBefore} struck open={more} />
      ) : null}
      {field.notesAfter !== undefined ? <Clamped text={field.notesAfter} open={more} /> : null}
      {notesLong ? <MoreToggle open={more} onToggle={toggle} /> : null}
    </View>
  )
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
                  <FieldDetail field={f} isNew={isNew} />
                </View>
              ) : null}
            </View>
          )
        })}
      </View>
    </View>
  )
}
