import type { ProcessHandFinishTarget } from 'thefactory-tools/types'
import { useState } from 'react'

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
import { Button } from '../../primitives/Button'
import Field from '../../primitives/Field'
import { Input } from '../../primitives/Input'
import { Modal } from '../../primitives/Modal'
import { NativeSelect } from '../../primitives/NativeSelect'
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
      <div className="flex flex-col items-start gap-0.5">
        <Button size="sm" variant="secondary" disabled={busy} onClick={() => setOpen(true)}>
          {PROCESS_HAND_FINISH_COPY.label}
        </Button>
        <span className="max-w-48 text-[10px] text-(--text-secondary)">
          {PROCESS_HAND_FINISH_COPY.detail}
        </span>
      </div>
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
    <div className="flex w-full flex-col gap-3 rounded-md border border-(--border-subtle) bg-(--surface-raised) p-3">
      <div className="text-[13px] font-semibold text-(--text-primary)">
        {PROCESS_HAND_FINISH_COPY.label}
      </div>
      <Field
        label={PROCESS_HAND_FINISH_COPY.commit}
        hint={PROCESS_HAND_FINISH_COPY.commitHint}
        {...(tried && problem ? { error: problem } : {})}
      >
        <Input
          size="sm"
          className="font-mono"
          value={draft.commit}
          invalid={tried && !!problem}
          onChange={(e) => setDraft({ ...draft, commit: e.target.value })}
        />
      </Field>
      <Field label={PROCESS_HAND_FINISH_COPY.moveOnTo}>
        <NativeSelect
          size="sm"
          value={processHandFinishPickValue(draft)}
          onChange={(e) => setDraft(pickStep(draft, e.target.value))}
        >
          {view.whole ? (
            <>
              {view.targets.length > 0 ? (
                <optgroup label={view.whole.stepName}>{options(view.targets, false)}</optgroup>
              ) : null}
              <optgroup label={PROCESS_HAND_FINISH_COPY.wholeRun}>
                {options(view.whole.targets, true)}
              </optgroup>
            </>
          ) : (
            options(view.targets, false)
          )}
        </NativeSelect>
      </Field>
      <Field label={`${PROCESS_HAND_FINISH_COPY.note} (${PROCESS_HAND_FINISH_COPY.optional})`}>
        <Textarea
          rows={2}
          value={draft.note ?? ''}
          onChange={(e) => setDraft({ ...draft, note: e.target.value })}
        />
        <NoteLimit limit={noteLimit} />
      </Field>
      <div className="flex justify-end gap-2">
        <Button size="sm" variant="ghost" onClick={() => setOpen(false)}>
          {PROCESS_HAND_FINISH_COPY.cancel}
        </Button>
        <Button
          size="sm"
          disabled={busy || noteLimit.over}
          onClick={() => {
            setTried(true)
            if (!problem) setConfirming(true)
          }}
        >
          {PROCESS_HAND_FINISH_COPY.send}
        </Button>
      </div>
      {confirming ? (
        <Modal
          isOpen
          onClose={() => setConfirming(false)}
          title={PROCESS_HAND_FINISH_COPY.label}
          size="sm"
        >
          <div className="flex flex-col gap-3 text-[13px] text-(--text-secondary)">
            <p className="m-0">{processHandFinishConfirm(view, draft)}</p>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" size="sm" onClick={() => setConfirming(false)}>
                {PROCESS_HAND_FINISH_COPY.cancel}
              </Button>
              <Button size="sm" disabled={busy || noteLimit.over} onClick={send}>
                {PROCESS_HAND_FINISH_COPY.confirmLabel}
              </Button>
            </div>
          </div>
        </Modal>
      ) : null}
    </div>
  )
}

function options(targets: readonly ProcessHandFinishTarget[], whole: boolean) {
  return targets.map((t) => {
    const value = processHandFinishPickValue({ toStepId: t.stepId, whole })
    return (
      <option key={value} value={value}>
        {t.label}
      </option>
    )
  })
}

function pickStep(draft: ProcessHandFinishDraft, value: string): ProcessHandFinishDraft {
  const { whole: _whole, ...rest } = draft
  return { ...rest, ...processHandFinishPick(value) }
}
