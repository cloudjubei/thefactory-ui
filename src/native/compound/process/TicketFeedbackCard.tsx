import { useState } from 'react'
import { Linking, Pressable, Text, View } from 'react-native'
import {
  TICKET_FEEDBACK_COPY,
  useTicketFeedback,
  type ProcessDeliveryLink,
  type TicketFeedbackAskOptions,
  type TicketFeedbackCardView,
  type TicketFeedbackItemView,
  type TicketFeedbackLeg,
} from '../../../headless'
import { nativeRadii, nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import Alert from '../../primitives/Alert'
import { Button } from '../../primitives/Button'
import Field from '../../primitives/Field'
import { Modal } from '../../primitives/Modal'
import SegmentedControl from '../../primitives/SegmentedControl'
import { Textarea } from '../../primitives/Textarea'
import ToneBadge from '../chips/ToneBadge'

export type TicketFeedbackCardProps = {
  view: TicketFeedbackCardView
  /** Send one repo back with an item, once confirmed. */
  onAskForChanges: (itemId: string, options: TicketFeedbackAskOptions) => unknown
  /** Start on this item's confirm — for a fixed showcase state. */
  initialAsking?: string
}

const CLAMP_LINES = 4

function OutLink({ link }: { link: ProcessDeliveryLink }) {
  const { theme } = useNativeTheme()
  return (
    <Pressable
      accessibilityRole="link"
      hitSlop={8}
      onPress={() => void Linking.openURL(link.url).catch(() => undefined)}
    >
      <Text
        style={{
          fontSize: 12,
          fontWeight: '500',
          color: theme.accent.primary,
          textDecorationLine: 'underline',
        }}
      >
        {`${link.label} ↗`}
      </Text>
    </Pressable>
  )
}

function AskDialog({
  item,
  onClose,
  onSend,
}: {
  item: TicketFeedbackItemView
  onClose: () => void
  onSend: (options: TicketFeedbackAskOptions) => void
}) {
  const { theme } = useNativeTheme()
  const { pick, confirm } = item.ask
  const [legId, setLegId] = useState(pick.legId)
  const [note, setNote] = useState('')
  return (
    <Modal
      isOpen
      onClose={onClose}
      title={confirm.title}
      size="sm"
      footer={
        <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: nativeSpace[4] }}>
          <Button variant="secondary" onPress={onClose}>
            {confirm.cancel}
          </Button>
          <Button
            variant="primary"
            disabled={pick.needed && !legId}
            onPress={() => onSend({ ...(legId ? { legId } : {}), ...(note ? { note } : {}) })}
          >
            {confirm.confirm}
          </Button>
        </View>
      }
    >
      <View style={{ gap: nativeSpace[4] }}>
        <Text style={{ fontSize: 14, color: theme.text.secondary }}>{confirm.body}</Text>
        {pick.needed ? (
          <Field label={confirm.pickLabel}>
            <SegmentedControl
              size="sm"
              ariaLabel={confirm.pickLabel}
              value={legId ?? ''}
              onChange={setLegId}
              options={pick.options}
            />
          </Field>
        ) : null}
        <Field label={confirm.noteLabel}>
          <Textarea
            rows={3}
            value={note}
            placeholder={confirm.notePlaceholder}
            accessibilityLabel={confirm.noteLabel}
            onChangeText={setNote}
          />
        </Field>
      </View>
    </Modal>
  )
}

