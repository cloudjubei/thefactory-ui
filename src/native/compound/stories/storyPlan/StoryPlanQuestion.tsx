import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'

import {
  STORY_PLAN_REVIEW_COPY,
  storyPlanQuestionTarget,
  type StoryPlanReview,
  type StoryPlanReviewQuestion,
} from '../../../../headless'
import { nativeRadii } from '../../../../tokens/native'
import { useNativeTheme } from '../../../hooks/useNativeTheme'
import { Button } from '../../../primitives/Button'
import { Textarea } from '../../../primitives/Textarea'
import ToneBadge from '../../chips/ToneBadge'
import { storyPlanFlashStyle } from './storyPlanRow'

export type StoryPlanQuestionProps = {
  question: StoryPlanReviewQuestion
  review: Pick<StoryPlanReview, 'answer' | 'isOwnOpen' | 'setOwnOpen' | 'flash'>
}

function OptionRow({
  label,
  effect,
  recommended,
  picked,
  disabled,
  onPick,
}: {
  label: string
  effect?: string
  recommended?: boolean
  picked: boolean
  disabled: boolean
  onPick: () => void
}) {
  const { theme } = useNativeTheme()
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{ checked: picked, disabled }}
      disabled={disabled}
      onPress={onPick}
      style={{
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 10,
        paddingHorizontal: 12,
        paddingVertical: 10,
        borderRadius: nativeRadii[3],
        borderWidth: 1,
        borderColor: picked ? theme.accent.primary : theme.border.default,
        backgroundColor: picked ? theme.accent.softBg : theme.surface.raised,
      }}
    >
      <View
        style={{
          width: 16,
          height: 16,
          marginTop: 1,
          borderRadius: 8,
          borderWidth: picked ? 5 : 1.5,
          borderColor: picked ? theme.accent.primary : theme.border.strong,
        }}
      />
      <View style={{ flex: 1, gap: 3 }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
          <Text style={{ fontSize: 13.5, fontWeight: '500', color: theme.text.primary }}>
            {label}
          </Text>
          {recommended ? (
            <ToneBadge tone="done" label={STORY_PLAN_REVIEW_COPY.recommended} />
          ) : null}
        </View>
        {effect ? (
          <Text style={{ fontSize: 12.5, lineHeight: 17, color: theme.text.secondary }}>
            {effect}
          </Text>
        ) : null}
      </View>
    </Pressable>
  )
}

/** Native peer of the web `StoryPlanQuestion`. */
export default function StoryPlanQuestion({ question, review }: StoryPlanQuestionProps) {
  const { theme, status } = useNativeTheme()
  const [draft, setDraft] = useState('')
  const writing = review.isOwnOpen(question.id) || question.options.length === 0
  const send = () => {
    const text = draft.trim()
    if (!text) return
    review.answer(question.id, text)
    review.setOwnOpen(question.id, false)
    setDraft('')
  }
  return (
    <View
      style={{
        gap: 12,
        paddingHorizontal: 14,
        paddingVertical: 12,
        borderRadius: 10,
        borderWidth: 1,
        backgroundColor: status.on_hold.softBg,
        borderColor: status.on_hold.softBorder,
        ...storyPlanFlashStyle(review.flash, storyPlanQuestionTarget(question.id), theme),
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <View
          style={{
            width: 20,
            height: 20,
            borderRadius: 10,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: status.on_hold.bg,
          }}
        >
          <Text style={{ fontSize: 12, fontWeight: '700', color: status.on_hold.fg }}>?</Text>
        </View>
        <Text
          style={{
            flex: 1,
            fontSize: 11,
            fontWeight: '600',
            letterSpacing: 0.5,
            textTransform: 'uppercase',
            color: status.on_hold.softFg,
          }}
        >
          {STORY_PLAN_REVIEW_COPY.asks}
        </Text>
        {question.answered ? (
          <ToneBadge tone="done" label={STORY_PLAN_REVIEW_COPY.answered} />
        ) : null}
      </View>
      <Text
        style={{ fontSize: 14.5, fontWeight: '500', lineHeight: 20, color: theme.text.primary }}
      >
        {question.question}
      </Text>
      {question.options.length > 0 || question.own !== undefined ? (
        <View accessibilityRole="radiogroup" style={{ gap: 8 }}>
          {question.options.map((o) => (
            <OptionRow
              key={o.text}
              label={o.text}
              {...(o.effect ? { effect: o.effect } : {})}
              recommended={o.recommended}
              picked={o.picked}
              disabled={question.sending && o.picked}
              onPick={() => review.answer(question.id, o.text)}
            />
          ))}
          {question.own !== undefined ? (
            <OptionRow label={question.own} picked disabled onPick={() => undefined} />
          ) : null}
        </View>
      ) : null}
      {writing ? (
        <View style={{ gap: 8 }}>
          <Textarea
            rows={2}
            value={draft}
            onChangeText={setDraft}
            placeholder={STORY_PLAN_REVIEW_COPY.ownPlaceholder}
            accessibilityLabel={STORY_PLAN_REVIEW_COPY.ownPlaceholder}
            autoFocus={question.options.length > 0}
          />
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Button size="sm" disabled={!draft.trim()} onPress={send}>
              {STORY_PLAN_REVIEW_COPY.ownSend}
            </Button>
            {question.options.length > 0 ? (
              <Button
                size="sm"
                variant="ghost"
                onPress={() => {
                  setDraft('')
                  review.setOwnOpen(question.id, false)
                }}
              >
                {STORY_PLAN_REVIEW_COPY.ownCancel}
              </Button>
            ) : null}
          </View>
        </View>
      ) : (
        <Pressable
          accessibilityRole="button"
          onPress={() => review.setOwnOpen(question.id, true)}
          style={{ alignSelf: 'flex-start' }}
        >
          <Text style={{ fontSize: 12.5, color: theme.accent.primary }}>
            {STORY_PLAN_REVIEW_COPY.ownWords}
          </Text>
        </Pressable>
      )}
    </View>
  )
}
