import { useState } from 'react'

import { useStopDraft, useUnsentStopDraft } from '../contexts/StopDraftsContext'
import type {
  ParkAnswerKept,
  ParkAnswerOffer,
  ParkAnswerOpened,
  ParkAnswerOpenedAt,
  ParkAnswersView,
  ParkAnswerView,
} from '../utils/processParkAnswersTypes'
import { parkDetailForNote, parkNoteLimit, parkNoteToSend } from '../utils/processParkNote'
import {
  parkAnswerChoiceKey,
  parkAnswerOpenedOn,
  parkAnswerReopened,
} from '../utils/processParkAnswers'
import type { ParkAnswerRow, UseParkAnswers } from './useParkAnswersTypes'

/**
 * A stop's answers, each sending itself on one press: one that carries words
 * opens them in place first, with Send and Edit first; one that takes an
 * optional note can add it in place; an ending asks before it goes; a held
 * answer, and any while one is on its way, sends nothing. `kept` opens an
 * answer again with the words it had.
 */
export function useParkAnswers<O extends ParkAnswerOffer>({
  view,
  onSend,
  busy,
  pendingKey,
  kept,
}: {
  view: ParkAnswersView<O>
  onSend: (answer: ParkAnswerView<O>, note: string | undefined) => void
  busy: boolean
  pendingKey: string | undefined
  kept?: ParkAnswerKept
}): UseParkAnswers<O> {
  const [held, setOpened] = useState<ParkAnswerOpenedAt | undefined>(() =>
    parkAnswerReopened(view, kept),
  )
  const [confirming, setConfirming] = useState<ParkAnswerView<O> | undefined>()
  const opened = parkAnswerOpenedOn(view, held)
  const written = view.answers.find((one) => one.key === opened?.key)?.note
  const typed = held && held.as !== 'words' && held.draft !== written ? held.draft : ''
  useStopDraft({ open: held !== undefined || confirming !== undefined, words: typed })
  const { unsent, drop } = useUnsentStopDraft()

  const rowOf = (answer: ParkAnswerView<O>): ParkAnswerRow<O> => {
    const open = opened?.key === answer.key ? opened : undefined
    const typing = open !== undefined && open.as !== 'words'
    const note = typing ? parkNoteToSend(open.draft) : answer.note
    const limit = parkNoteLimit(note ?? '')
    const blocked = busy || answer.held === true
    const go = () => {
      if (blocked || limit.over) return
      onSend(answer, note)
    }
    const toggle = (as: ParkAnswerOpened, back: ParkAnswerOpened | undefined) => () => {
      if (blocked) return
      const next = open?.as === as ? back : as
      if (next === 'add') drop()
      setOpened(
        next
          ? {
              key: answer.key,
              as: next,
              draft: next === 'add' ? (unsent?.words ?? '') : (answer.note ?? ''),
              on: parkAnswerChoiceKey(answer),
            }
          : undefined,
      )
    }
    return {
      answer,
      ...(open ? { opened: open.as } : {}),
      draft: open?.draft ?? '',
      setDraft: (draft) => open && setOpened({ ...open, draft }),
      does: parkDetailForNote(answer.does, answer.offer, note),
      limit,
      disabled: blocked || (!answer.note && limit.over),
      pending: pendingKey === answer.key,
      press: answer.note
        ? () => {
            if (!blocked) {
              setOpened(
                open
                  ? undefined
                  : { key: answer.key, as: 'words', draft: '', on: parkAnswerChoiceKey(answer) },
              )
            }
          }
        : go,
      send: go,
      toggleEdit: toggle('edit', 'words'),
      toggleAdd: toggle('add', undefined),
    }
  }

  const minorDisabled = (answer: ParkAnswerView<O>) =>
    busy || answer.held === true || parkNoteLimit(answer.note ?? '').over
  return {
    rows: view.answers.map(rowOf),
    confirming,
    cancelConfirm: () => setConfirming(undefined),
    confirm: () => {
      if (!confirming || busy) return
      setConfirming(undefined)
      onSend(confirming, undefined)
    },
    pressMinor: (answer) => {
      if (minorDisabled(answer)) return
      if (answer.confirm) setConfirming(answer)
      else onSend(answer, answer.note)
    },
    minorDisabled,
  }
}
