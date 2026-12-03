import { useState } from 'react'
import {
  TICKET_FEEDBACK_COPY,
  useTicketFeedback,
  type ProcessDeliveryLink,
  type TicketFeedbackAskOptions,
  type TicketFeedbackCardView,
  type TicketFeedbackItemView,
  type TicketFeedbackLeg,
} from '../../../headless'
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

function OutLink({ link }: { link: ProcessDeliveryLink }) {
  return (
    <a
      href={link.url}
      target="_blank"
      rel="noreferrer noopener"
      className="shrink-0 text-[12px] font-medium text-(--accent-primary) hover:underline"
    >
      {link.label}
    </a>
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
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            {confirm.cancel}
          </Button>
          <Button
            variant="primary"
            disabled={pick.needed && !legId}
            onClick={() => onSend({ ...(legId ? { legId } : {}), ...(note ? { note } : {}) })}
          >
            {confirm.confirm}
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-3">
        <p className="m-0 text-sm text-(--text-secondary)">{confirm.body}</p>
        {pick.needed ? (
          <div className="flex flex-col gap-1">
            <span className="text-sm font-medium">{confirm.pickLabel}</span>
            <SegmentedControl
              size="sm"
              ariaLabel={confirm.pickLabel}
              value={legId ?? ''}
              onChange={setLegId}
              options={pick.options}
              className="w-fit max-w-full"
            />
          </div>
        ) : null}
        <Field label={confirm.noteLabel}>
          <Textarea
            rows={3}
            value={note}
            placeholder={confirm.notePlaceholder}
            onChange={(event) => setNote(event.target.value)}
          />
        </Field>
      </div>
    </Modal>
  )
}

function FeedbackItem({ item, onAsk }: { item: TicketFeedbackItemView; onAsk: () => void }) {
  const [expanded, setExpanded] = useState(false)
  const sent = item.ask.phase === 'sent'
  return (
    <li className="flex min-w-0 flex-col gap-1.5 py-2.5 first:pt-0 last:pb-0">
      <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
        <span className="min-w-0 truncate text-[12.5px] font-semibold text-(--text-primary)">
          {item.author}
        </span>
        <ToneBadge tone={item.source.tone}>{item.source.label}</ToneBadge>
        <time dateTime={item.at} title={item.at} className="text-[12px] text-(--text-muted)">
          {item.time}
        </time>
        <span className="flex-1" />
        {item.link ? <OutLink link={item.link} /> : null}
      </div>
      <p
        className={`m-0 whitespace-pre-wrap wrap-break-word text-[12.5px] text-(--text-primary) ${
          item.clamped && !expanded ? 'line-clamp-4' : ''
        }`}
      >
        {item.text}
      </p>
      {item.clamped ? (
        <button
          type="button"
          onClick={() => setExpanded((was) => !was)}
          className="w-fit cursor-pointer border-0 bg-transparent p-0 text-[12px] font-medium text-(--accent-primary) hover:underline"
        >
          {expanded ? TICKET_FEEDBACK_COPY.showLess : TICKET_FEEDBACK_COPY.showMore}
        </button>
      ) : null}
      <div>
        {sent ? (
          <ToneBadge tone="done">{item.ask.sentLabel}</ToneBadge>
        ) : (
          <Button size="sm" variant="secondary" onClick={onAsk}>
            {item.ask.button}
          </Button>
        )}
      </div>
      {item.ask.error ? <Alert variant="error">{item.ask.error}</Alert> : null}
    </li>
  )
}

/**
 * "Feedback" under a posted ticket update: each Slack reply and pull request
 * comment, and "Ask for changes" sending one repo back with it. Native peer:
 * `native/compound/process/TicketFeedbackCard`.
 */
export default function TicketFeedbackCard({
  view,
  onAskForChanges,
  initialAsking,
}: TicketFeedbackCardProps) {
  const [asking, setAsking] = useState(initialAsking)
  const askingItem = view.items.find((item) => item.id === asking && item.ask.phase === 'ready')
  return (
    <section
      aria-label={view.title}
      className="flex min-w-0 flex-col gap-2 rounded-lg border border-(--border-subtle) bg-(--surface-base) p-3"
    >
      <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
        <span className="text-[13px] font-semibold text-(--text-primary)">{view.title}</span>
        <span className="flex-1" />
        {view.postedLink ? <OutLink link={view.postedLink} /> : null}
      </div>
      {view.empty ? (
        <span className="text-[12.5px] text-(--text-muted)">{view.empty}</span>
      ) : (
        <ul className="m-0 flex list-none flex-col divide-y divide-(--border-subtle) p-0">
          {view.items.map((item) => (
            <FeedbackItem key={item.id} item={item} onAsk={() => setAsking(item.id)} />
          ))}
        </ul>
      )}
      {view.problems.map((problem) => (
        <span key={problem} className="text-[12px] text-(--text-muted)">
          {problem}
        </span>
      ))}
      {view.readError ? (
        <span className="text-[12px] text-(--text-muted)">{view.readError}</span>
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
    </section>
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
