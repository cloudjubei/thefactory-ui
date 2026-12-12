import { useMemo, useState, type ReactNode } from 'react'
import { Linking, Pressable, Text, View } from 'react-native'
import {
  TICKET_UPDATE_COPY,
  useTicketUpdate,
  type ProcessDeliveryLink,
  type TicketUpdateCardView,
  type TicketUpdateDraftView,
  SIGN_OFF_ATTACHMENTS_TEXT,
  handoffOutputSection,
  uncitedAttachments,
  useSignOffAttachmentEdit,
  type SignOffAttachmentEditTarget,
  type SignOffOutputActions,
  type SignOffOutputChipView,
} from '../../../headless'
import { nativeRadii, nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import Alert from '../../primitives/Alert'
import { Button } from '../../primitives/Button'
import { ConfirmDialog } from '../../primitives/Modal'
import { Textarea } from '../../primitives/Textarea'
import ToneBadge from '../chips/ToneBadge'
import { SignOffOutputText } from './signoff/SignOffOutputPanel'
import SignOffAttachedFiles from './SignOffAttachedFiles'
import SignOffAttachmentFlags from './SignOffAttachmentFlags'
import SignOffMessageEditor from './SignOffMessageEditor'
import TicketInReviewLine from './TicketInReviewLine'

export type TicketUpdateCardProps = {
  view: TicketUpdateCardView
  /** Post it, once confirmed. */
  onPost: () => unknown
  /** Try again the ticket's refused move to in review. */
  onRetryMove?: () => unknown
  /** Start on the confirm — for a fixed showcase state. */
  initialConfirming?: boolean
  /** The shared output's document and its edit: with it, the post can be edited. */
  edit?: SignOffAttachmentEditTarget
  /** The files being left out of the sign-off: gone from the post's files at once. */
  removing?: ReadonlySet<string>
}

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

/**
 * Native peer of web's `TicketUpdateCard`: "Post the ticket update" on a
 * sign-off — the post word for word, its channel, what holds it back, a
 * confirm, and once posted where it went.
 */
export default function TicketUpdateCard({
  view,
  onPost,
  onRetryMove,
  initialConfirming = false,
  edit,
  removing,
}: TicketUpdateCardProps) {
  const { theme, status } = useNativeTheme()
  const [confirming, setConfirming] = useState(initialConfirming)
  const posted = view.phase === 'posted'
  const message = useSignOffAttachmentEdit(edit)
  const changeable = message.canEdit && !posted && view.phase !== 'posting'
  const draft = message.editing ? message.draft : undefined
  const uncited = useMemo(
    () =>
      message.text !== undefined && view.attachments
        ? uncitedAttachments(message.text, view.attachments.files)
        : undefined,
    [message.text, view.attachments],
  )
  const files = {
    ...(removing ? { removing } : {}),
    ...(uncited ? { uncited } : {}),
  }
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
        <Text style={{ fontSize: 12, color: theme.text.muted }}>{view.label}</Text>
        {posted ? <ToneBadge tone="done" label={TICKET_UPDATE_COPY.postedBadge} /> : null}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
        <Text style={{ flexShrink: 1, fontSize: 12, color: theme.text.secondary }}>
          {view.where}
        </Text>
        {view.channelLink ? <OutLink link={view.channelLink} /> : null}
      </View>
      {draft && changeable ? (
        <SignOffMessageEditor label={view.label} draft={draft} message={message} />
      ) : view.text !== undefined ? (
        <SignOffOutputText segments={view.segments} />
      ) : null}
      {!draft && changeable ? (
        <View style={{ alignSelf: 'flex-start' }}>
          <Button size="sm" variant="secondary" onPress={message.startEdit}>
            {SIGN_OFF_ATTACHMENTS_TEXT.edit}
          </Button>
        </View>
      ) : null}
      {view.attachments ? <SignOffAttachedFiles attachments={view.attachments} {...files} /> : null}
      {!draft ? (
        <SignOffAttachmentFlags
          flags={message.flags}
          {...(changeable ? { onEdit: message.startEdit } : {})}
        />
      ) : null}
      {view.attachHint ? (
        <Text style={{ fontSize: 12, lineHeight: 17, color: theme.text.muted }}>
          {view.attachHint}
        </Text>
      ) : null}
      {view.phase === 'blocked' ? (
        <View style={{ gap: 2 }}>
          <Text style={{ fontSize: 12, fontWeight: '600', color: status.on_hold.softFg }}>
            {TICKET_UPDATE_COPY.blocked}
          </Text>
          {view.problems.map((problem) => (
            <Text
              key={problem}
              style={{ fontSize: 12, lineHeight: 17, color: status.on_hold.softFg }}
            >
              {`• ${problem}`}
            </Text>
          ))}
        </View>
      ) : null}
      {posted ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
          <Text style={{ fontSize: 13, color: theme.text.primary }}>{view.postedLine}</Text>
          {view.postedLink ? <OutLink link={view.postedLink} /> : null}
        </View>
      ) : (
        <View style={{ flexDirection: 'row' }}>
          <Button
            size="sm"
            disabled={!view.canPost}
            loading={view.phase === 'posting'}
            onPress={() => setConfirming(true)}
          >
            {view.button}
          </Button>
        </View>
      )}
      {view.inReviewPlan ? <TicketInReviewLine view={view.inReviewPlan} /> : null}
      {view.inReviewMoves?.map((move, i) => (
        <TicketInReviewLine key={i} view={move} onRetry={onRetryMove} />
      ))}
      {view.error ? <Alert>{view.error}</Alert> : null}
      <ConfirmDialog
        isOpen={confirming && view.canPost}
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
    </View>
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
  outputs,
  outputActions,
  removing,
}: {
  groupRunId: string
  revision?: string | number
  posted?: ReactNode
  /** The sign-off's outputs and their edit: the shared one is what the post's edit changes. */
  outputs?: readonly SignOffOutputChipView[]
  outputActions?: SignOffOutputActions
  /** The files being left out of the sign-off: gone from the post's files at once. */
  removing?: ReadonlySet<string>
}) {
  const { card, post, retryMove } = useTicketUpdate({ kind: 'group', groupRunId }, revision)
  if (!card) return null
  const section = outputs && outputActions ? handoffOutputSection(outputs, card.label) : undefined
  const update = (
    <TicketUpdateCard
      view={card}
      onPost={post}
      onRetryMove={retryMove}
      {...(section && outputActions ? { edit: { section, actions: outputActions } } : {})}
      {...(removing ? { removing } : {})}
    />
  )
  return card.phase === 'posted' && posted ? (
    <View style={{ gap: nativeSpace[2] }}>
      {update}
      {posted}
    </View>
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
  /** Open the template note, by its in-app path; its name alone without it. */
  onOpenTemplate?: (path: string) => void
  /** Start on the confirm — for a fixed showcase state. */
  initialConfirming?: boolean
}

/**
 * Native peer of web's `TicketUpdateDraftCard`: the ticket update a person
 * writes and posts before the sign-off — the words, editable, where they start
 * from, the channel, a confirm, and once posted where it went.
 */
export function TicketUpdateDraftCard({
  view,
  onChange,
  onPost,
  onRetryMove,
  onOpenTemplate,
  initialConfirming = false,
}: TicketUpdateDraftCardProps) {
  const { theme } = useNativeTheme()
  const [confirming, setConfirming] = useState(initialConfirming)
  const posted = view.postedLine !== undefined
  const template = view.templateLink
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
        <Text style={{ fontSize: 12, color: theme.text.muted }}>{view.label}</Text>
        {posted ? <ToneBadge tone="done" label={TICKET_UPDATE_COPY.postedBadge} /> : null}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
        <Text style={{ flexShrink: 1, fontSize: 12, color: theme.text.secondary }}>
          {view.where}
        </Text>
        {view.channelLink ? <OutLink link={view.channelLink} /> : null}
      </View>
      {posted ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
          <Text style={{ fontSize: 13, color: theme.text.primary }}>{view.postedLine}</Text>
          {view.postedLink ? <OutLink link={view.postedLink} /> : null}
        </View>
      ) : (
        <>
          {view.from ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 4 }}>
              <Text style={{ fontSize: 12, color: theme.text.muted }}>{view.from}</Text>
              {template ? (
                onOpenTemplate ? (
                  <Pressable accessibilityRole="link" onPress={() => onOpenTemplate(template.path)}>
                    <Text style={{ fontSize: 12, fontWeight: '500', color: theme.accent.primary }}>
                      {template.label}
                    </Text>
                  </Pressable>
                ) : (
                  <Text style={{ fontSize: 12, fontWeight: '500', color: theme.text.primary }}>
                    {template.label}
                  </Text>
                )
              ) : null}
            </View>
          ) : null}
          <Textarea
            accessibilityLabel={TICKET_UPDATE_COPY.editLabel}
            value={view.text}
            rows={8}
            disabled={view.posting}
            onChangeText={onChange}
          />
          <View style={{ flexDirection: 'row' }}>
            <Button
              size="sm"
              variant="primary"
              disabled={!view.canPost}
              loading={view.posting}
              onPress={() => setConfirming(true)}
            >
              {view.button}
            </Button>
          </View>
        </>
      )}
      {view.inReviewPlan ? <TicketInReviewLine view={view.inReviewPlan} /> : null}
      {view.inReviewMoves?.map((move, i) => (
        <TicketInReviewLine key={i} view={move} onRetry={onRetryMove} />
      ))}
      {view.error ? <Alert>{view.error}</Alert> : null}
      <ConfirmDialog
        isOpen={confirming && view.canPost}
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
    </View>
  )
}

/** Native peer of web's `GroupTicketUpdateDraftPanel`. */
export function GroupTicketUpdateDraftPanel({
  groupRunId,
  revision,
  onOpenTemplate,
}: {
  groupRunId: string
  revision?: string | number
  onOpenTemplate?: (path: string) => void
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
      {...(onOpenTemplate ? { onOpenTemplate } : {})}
    />
  ) : null
}
