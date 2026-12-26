import type { ReactNode } from 'react'
import { Pressable, Text, View } from 'react-native'

import {
  PARK_ANSWERS_COPY,
  parkAnswersHeldReasons,
  parkAnswerSubs,
  useParkAnswers,
  type ParkAnswerKept,
  type ParkAnswerOffer,
  type ParkAnswerRow,
  type ParkAnswersView,
  type ParkAnswerView,
  type ProcessParkChoice,
} from '../../../headless'
import { useCanonicalizeReferences } from '../../../headless/contexts/ReferenceRenderingContext'
import { nativeRadii, nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { IconChevronRight } from '../../icons'
import { Button } from '../../primitives/Button'
import Spinner from '../../primitives/Spinner'
import { Textarea } from '../../primitives/Textarea'
import ReferenceTextarea from '../files/ReferenceTextarea'
import NoteLimit from './NoteLimit'
import { PickLine, PickTag, PickUpFrontHeading } from './PickUpFront'

export type ParkAnswersProps<O extends ParkAnswerOffer = ProcessParkChoice> = {
  view: ParkAnswersView<O>
  /** Send an answer, with its words as the person left them. */
  onSend: (answer: ParkAnswerView<O>, note: string | undefined) => void
  /** Ask for a note to go with an answer that would otherwise go at once — trying again. */
  onAddNote?: (answer: ParkAnswerView<O>) => void
  /** Answer in the person's own words — offered when the stop takes words. */
  onOwnAnswer?: () => void
  /** What an answer needs beside its button — how a retry starts. */
  extra?: (answer: ParkAnswerView<O>) => ReactNode
  /** A quiet line under the answers, above "Also:" — "Already merged this another way?". */
  beforeAlso?: ReactNode
  busy?: boolean
  /** The answer being carried out, by its key: its control shows it, as `parkPendingAnswerKey` finds it. */
  pendingKey?: string
  /** An answer sent on to its next question and come back from: open again with the words it had. */
  kept?: ParkAnswerKept
}

/** The tag an answer carries: the manager's pick, or Overseer's own suggestion. */
function AnswerTag({ answer }: { answer: Pick<ParkAnswerView, 'pick' | 'suggested'> }) {
  if (answer.pick) return <PickTag>{PARK_ANSWERS_COPY.pick}</PickTag>
  if (answer.suggested) return <PickTag suggested>{PARK_ANSWERS_COPY.suggested}</PickTag>
  return null
}

/** The words an opened answer goes with: shown as the manager wrote them, being edited, or being added. */
function AnswerWords<O extends ParkAnswerOffer>({
  row,
  busy,
}: {
  row: ParkAnswerRow<O>
  busy: boolean
}) {
  const { theme } = useNativeTheme()
  const { answer, opened } = row
  if (!opened) return null
  const caption = opened === 'add' ? answer.optionalNote : answer.noteLabel
  return (
    <View style={{ gap: 6 }}>
      <Text
        style={{
          fontSize: 10.5,
          fontWeight: '600',
          letterSpacing: 0.6,
          textTransform: 'uppercase',
          color: theme.text.muted,
        }}
      >
        {caption}
      </Text>
      {opened === 'words' ? (
        <View
          style={{
            borderLeftWidth: 3,
            borderLeftColor: theme.accent.softBorder,
            borderTopRightRadius: nativeRadii[2],
            borderBottomRightRadius: nativeRadii[2],
            backgroundColor: theme.surface.base,
            paddingHorizontal: 10,
            paddingVertical: nativeSpace[2],
          }}
        >
          <Text style={{ fontSize: 13, lineHeight: 19, color: theme.text.primary }}>
            {answer.note}
          </Text>
        </View>
      ) : opened === 'add' ? (
        <ReferenceTextarea
          rows={3}
          placeholder={PARK_ANSWERS_COPY.optional}
          value={row.draft}
          onChangeText={row.setDraft}
          textInputProps={{ accessibilityLabel: caption }}
        />
      ) : (
        <Textarea
          accessibilityLabel={caption}
          rows={4}
          value={row.draft}
          onChangeText={row.setDraft}
        />
      )}
      <NoteLimit limit={row.limit} />
      {opened === 'add' ? null : (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
          <Button size="sm" disabled={busy || row.limit.over} onPress={row.send}>
            {PARK_ANSWERS_COPY.send}
          </Button>
          <Button size="sm" variant="ghost" disabled={busy} onPress={row.toggleEdit}>
            {opened === 'edit' ? PARK_ANSWERS_COPY.cancel : PARK_ANSWERS_COPY.editFirst}
          </Button>
        </View>
      )}
    </View>
  )
}

/**
 * Native peer of
 * [web's `ParkAnswers`](../../../web/compound/process/ParkAnswers.tsx).
 * A stop's answers, each its own button that sends that answer on one press:
 * the manager's pick first with its tag ("Suggested" for Overseer's own top
 * answer; a pick in the manager's own words is one line above them), under
 * each what the stop calls it when the manager renamed it, what it does and
 * why. An answer that carries words has an arrow and opens them in place, sent as
 * they are or edited first; trying again has Add a note beside it. The endings are quiet
 * links under "Also:", and one that stops the run asks before it goes. A held
 * answer shows disabled with its reason and is never sent; the one on its way
 * shows it on its own button.
 */
export default function ParkAnswers<O extends ParkAnswerOffer = ProcessParkChoice>({
  view,
  onSend,
  onAddNote,
  onOwnAnswer,
  extra,
  beforeAlso,
  busy = false,
  pendingKey,
  kept,
}: ParkAnswersProps<O>) {
  const { theme, status } = useNativeTheme()
  const canonicalize = useCanonicalizeReferences()
  const { rows, confirming, cancelConfirm, confirm, pressMinor, minorDisabled } = useParkAnswers({
    view,
    onSend: (answer, note) =>
      onSend(answer, note && answer.optionalNote ? canonicalize(note) : note),
    busy,
    pendingKey,
    kept,
  })
  if (rows.length === 0 && view.minor.length === 0) return null
  return (
    <View style={{ gap: 10 }}>
      {view.managerPick ? (
        <PickLine label={PARK_ANSWERS_COPY.pickLine} text={view.managerPick} />
      ) : null}
      <PickUpFrontHeading>
        {view.fromManager ? PARK_ANSWERS_COPY.heading : PARK_ANSWERS_COPY.headingPlain}
      </PickUpFrontHeading>
      {rows.length > 0 ? (
        <View
          style={{
            borderRadius: nativeRadii[3],
            borderWidth: 1,
            borderColor: theme.border.subtle,
            backgroundColor: theme.surface.raised,
            overflow: 'hidden',
          }}
        >
          {rows.map((row, at) => {
            const { answer } = row
            const addsNote = answer.optionalNote
              ? row.toggleAdd
              : answer.addsNote && onAddNote
                ? () => onAddNote(answer)
                : undefined
            return (
              <View
                key={answer.key}
                testID={`park-answer-${answer.key}`}
                style={{
                  gap: 6,
                  paddingHorizontal: 14,
                  paddingVertical: nativeSpace[3],
                  borderTopWidth: at === 0 ? 0 : 1,
                  borderTopColor: theme.border.subtle,
                }}
              >
                <View style={{ gap: 4, alignItems: 'flex-start' }}>
                  <View
                    style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}
                  >
                    <Button
                      size="sm"
                      variant={answer.leads ? 'primary' : 'secondary'}
                      disabled={row.disabled}
                      accessibilityHint={answer.heldReason ?? answer.does}
                      accessibilityState={{
                        disabled: row.disabled,
                        busy: row.pending,
                        ...(answer.note ? { expanded: row.opened !== undefined } : {}),
                      }}
                      onPress={row.press}
                    >
                      {row.pending ? <Spinner size={14} /> : null}
                      {answer.label}
                      {answer.note ? (
                        <View
                          testID="opens-words"
                          style={{ transform: [{ rotate: row.opened ? '90deg' : '0deg' }] }}
                        >
                          <IconChevronRight
                            size={14}
                            color={answer.leads ? theme.text.onAccent : theme.text.muted}
                          />
                        </View>
                      ) : null}
                    </Button>
                    <AnswerTag answer={answer} />
                    {addsNote ? (
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={busy || answer.held === true}
                        onPress={addsNote}
                      >
                        {row.opened === 'add'
                          ? PARK_ANSWERS_COPY.cancel
                          : PARK_ANSWERS_COPY.addNote}
                      </Button>
                    ) : null}
                  </View>
                  {parkAnswerSubs(answer).map((sub) => (
                    <Text
                      key={sub}
                      style={{ fontSize: 12, lineHeight: 16, color: theme.text.muted }}
                    >
                      {sub}
                    </Text>
                  ))}
                </View>
                <Text style={{ fontSize: 12.5, lineHeight: 17, color: theme.text.secondary }}>
                  {row.does}
                </Text>
                {answer.why ? (
                  <Text style={{ fontSize: 12.5, lineHeight: 17, color: theme.text.muted }}>
                    {answer.why}
                  </Text>
                ) : null}
                {answer.heldReason ? (
                  <Text style={{ fontSize: 12, color: status.review.softFg }}>
                    {answer.heldReason}
                  </Text>
                ) : null}
                <AnswerWords row={row} busy={busy} />
                {extra?.(answer)}
              </View>
            )
          })}
        </View>
      ) : null}
      {parkAnswersHeldReasons(view).map((reason) => (
        <Text key={reason} style={{ fontSize: 12, color: status.review.softFg }}>
          {reason}
        </Text>
      ))}
      {beforeAlso}

      {confirming ? (
        <View
          accessibilityRole="alert"
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: nativeSpace[2],
            borderRadius: nativeRadii[3],
            borderWidth: 1,
            borderColor: status.stuck.softBorder,
            backgroundColor: status.stuck.softBg,
            paddingHorizontal: nativeSpace[3],
            paddingVertical: 10,
          }}
        >
          <Text style={{ flexBasis: '100%', fontSize: 13, color: status.stuck.softFg }}>
            {confirming.confirm?.text}
          </Text>
          <Button size="sm" variant="secondary" onPress={cancelConfirm}>
            {PARK_ANSWERS_COPY.cancel}
          </Button>
          <Button size="sm" variant="danger" disabled={busy} onPress={confirm}>
            {confirming.confirm?.label}
          </Button>
        </View>
      ) : view.minor.length > 0 || onOwnAnswer ? (
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            alignItems: 'center',
            columnGap: 10,
            rowGap: 4,
          }}
        >
          {view.minor.length > 0 ? (
            <Text style={{ fontSize: 12.5, color: theme.text.muted }}>
              {PARK_ANSWERS_COPY.also}
            </Text>
          ) : null}
          {view.minor.map((answer) => (
            <QuietLink
              key={answer.key}
              label={pendingKey === answer.key ? `${answer.label}…` : answer.label}
              hint={answer.heldReason ?? answer.does}
              color={answer.confirm ? status.stuck.softFg : theme.accent.primary}
              disabled={minorDisabled(answer)}
              onPress={() => pressMinor(answer)}
            />
          ))}
          {view.minor.length > 0 && onOwnAnswer ? (
            <Text accessibilityElementsHidden style={{ fontSize: 12.5, color: theme.text.muted }}>
              ·
            </Text>
          ) : null}
          {onOwnAnswer ? (
            <QuietLink
              label={PARK_ANSWERS_COPY.ownAnswer}
              color={theme.accent.primary}
              disabled={busy}
              onPress={onOwnAnswer}
            />
          ) : null}
        </View>
      ) : null}
    </View>
  )
}

/** An answer offered as a link rather than a button. */
function QuietLink({
  label,
  hint,
  color,
  disabled,
  onPress,
}: {
  label: string
  hint?: string
  color: string
  disabled: boolean
  onPress: () => void
}) {
  return (
    <Pressable
      accessibilityRole="button"
      {...(hint ? { accessibilityHint: hint } : {})}
      disabled={disabled}
      onPress={onPress}
      hitSlop={6}
    >
      {({ pressed }) => (
        <Text
          style={{
            fontSize: 12.5,
            fontWeight: '500',
            color,
            opacity: disabled ? 0.5 : 1,
            textDecorationLine: pressed ? 'underline' : 'none',
          }}
        >
          {label}
        </Text>
      )}
    </Pressable>
  )
}
