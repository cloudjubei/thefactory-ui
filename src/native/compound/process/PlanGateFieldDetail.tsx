import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'

import {
  PLAN_GATE_CHANGES_COPY,
  PLAN_GATE_ITEM_SIGNS,
  PLAN_GATE_ITEM_TONES,
  planGateClamp,
  type PlanGateFieldView,
  type PlanGateItem,
} from '../../../headless'
import { nativeFontFamilies } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import ToneBadge from '../chips/ToneBadge'

export type PlanGateFieldDetailProps = {
  field: PlanGateFieldView
  isNew: boolean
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

/** Native peer of the web `PlanGateFieldDetail`. */
export default function PlanGateFieldDetail({ field, isNew }: PlanGateFieldDetailProps) {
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
