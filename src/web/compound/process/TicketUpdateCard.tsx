import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import {
  TICKET_UPDATE_COPY,
  useReviewEvidenceImage,
  useTicketUpdate,
  type ProcessDeliveryLink,
  type TicketUpdateCardFile,
  type TicketUpdateCardView,
  type TicketUpdateDraftView,
} from '../../../headless'
import { IconAttach } from '../../icons'
import Alert from '../../primitives/Alert'
import { Button } from '../../primitives/Button'
import { ConfirmDialog } from '../../primitives/Modal'
import { Textarea } from '../../primitives/Textarea'
import ToneBadge from '../chips/ToneBadge'
import { SignOffOutputText } from './signoff/SignOffOutputPanel'
import TicketInReviewLine from './TicketInReviewLine'

export type TicketUpdateCardProps = {
  view: TicketUpdateCardView
  /** Post it, once confirmed. */
  onPost: () => unknown
  /** Try again the ticket's refused move to in review. */
  onRetryMove?: () => unknown
  /** Start on the confirm — for a fixed showcase state. */
  initialConfirming?: boolean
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

/** One file the post attaches: a picture drawn small once its bytes are read, else a clip. */
function AttachedFile({ file }: { file: TicketUpdateCardFile }) {
  const { dataUri } = useReviewEvidenceImage(
    file.thumbnail ? file.projectId : undefined,
    file.evidenceId,
    file.thumbnail?.mediaType,
  )
  return (
    <span className="inline-flex min-w-0 items-center gap-1 rounded-md border border-(--border-subtle) bg-(--surface-raised) px-1.5 py-0.5 font-medium text-(--text-primary)">
      {dataUri ? (
        <img src={dataUri} alt="" className="size-8 shrink-0 rounded object-cover" />
      ) : (
        <IconAttach className="size-3.5 shrink-0 text-(--text-muted)" />
      )}
      <span className="min-w-0 break-all">{file.name}</span>
    </span>
  )
}

/**
 * "Post the ticket update" on a sign-off: the shared post word for word, the
 * channel it goes to, what holds it back, a confirm, and once posted where it
 * went. Native peer: `native/compound/process/TicketUpdateCard`.
 */
export default function TicketUpdateCard({
  view,
  onPost,
  onRetryMove,
  initialConfirming = false,
}: TicketUpdateCardProps) {
  const [confirming, setConfirming] = useState(initialConfirming)
  const posted = view.phase === 'posted'
  return (
    <section
      aria-label={view.title}
      className="flex min-w-0 flex-col gap-2 rounded-lg border border-(--border-subtle) bg-(--surface-base) p-3"
    >
      <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
        <span className="text-[13px] font-semibold text-(--text-primary)">{view.title}</span>
        <span className="text-[12px] text-(--text-muted)">{view.label}</span>
        {posted ? <ToneBadge tone="done">{TICKET_UPDATE_COPY.postedBadge}</ToneBadge> : null}
      </div>
      <div className="flex min-w-0 flex-wrap items-center gap-2 text-[12px] text-(--text-secondary)">
        <span className="min-w-0 wrap-break-word">{view.where}</span>
        {view.channelLink ? <OutLink link={view.channelLink} /> : null}
      </div>
      {view.text !== undefined ? <SignOffOutputText segments={view.segments} /> : null}
      {view.attachments ? (
        <div className="flex min-w-0 flex-wrap items-center gap-1.5 text-[12px]">
          <span className="text-(--text-muted)">{view.attachments.label}</span>
          {view.attachments.files.map((file) => (
            <AttachedFile key={file.key} file={file} />
          ))}
        </div>
      ) : null}
      {view.attachHint ? (
        <span className="text-[12px] text-(--text-muted) wrap-break-word">{view.attachHint}</span>
      ) : null}
      {view.phase === 'blocked' ? (
        <div className="flex flex-col gap-1 text-[12px] text-(--status-on_hold-soft-fg)">
          <span className="font-medium">{TICKET_UPDATE_COPY.blocked}</span>
          <ul className="m-0 flex list-disc flex-col gap-0.5 pl-4">
            {view.problems.map((problem) => (
              <li key={problem} className="wrap-break-word">
                {problem}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {posted ? (
        <div className="flex min-w-0 flex-wrap items-center gap-2 text-[12.5px] text-(--text-primary)">
          <span>{view.postedLine}</span>
          {view.postedLink ? <OutLink link={view.postedLink} /> : null}
        </div>
      ) : (
        <div>
          <Button
            size="sm"
            variant="primary"
            disabled={!view.canPost}
            loading={view.phase === 'posting'}
            onClick={() => setConfirming(true)}
          >
            {view.button}
          </Button>
        </div>
      )}
      {view.inReview ? <TicketInReviewLine view={view.inReview} onRetry={onRetryMove} /> : null}
      {view.error ? <Alert variant="error">{view.error}</Alert> : null}
      {confirming && view.canPost ? (
        <ConfirmDialog
          isOpen
          onClose={() => setConfirming(false)}
          title={view.confirm.title}
          description={view.confirm.body}
          confirmLabel={view.confirm.confirm}
          cancelLabel={view.confirm.cancel}
          onConfirm={() => {
            setConfirming(false)
            void onPost()
          }}
        />
      ) : null}
    </section>
  )
}

/** A run's own ticket update on its sign-off; nothing while it is not offered. */
export function RunTicketUpdatePanel({
  runId,
  revision,
}: {
  runId: string
  revision?: string | number
}) {
  const { card, post, retryMove } = useTicketUpdate({ kind: 'run', runId }, revision)
  return card ? <TicketUpdateCard view={card} onPost={post} onRetryMove={retryMove} /> : null
}

/**
 * A group run's ticket update on its one sign-off; nothing while it is not
 * offered. `posted` shows under the card once the update was posted.
 */
export function GroupTicketUpdatePanel({
  groupRunId,
  revision,
  posted,
}: {
  groupRunId: string
  revision?: string | number
  posted?: ReactNode
}) {
  const { card, post, retryMove } = useTicketUpdate({ kind: 'group', groupRunId }, revision)
  if (!card) return null
  const update = <TicketUpdateCard view={card} onPost={post} onRetryMove={retryMove} />
  return card.phase === 'posted' && posted ? (
    <div className="flex min-w-0 flex-col gap-2">
      {update}
      {posted}
    </div>
  ) : (
    update
  )
}

export type TicketUpdateDraftCardProps = {
  view: TicketUpdateDraftView
  onChange: (text: string) => void
  /** Post the words, once confirmed. */
  onPost: () => unknown
  /** Try again the ticket's refused move to in review. */
  onRetryMove?: () => unknown
  /** Start on the confirm — for a fixed showcase state. */
  initialConfirming?: boolean
}

/**
 * The ticket update a person writes and posts before the sign-off: the words,
 * editable, started from the written output or its template filled in so far,
 * the template to open, the channel it goes to, a confirm, and once posted
 * where it went. Native peer: `native/compound/process/TicketUpdateCard`.
 */
export function TicketUpdateDraftCard({
  view,
  onChange,
  onPost,
  onRetryMove,
  initialConfirming = false,
}: TicketUpdateDraftCardProps) {
  const [confirming, setConfirming] = useState(initialConfirming)
  const posted = view.postedLine !== undefined
  return (
    <section
      aria-label={view.title}
      className="flex min-w-0 flex-col gap-2 rounded-lg border border-(--border-subtle) bg-(--surface-base) p-3"
    >
      <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
        <span className="text-[13px] font-semibold text-(--text-primary)">{view.title}</span>
        <span className="text-[12px] text-(--text-muted)">{view.label}</span>
        {posted ? <ToneBadge tone="done">{TICKET_UPDATE_COPY.postedBadge}</ToneBadge> : null}
      </div>
      <div className="flex min-w-0 flex-wrap items-center gap-2 text-[12px] text-(--text-secondary)">
        <span className="min-w-0 wrap-break-word">{view.where}</span>
        {view.channelLink ? <OutLink link={view.channelLink} /> : null}
      </div>
      {posted ? (
        <div className="flex min-w-0 flex-wrap items-center gap-2 text-[12.5px] text-(--text-primary)">
          <span>{view.postedLine}</span>
          {view.postedLink ? <OutLink link={view.postedLink} /> : null}
        </div>
      ) : (
        <>
          {view.from ? (
            <div className="flex min-w-0 flex-wrap items-center gap-1 text-[12px] text-(--text-muted)">
              <span>{view.from}</span>
              {view.templateLink ? (
                <Link
                  to={view.templateLink.path}
                  className="font-medium text-(--accent-primary) hover:underline"
                >
                  {view.templateLink.label}
                </Link>
              ) : null}
            </div>
          ) : null}
          <Textarea
            aria-label={TICKET_UPDATE_COPY.editLabel}
            value={view.text}
            rows={8}
            disabled={view.posting}
            onChange={(e) => onChange(e.target.value)}
          />
          <div>
            <Button
              size="sm"
              variant="primary"
              disabled={!view.canPost}
              loading={view.posting}
              onClick={() => setConfirming(true)}
            >
              {view.button}
            </Button>
          </div>
        </>
      )}
      {view.inReview ? <TicketInReviewLine view={view.inReview} onRetry={onRetryMove} /> : null}
      {view.error ? <Alert variant="error">{view.error}</Alert> : null}
      {confirming && view.canPost ? (
        <ConfirmDialog
          isOpen
          onClose={() => setConfirming(false)}
          title={view.confirm.title}
          description={view.confirm.body}
          confirmLabel={view.confirm.confirm}
          cancelLabel={view.confirm.cancel}
          onConfirm={() => {
            setConfirming(false)
            void onPost()
          }}
        />
      ) : null}
    </section>
  )
}

/** A group run's ticket update before its sign-off: written and posted by the person; nothing while none can be. */
export function GroupTicketUpdateDraftPanel({
  groupRunId,
  revision,
}: {
  groupRunId: string
  revision?: string | number
}) {
  const { draft, setDraft, postOwn, retryMove } = useTicketUpdate(
    { kind: 'group', groupRunId },
    revision,
  )
  return draft ? (
    <TicketUpdateDraftCard
      view={draft}
      onChange={setDraft}
      onPost={postOwn}
      onRetryMove={retryMove}
    />
  ) : null
}
