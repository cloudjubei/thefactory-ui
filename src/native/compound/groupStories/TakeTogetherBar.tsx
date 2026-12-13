import { Text, View } from 'react-native'

import { TAKE_TOGETHER_TEXT, type TakeTogetherView } from '../../../headless'
import { nativeRadii, nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { Button } from '../../primitives/Button'
import { Input } from '../../primitives/Input'
import { GroupStoryChip } from './GroupStoryBits'

/** What the Tickets tab does with tickets picked to take, alone or together. */
export type TakeTogetherActions = {
  /** Pick a ticket that can be taken, or unpick it. Without it, no row can be picked. */
  onTogglePick: (ticketKey: string) => void
  /** Take the picked tickets: one plan, in the first one's chat, any others with it. */
  onTakePicked: () => void
  /** Unpick every ticket. */
  onClearPicks: () => void
  /** What is typed in the reference tickets field. */
  onReferencesChange: (text: string) => void
  /** Put a suggested reference ticket in place of the word being typed. */
  onPickReference: (ticketKey: string) => void
  /** Remove a reference ticket the picked ones suggested. */
  onRemoveSuggested: (ticketKey: string) => void
}

export type TakeTogetherBarProps = Omit<TakeTogetherActions, 'onTogglePick'> & {
  view: TakeTogetherView
}

/**
 * Native peer of [web's `TakeTogetherBar`](../../../web/compound/groupStories/TakeTogetherBar.tsx):
 * how many tickets are picked, the keys in the order picked, Take for one and
 * Take together for more, and the reference tickets — the suggested ones,
 * each removable, then the field — read for the plan only.
 */
export default function TakeTogetherBar({
  view,
  onTakePicked,
  onClearPicks,
  onReferencesChange,
  onPickReference,
  onRemoveSuggested,
}: TakeTogetherBarProps) {
  const { theme } = useNativeTheme()
  const { references } = view
  return (
    <View
      accessibilityLabel={view.label}
      style={{
        gap: nativeSpace[2],
        padding: nativeSpace[3],
        borderRadius: nativeRadii[2],
        borderWidth: 1,
        borderColor: theme.accent.softBorder,
        backgroundColor: theme.surface.raised,
      }}
    >
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: nativeSpace[2],
        }}
      >
        <Text style={{ fontSize: 13, fontWeight: '500', color: theme.text.primary }}>
          {view.line}
        </Text>
        {view.keys.map((key) => (
          <GroupStoryChip key={key} label={key} />
        ))}
      </View>
      {view.hint ? (
        <Text style={{ fontSize: 12, color: theme.text.muted }}>{view.hint}</Text>
      ) : null}
      <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: nativeSpace[2] }}>
        <Button size="sm" variant="ghost" disabled={view.taking} onPress={onClearPicks}>
          {view.clear}
        </Button>
        <Button
          size="sm"
          variant="primary"
          loading={view.taking}
          disabled={!view.canTake}
          onPress={onTakePicked}
        >
          {view.button}
        </Button>
      </View>
      <Text style={{ fontSize: 12, fontWeight: '500', color: theme.text.secondary }}>
        {references.label}
      </Text>
      {references.suggested.length > 0 ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: nativeSpace[1] }}>
          {references.suggested.map((key) => (
            <Button
              key={key}
              size="sm"
              variant="secondary"
              accessibilityLabel={TAKE_TOGETHER_TEXT.removeReference(key)}
              disabled={view.taking}
              onPress={() => onRemoveSuggested(key)}
            >
              {`${key} ×`}
            </Button>
          ))}
        </View>
      ) : null}
      <Input
        value={references.text}
        placeholder={references.placeholder}
        accessibilityLabel={references.label}
        autoCapitalize="characters"
        disabled={view.taking}
        onChangeText={onReferencesChange}
      />
      {references.suggestions.length > 0 ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: nativeSpace[1] }}>
          {references.suggestions.map((key) => (
            <Button
              key={key}
              size="sm"
              variant="secondary"
              disabled={view.taking}
              onPress={() => onPickReference(key)}
            >
              {key}
            </Button>
          ))}
        </View>
      ) : null}
      <Text style={{ fontSize: 12, color: theme.text.muted }}>{references.note}</Text>
    </View>
  )
}
