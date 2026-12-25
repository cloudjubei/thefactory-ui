import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'

import {
  STORY_PLAN_REJECT_CONFIRM,
  parkNoteCopy,
  parkNoteRequired,
  type StoryPlanDecision,
  useStopDraft,
  useStopDraftSent,
} from '../../../headless'
import { nativeRadii } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import ParkNoteComposer from './ParkNoteComposer'

export type PlanGateDecisionsProps = {
  decisions: StoryPlanDecision[]
  onDecide: (choice: StoryPlanDecision['choice'], note?: string) => Promise<boolean> | void
}

/** Native peer of the web `PlanGateDecisions`. */
export default function PlanGateDecisions({ decisions, onDecide }: PlanGateDecisionsProps) {
  const { theme, status } = useNativeTheme()
  const [opened, setOpened] = useState<'note' | 'confirm' | undefined>(undefined)
  useStopDraft({ open: opened === 'confirm' })
  const markSent = useStopDraftSent()
  const send = (...answer: Parameters<typeof onDecide>) => markSent(onDecide(...answer))
  if (decisions.length === 0) return null
  if (opened === 'note') {
    return (
      <ParkNoteComposer
        copy={parkNoteCopy('request-changes')}
        required={parkNoteRequired('request-changes')}
        onSend={(note) => {
          send('request-changes', note)
          setOpened(undefined)
        }}
        onCancel={() => setOpened(undefined)}
      />
    )
  }
  if (opened === 'confirm') {
    return (
      <View style={{ gap: 8 }}>
        <Text style={{ fontSize: 12.5, color: theme.text.primary }}>
          {STORY_PLAN_REJECT_CONFIRM.question}
        </Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setOpened(undefined)
              send('reject')
            }}
            style={{
              borderRadius: nativeRadii[2],
              paddingHorizontal: 10,
              paddingVertical: 4,
              backgroundColor: status.stuck.softBg,
              borderColor: status.stuck.softBorder,
              borderWidth: 1,
            }}
          >
            <Text style={{ fontSize: 12.5, fontWeight: '500', color: status.stuck.softFg }}>
              {STORY_PLAN_REJECT_CONFIRM.confirm}
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => setOpened(undefined)}
            style={{ paddingHorizontal: 8, paddingVertical: 4 }}
          >
            <Text style={{ fontSize: 12.5, color: theme.text.secondary }}>
              {STORY_PLAN_REJECT_CONFIRM.cancel}
            </Text>
          </Pressable>
        </View>
      </View>
    )
  }
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {decisions.map((d) => (
        <Pressable
          key={d.choice}
          accessibilityRole="button"
          accessibilityState={{ disabled: d.disabled, busy: d.pending }}
          disabled={d.disabled}
          onPress={() => {
            if (d.takesNote) return setOpened('note')
            if (d.confirms) return setOpened('confirm')
            send(d.choice)
          }}
          style={{
            borderRadius: nativeRadii[2],
            paddingHorizontal: 12,
            paddingVertical: 5,
            opacity: d.disabled && !d.pending ? 0.5 : 1,
            backgroundColor: d.primary ? theme.accent.primary : 'transparent',
            borderColor: d.primary ? theme.accent.primary : theme.border.default,
            borderWidth: 1,
          }}
        >
          <Text
            style={{
              fontSize: 12.5,
              fontWeight: '500',
              color: d.primary ? theme.text.onAccent : theme.text.primary,
            }}
          >
            {d.label}
          </Text>
        </Pressable>
      ))}
    </View>
  )
}
