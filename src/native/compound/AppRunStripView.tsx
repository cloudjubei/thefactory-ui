import { useEffect, useState } from 'react'
import { ScrollView, Text, View } from 'react-native'

import {
  APP_RUN_STRIP_COPY as COPY,
  APP_RUN_STRIP_STOP_COPY as STOP,
} from '../../headless/utils/appRunStripConstants'
import type {
  AppRunStripAnswer,
  AppRunStripState,
  AppRunStripStep,
  AppRunStripView as StripView,
} from '../../headless/utils/appRunStripTypes'
import { useNativeTheme, type NativeThemeValue } from '../hooks/useNativeTheme'
import { IconCheck } from '../icons'
import { Button } from '../primitives/Button'
import { Input } from '../primitives/Input'
import { Modal } from '../primitives/Modal'
import Spinner from '../primitives/Spinner'

export type AppRunStripViewProps = {
  view: StripView
  /** The steps and the feed are shown. */
  open: boolean
  onOpenChange: (open: boolean) => void
  onPress: (answer: AppRunStripAnswer) => void
  /** Send the person's own words as the answer. */
  onReply: (words: string) => void
  /** End the run; the strip has asked first. */
  onStop: () => void
  onDismiss: () => void
  /** Open the full run. */
  onDetails: () => void
  error?: string
}

const DRAWER_MAX_HEIGHT = 340

function toneOf({ theme, status }: NativeThemeValue, state: AppRunStripState) {
  switch (state) {
    case 'working':
      return { bg: theme.accent.softBg, fg: theme.text.primary }
    case 'waiting':
      return { bg: theme.surface.muted, fg: theme.text.primary }
    case 'needs-you':
      return { bg: status.review.softBg, fg: status.review.softFg }
    case 'stopped':
      return { bg: status.stuck.softBg, fg: status.stuck.softFg }
    case 'finished':
      return { bg: status.done.softBg, fg: status.done.softFg }
  }
}

/**
 * Native peer of the web `AppRunStripView`: how far the run is, where it
 * stands and what is happening in plain words, the answers it needs as
 * buttons, and — opened — its steps and what happened so far. It only draws.
 */
