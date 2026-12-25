import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'

import {
  STORY_PLAN_GATE_COPY,
  STORY_PLAN_REJECT_CONFIRM,
  STORY_PLAN_REVIEW_COPY,
  parkNoteRequired,
  type StoryPlanReview,
  type StoryPlanReviewButton,
  STOP_DRAFT_COPY,
} from '../../../../headless'
import { useNativeTheme } from '../../../hooks/useNativeTheme'
import Alert from '../../../primitives/Alert'
import { Button } from '../../../primitives/Button'
import SegmentedControl from '../../../primitives/SegmentedControl'
import { Switch } from '../../../primitives/Switch'
import ParkNoteComposer from '../../process/ParkNoteComposer'
import EvidenceChips from '../../supervisor/EvidenceChips'
import { storyPlanToneColor } from './storyPlanRow'

export type StoryPlanStripProps = {
  review: StoryPlanReview
  onOpenRun: (runId: string) => void
}

const NOTE_COPY = {
  prompt: STORY_PLAN_REVIEW_COPY.notePrompt,
  submitLabel: STORY_PLAN_REVIEW_COPY.noteSend,
}

function Decisions({ review }: { review: StoryPlanReview }) {
  const { theme } = useNativeTheme()
  const [confirming, setConfirming] = useState(false)
  if (confirming) {
    return (
      <View style={{ width: '100%', gap: 8 }}>
        <Text style={{ fontSize: 12.5, color: theme.text.primary }}>
          {STORY_PLAN_REJECT_CONFIRM.question}
        </Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Button
            size="sm"
            variant="danger"
            onPress={() => {
              setConfirming(false)
              review.decide('reject')
            }}
          >
            {STORY_PLAN_REJECT_CONFIRM.confirm}
          </Button>
          <Button size="sm" variant="ghost" onPress={() => setConfirming(false)}>
            {STORY_PLAN_REJECT_CONFIRM.cancel}
          </Button>
        </View>
      </View>
    )
  }
  const press = (b: StoryPlanReviewButton) => {
    if (b.takesNote) return review.setNoteOpen(true)
    if (b.confirms) return setConfirming(true)
    review.decide(b.choice)
  }
  return (
    <View style={{ width: '100%', flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {review.buttons.map((b) => (
        <Button
          key={b.choice}
          size="sm"
          variant={b.variant}
          disabled={b.disabled}
          loading={b.pending}
          onPress={() => press(b)}
        >
          {b.label}
        </Button>
      ))}
    </View>
  )
}

/**
 * Native peer of the web `StoryPlanStrip`: the same two lines, wrapping on a
 * phone, the answers on a line of their own. A jump outlines what it lands on
 * and shows only what the plan changes; the list is short enough to see it.
 */
export default function StoryPlanStrip({ review, onOpenRun }: StoryPlanStripProps) {
  const { theme, status } = useNativeTheme()
  if (!review.stage) return null
  const view = review.view
  const openRun = review.runId ? (
    <Pressable accessibilityRole="button" onPress={() => onOpenRun(review.runId!)}>
      <Text style={{ fontSize: 12.5, color: theme.text.muted }}>
        {STORY_PLAN_REVIEW_COPY.openRun}
      </Text>
    </Pressable>
  ) : null
  return (
    <View
      accessibilityLabel={review.title}
      style={{
        gap: 8,
        paddingHorizontal: 14,
        paddingVertical: 10,
        borderBottomWidth: 1,
        borderBottomColor: status.review.softBorder,
        backgroundColor: review.waiting ? status.review.softBg : theme.surface.base,
      }}
    >
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
        <Text style={{ fontSize: 14, fontWeight: '600', color: theme.text.primary }}>
          {review.title}
        </Text>
        {review.waiting ? (
          <>
            {view?.questionsLine ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => view.questionTarget && review.jump(view.questionTarget)}
              >
                <Text style={{ fontSize: 12.5, fontWeight: '600', color: status.on_hold.softFg }}>
                  {view.questionsLine}
                </Text>
              </Pressable>
            ) : null}
            {openRun}
            <Decisions key={review.stop} review={review} />
          </>
        ) : (
          <>
            {review.line ? (
              <Text style={{ fontSize: 13, color: theme.text.secondary }}>{review.line}</Text>
            ) : null}
            {openRun}
          </>
        )}
      </View>
      {review.noteUnsent ? (
        <Alert variant="info" onDismiss={() => review.setNote('')}>
          {`${STOP_DRAFT_COPY.changed}\n${review.note}`}
        </Alert>
      ) : null}
      {review.noteOpen ? (
        <View style={{ gap: 8 }}>
          <Text style={{ fontSize: 13, fontWeight: '600', color: theme.text.primary }}>
            {STORY_PLAN_REVIEW_COPY.notePrompt}
          </Text>
          <ParkNoteComposer
            copy={NOTE_COPY}
            required={parkNoteRequired('request-changes')}
            initialDraft={review.note}
            onDraftChange={review.setNote}
            onSend={(note) => review.decide('request-changes', note)}
            onCancel={() => review.setNoteOpen(false)}
          />
        </View>
      ) : null}
      {review.waiting && view ? (
        <View style={{ gap: 8 }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 14 }}>
            {view.counts.map((c) =>
              c.target ? (
                <Pressable
                  key={c.key}
                  accessibilityRole="button"
                  onPress={() => review.jump(c.target!)}
                >
                  <Text
                    style={{
                      fontSize: 13,
                      fontWeight: '600',
                      color: storyPlanToneColor(c.tone, theme, status),
                    }}
                  >
                    {c.label}
                  </Text>
                </Pressable>
              ) : (
                <Text
                  key={c.key}
                  style={{ fontSize: 13, color: storyPlanToneColor(c.tone, theme, status) }}
                >
                  {c.label}
                </Text>
              ),
            )}
          </View>
          <Switch
            checked={review.only}
            onCheckedChange={review.setOnly}
            label={STORY_PLAN_REVIEW_COPY.only}
          />
        </View>
      ) : null}
      {review.waiting && view && view.built.length > 0 ? (
        <View style={{ gap: 6 }}>
          {view.built.map((row, i) => (
            <View key={row.featureId ?? `story-${i}`} style={{ gap: 4 }}>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4 }}>
                <Text style={{ fontSize: 12.5, fontWeight: '600', color: theme.text.primary }}>
                  {row.about}
                </Text>
                <Text style={{ fontSize: 12.5, color: theme.text.secondary }}>
                  — {row.evidence}
                </Text>
              </View>
              <EvidenceChips evidence={row.chips} />
              {row.featureId ? (
                <SegmentedControl
                  size="sm"
                  ariaLabel={`${STORY_PLAN_GATE_COPY.dropOrKeep}: ${row.about}`}
                  value={row.drop ? 'drop' : 'keep'}
                  onChange={(v) => review.keepBuilt(row.featureId!, v === 'keep')}
                  options={[
                    { value: 'drop', label: STORY_PLAN_GATE_COPY.dropIt },
                    { value: 'keep', label: STORY_PLAN_GATE_COPY.keepIt },
                  ]}
                  style={{ alignSelf: 'flex-start' }}
                />
              ) : null}
            </View>
          ))}
          {view.builtChecked ? (
            <Text style={{ fontSize: 11.5, color: theme.text.muted }}>{view.builtChecked}</Text>
          ) : null}
        </View>
      ) : null}
      {review.error ? (
        <Text style={{ fontSize: 12, color: status.stuck.softFg }}>{review.error}</Text>
      ) : null}
    </View>
  )
}
