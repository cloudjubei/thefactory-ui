import type { ProcessHandFinishTarget } from 'thefactory-tools/types'
import { useState } from 'react'
import { Text, View } from 'react-native'

import {
  PROCESS_HAND_FINISH_COPY,
  processHandFinishConfirm,
  processHandFinishFollowTip,
  processHandFinishPick,
  processHandFinishPickValue,
  processHandFinishProblem,
  processHandFinishStart,
  parkNoteLimit,
  type ProcessHandFinishDraft,
  type ProcessHandFinishView,
  useStopDraft,
  useStopDraftSent,
} from '../../../headless'
import { nativeFontFamilies, nativeRadii, nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { Button } from '../../primitives/Button'
import Field from '../../primitives/Field'
import { Input } from '../../primitives/Input'
import { Modal } from '../../primitives/Modal'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../primitives/Select'
import { Textarea } from '../../primitives/Textarea'
import NoteLimit from './NoteLimit'

export type HandFinishOfferProps = {
  view: ProcessHandFinishView
  /** Another answer to the stop is on its way: nothing more can be sent. */
  busy?: boolean
  /**
   * Send it: resolves `false` when refused, and the form opens again as it was.
   * A whole-run step (`draft.whole`) goes with the whole run's stop.
   */
  onSend: (draft: ProcessHandFinishDraft, parkedAt?: number) => Promise<boolean>
  /** The stop it is offered at: sent as it was when the form came up. */
  parkedAt?: number
  /** Where it opens — the showcase shows the form and its confirm. */
  start?: 'form' | 'confirm'
}

/**
 * "Finished it myself" at a stop: the person did the step themselves, so the
 * run moves on from a later step at the commit they give. Asked first, since
 * it skips steps; shown done at once, and opened again when refused.
 */
export function HandFinishOffer({
  view,
  busy = false,
  onSend,
  parkedAt,
  start,
}: HandFinishOfferProps) {
  const { theme } = useNativeTheme()
  const [open, setOpen] = useState(start !== undefined)
  const [confirming, setConfirming] = useState(start === 'confirm')
  const [draft, setDraft] = useState<ProcessHandFinishDraft>(() => processHandFinishStart(view))
  const [offered, setOffered] = useState(view.commit)
  if (offered !== view.commit) {
    setOffered(view.commit)
    setDraft(processHandFinishFollowTip(draft, offered, view.commit))
  }
  const [tried, setTried] = useState(false)
  const [openedAt] = useState(parkedAt)
  const [wholeOpenedAt] = useState(view.whole?.parkedAt)
  const markSent = useStopDraftSent()
  useStopDraft({ open: open || confirming, words: draft.note ?? '' })
  const problem = processHandFinishProblem(draft)
  const noteLimit = parkNoteLimit(draft.note ?? '')

  if (!open) {
    return (
      <View style={{ gap: 2, alignItems: 'flex-start' }}>
        <Button size="sm" variant="secondary" disabled={busy} onPress={() => setOpen(true)}>
          {PROCESS_HAND_FINISH_COPY.label}
        </Button>
        <Text style={{ fontSize: 11, color: theme.text.secondary }}>
          {PROCESS_HAND_FINISH_COPY.detail}
        </Text>
      </View>
    )
  }

  const send = () => {
    setConfirming(false)
    setOpen(false)
    const sent: ProcessHandFinishDraft = {
      commit: draft.commit.trim(),
      toStepId: draft.toStepId,
      ...(draft.note?.trim() ? { note: draft.note.trim() } : {}),
      ...(draft.whole ? { whole: true } : {}),
    }
    const sending = onSend(sent, sent.whole ? wholeOpenedAt : openedAt)
    markSent(sending)
    void sending.then((ok) => {
      if (!ok) setOpen(true)
    })
  }

  return (
    <View
      style={{
        width: '100%',
        gap: nativeSpace[3],
        padding: nativeSpace[3],
        borderRadius: nativeRadii[2],
        borderWidth: 1,
        borderColor: theme.border.subtle,
        backgroundColor: theme.surface.raised,
      }}
    >
      <Text style={{ fontSize: 13, fontWeight: '600', color: theme.text.primary }}>
        {PROCESS_HAND_FINISH_COPY.label}
      </Text>
      <Field
        label={PROCESS_HAND_FINISH_COPY.commit}
        hint={PROCESS_HAND_FINISH_COPY.commitHint}
        {...(tried && problem ? { error: problem } : {})}
      >
        <Input
          size="sm"
          autoCapitalize="none"
          autoCorrect={false}
          style={{ fontFamily: nativeFontFamilies.mono }}
          value={draft.commit}
          invalid={tried && !!problem}
          onChangeText={(commit) => setDraft({ ...draft, commit })}
        />
      </Field>
      <Field label={PROCESS_HAND_FINISH_COPY.moveOnTo}>
        <Select
          value={processHandFinishPickValue(draft)}
          onValueChange={(value) => setDraft(pickStep(draft, value))}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {view.whole ? (
              <>
                {view.targets.length > 0 ? (
                  <SelectGroup label={view.whole.stepName}>
                    {items(view.targets, false)}
                  </SelectGroup>
                ) : null}
                <SelectGroup label={PROCESS_HAND_FINISH_COPY.wholeRun}>
                  {items(view.whole.targets, true)}
                </SelectGroup>
              </>
            ) : (
              items(view.targets, false)
            )}
          </SelectContent>
        </Select>
      </Field>
      <Field label={`${PROCESS_HAND_FINISH_COPY.note} (${PROCESS_HAND_FINISH_COPY.optional})`}>
        <Textarea
          rows={2}
          value={draft.note ?? ''}
          onChangeText={(note) => setDraft({ ...draft, note })}
        />
        <NoteLimit limit={noteLimit} />
      </Field>
      <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: nativeSpace[2] }}>
        <Button size="sm" variant="ghost" onPress={() => setOpen(false)}>
          {PROCESS_HAND_FINISH_COPY.cancel}
        </Button>
        <Button
          size="sm"
          disabled={busy || noteLimit.over}
          onPress={() => {
            setTried(true)
            if (!problem) setConfirming(true)
          }}
        >
          {PROCESS_HAND_FINISH_COPY.send}
        </Button>
      </View>
      {confirming ? (
        <Modal isOpen onClose={() => setConfirming(false)} title={PROCESS_HAND_FINISH_COPY.label}>
          <View style={{ gap: nativeSpace[3] }}>
            <Text style={{ fontSize: 13, color: theme.text.secondary }}>
              {processHandFinishConfirm(view, draft)}
            </Text>
            <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: nativeSpace[2] }}>
              <Button size="sm" variant="ghost" onPress={() => setConfirming(false)}>
                {PROCESS_HAND_FINISH_COPY.cancel}
              </Button>
              <Button size="sm" disabled={busy || noteLimit.over} onPress={send}>
                {PROCESS_HAND_FINISH_COPY.confirmLabel}
              </Button>
            </View>
          </View>
        </Modal>
      ) : null}
    </View>
  )
}

function items(targets: readonly ProcessHandFinishTarget[], whole: boolean) {
  return targets.map((t) => {
    const value = processHandFinishPickValue({ toStepId: t.stepId, whole })
    return (
      <SelectItem key={value} value={value}>
        {t.label}
      </SelectItem>
    )
  })
}

function pickStep(draft: ProcessHandFinishDraft, value: string): ProcessHandFinishDraft {
  const { whole: _whole, ...rest } = draft
  return { ...rest, ...processHandFinishPick(value) }
}