export default function AppRunStripView({
  view,
  open,
  onOpenChange,
  onPress,
  onReply,
  onStop,
  onDismiss,
  onDetails,
  error,
}: AppRunStripViewProps) {
  const look = useNativeTheme()
  const { theme, status } = look
  const [confirming, setConfirming] = useState(false)
  useEffect(() => {
    if (!view.canStop) setConfirming(false)
  }, [view.canStop])
  const busy = view.state === 'working' || view.state === 'waiting'
  const tone = toneOf(look, view.state)
  const askStop = () => setConfirming(true)

  return (
    <View accessibilityLabel={COPY.label} style={{ backgroundColor: theme.surface.raised }}>
      <View
        accessibilityRole="progressbar"
        accessibilityLabel={COPY.label}
        accessibilityValue={{ min: 0, max: 100, now: Math.round(view.progress * 100) }}
        style={{ height: 4, backgroundColor: theme.border.subtle }}
      >
        <View
          style={{
            height: 4,
            width: `${view.progress * 100}%`,
            backgroundColor: theme.accent.primary,
          }}
        />
      </View>
      <View
        style={{
          gap: 10,
          paddingHorizontal: 16,
          paddingVertical: 10,
          backgroundColor: tone.bg,
          borderBottomWidth: 1,
          borderBottomColor: theme.border.subtle,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          {busy ? <Spinner size={20} color={theme.accent.primary} /> : null}
          <View accessibilityLiveRegion="polite" style={{ flex: 1, minWidth: 0 }}>
            <Text style={{ fontSize: 15, fontWeight: '600', color: tone.fg }}>{view.title}</Text>
            <Text
              {...(busy ? { numberOfLines: 1 } : {})}
              style={{ fontSize: 14, lineHeight: 20, color: tone.fg }}
            >
              {view.line}
            </Text>
          </View>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
          {view.answers.map((answer) => (
            <Button
              key={`${view.stopKey}:${answer.key}`}
              variant={answer.primary ? 'primary' : 'secondary'}
              onPress={() => onPress(answer)}
            >
              {answer.label}
            </Button>
          ))}
          {busy && view.canStop ? (
            <Button variant="secondary" onPress={askStop}>
              {COPY.stop}
            </Button>
          ) : null}
          {view.canDismiss ? (
            <Button variant="secondary" onPress={onDismiss}>
              {COPY.dismiss}
            </Button>
          ) : null}
          <Button
            variant="ghost"
            accessibilityState={{ expanded: open }}
            onPress={() => onOpenChange(!open)}
          >
            {open ? COPY.hide : COPY.showAll}
          </Button>
        </View>
        {view.reply ? <Reply key={view.stopKey} onReply={onReply} /> : null}
        {error ? (
          <Text
            accessibilityRole="alert"
            style={{ fontSize: 14, fontWeight: '500', color: status.stuck.softFg }}
          >
            {error}
          </Text>
        ) : null}
      </View>
      {open ? (
        <ScrollView
          style={{
            maxHeight: DRAWER_MAX_HEIGHT,
            borderBottomWidth: 1,
            borderBottomColor: theme.border.subtle,
          }}
          contentContainerStyle={{ gap: 10, paddingHorizontal: 16, paddingVertical: 10 }}
        >
          <View>
            {view.steps.map((step, i) => (
              <StepRow key={step.id} step={step} at={i + 1} />
            ))}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4 }}>
              <Button variant="ghost" size="sm" onPress={onDetails}>
                {COPY.details}
              </Button>
              {!busy && view.canStop ? (
                <Button variant="ghost" size="sm" onPress={askStop}>
                  {COPY.stop}
                </Button>
              ) : null}
            </View>
          </View>
          {view.feed.length > 0 ? (
            <View>
              {view.feed.map((line, i) => (
                <View
                  key={line.id}
                  style={{
                    flexDirection: 'row',
                    gap: 10,
                    paddingVertical: 8,
                    borderTopWidth: i === 0 ? 0 : 1,
                    borderTopColor: theme.border.subtle,
                  }}
                >
                  <Text
                    style={{
                      width: 48,
                      fontSize: 13,
                      lineHeight: 20,
                      fontVariant: ['tabular-nums'],
                      color: theme.text.secondary,
                    }}
                  >
                    {line.time}
                  </Text>
                  <Text
                    style={{ flex: 1, fontSize: 14, lineHeight: 20, color: theme.text.primary }}
                  >
                    {line.text}
                  </Text>
                </View>
              ))}
            </View>
          ) : (
            <Text style={{ fontSize: 14, color: theme.text.secondary }}>{COPY.nothingYet}</Text>
          )}
        </ScrollView>
      ) : null}
      {confirming ? (
        <Modal isOpen onClose={() => setConfirming(false)} title={STOP.title} size="sm">
          <View style={{ gap: 12 }}>
            <Text style={{ fontSize: 13, color: theme.text.secondary }}>{STOP.body}</Text>
            <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 8 }}>
              <Button size="sm" variant="ghost" onPress={() => setConfirming(false)}>
                {STOP.cancel}
              </Button>
              <Button
                size="sm"
                variant="danger"
                onPress={() => {
                  setConfirming(false)
                  onStop()
                }}
              >
                {STOP.confirm}
              </Button>
            </View>
          </View>
        </Modal>
      ) : null}
    </View>
  )
}

function StepRow({ step, at }: { step: AppRunStripStep; at: number }) {
  const { theme, status } = useNativeTheme()
  const now = step.state === 'now'
  const done = step.state === 'done'
  const ink = done ? status.done.softFg : now ? theme.accent.primary : theme.text.secondary
  return (
    <View
      accessible
      accessibilityLabel={`${step.name}, ${COPY.stepState[step.state]}`}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 }}
    >
      <View
        style={{
          width: 22,
          height: 22,
          borderRadius: 11,
          borderWidth: 2,
          alignItems: 'center',
          justifyContent: 'center',
          borderColor: done
            ? status.done.softBorder
            : now
              ? theme.accent.primary
              : theme.border.strong,
          backgroundColor: done ? status.done.softBg : 'transparent',
        }}
      >
        {done ? (
          <IconCheck size={12} color={ink} />
        ) : (
          <Text style={{ fontSize: 12, fontWeight: '700', color: ink }}>{at}</Text>
        )}
      </View>
      <Text
        style={{
          flexShrink: 1,
          fontSize: 14,
          fontWeight: '600',
          color: now ? theme.accent.primary : theme.text.primary,
        }}
      >
        {step.name}
      </Text>
    </View>
  )
}

function Reply({ onReply }: { onReply: (words: string) => void }) {
  const [words, setWords] = useState('')
  const send = () => {
    if (words.trim()) onReply(words)
  }
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Input
          accessibilityLabel={COPY.replyLabel}
          placeholder={COPY.replyPlaceholder}
          value={words}
          onChangeText={setWords}
          onSubmitEditing={send}
        />
      </View>
      <Button variant="secondary" disabled={!words.trim()} onPress={send}>
        {COPY.send}
      </Button>
    </View>
  )
}