function FeedbackItem({
  item,
  first,
  onAsk,
}: {
  item: TicketFeedbackItemView
  first: boolean
  onAsk: () => void
}) {
  const { theme } = useNativeTheme()
  const [expanded, setExpanded] = useState(false)
  const sent = item.ask.phase === 'sent'
  return (
    <View
      style={{
        gap: 6,
        paddingTop: first ? 0 : nativeSpace[3],
        borderTopWidth: first ? 0 : 1,
        borderTopColor: theme.border.subtle,
      }}
    >
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
        <Text
          numberOfLines={1}
          style={{ flexShrink: 1, fontSize: 13, fontWeight: '600', color: theme.text.primary }}
        >
          {item.author}
        </Text>
        <ToneBadge tone={item.source.tone} label={item.source.label} />
        <Text style={{ fontSize: 12, color: theme.text.muted }}>{item.time}</Text>
        <View style={{ flex: 1 }} />
        {item.link ? <OutLink link={item.link} /> : null}
      </View>
      <Text
        {...(item.clamped && !expanded ? { numberOfLines: CLAMP_LINES } : {})}
        style={{ fontSize: 13, lineHeight: 18, color: theme.text.primary }}
      >
        {item.text}
      </Text>
      {item.clamped ? (
        <Pressable
          accessibilityRole="button"
          hitSlop={8}
          onPress={() => setExpanded((was) => !was)}
        >
          <Text style={{ fontSize: 12, fontWeight: '500', color: theme.accent.primary }}>
            {expanded ? TICKET_FEEDBACK_COPY.showLess : TICKET_FEEDBACK_COPY.showMore}
          </Text>
        </Pressable>
      ) : null}
      <View style={{ flexDirection: 'row' }}>
        {sent ? (
          <ToneBadge tone="done" label={item.ask.sentLabel} />
        ) : (
          <Button size="sm" variant="secondary" onPress={onAsk}>
            {item.ask.button}
          </Button>
        )}
      </View>
      {item.ask.error ? <Alert>{item.ask.error}</Alert> : null}
    </View>
  )
}

/**
 * Native peer of web's `TicketFeedbackCard`: "Feedback" under a posted ticket
 * update — each Slack reply and pull request comment, and "Ask for changes"
 * sending one repo back with it.
 */
export default function TicketFeedbackCard({
  view,
  onAskForChanges,
  initialAsking,
}: TicketFeedbackCardProps) {
  const { theme } = useNativeTheme()
  const [asking, setAsking] = useState(initialAsking)
  const askingItem = view.items.find((item) => item.id === asking && item.ask.phase === 'ready')
  return (
    <View
      accessibilityLabel={view.title}
      style={{
        gap: nativeSpace[2],
        padding: nativeSpace[3],
        borderRadius: nativeRadii[3],
        borderWidth: 1,
        borderColor: theme.border.subtle,
        backgroundColor: theme.surface.base,
      }}
    >
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
        <Text style={{ fontSize: 14, fontWeight: '600', color: theme.text.primary }}>
          {view.title}
        </Text>
        <View style={{ flex: 1 }} />
        {view.postedLink ? <OutLink link={view.postedLink} /> : null}
      </View>
      {view.empty ? (
        <Text style={{ fontSize: 13, color: theme.text.muted }}>{view.empty}</Text>
      ) : (
        <View style={{ gap: nativeSpace[3] }}>
          {view.items.map((item, index) => (
            <FeedbackItem
              key={item.id}
              item={item}
              first={index === 0}
              onAsk={() => setAsking(item.id)}
            />
          ))}
        </View>
      )}
      {view.problems.map((problem) => (
        <Text key={problem} style={{ fontSize: 12, color: theme.text.muted }}>
          {problem}
        </Text>
      ))}
      {view.readError ? (
        <Text style={{ fontSize: 12, color: theme.text.muted }}>{view.readError}</Text>
      ) : null}
      {askingItem ? (
        <AskDialog
          item={askingItem}
          onClose={() => setAsking(undefined)}
          onSend={(options) => {
            setAsking(undefined)
            void onAskForChanges(askingItem.id, options)
          }}
        />
      ) : null}
    </View>
  )
}

/** A group run's feedback on its posted ticket update; nothing while nothing was posted. */
export function GroupTicketFeedbackPanel({
  groupRunId,
  legs,
  revision,
}: {
  groupRunId: string
  /** The repos that can be sent back. */
  legs: readonly TicketFeedbackLeg[]
  revision?: string | number
}) {
  const { card, askForChanges } = useTicketFeedback(groupRunId, legs, revision)
  return card ? <TicketFeedbackCard view={card} onAskForChanges={askForChanges} /> : null
}
