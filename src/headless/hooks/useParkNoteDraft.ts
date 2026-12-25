import { useState } from 'react'

import { useStopDraft, useStopFormBack, useUnsentWords } from '../contexts/StopDraftsContext'
import { STOP_FORM } from '../utils/stopDraftConstants'
import type { ParkNoteDraft, ParkNoteStart } from './useParkNoteDraftTypes'

/**
 * A stop's note while it is written: from a drafted message when it has one,
 * else as it stood when its answer was refused, else from the words not sent
 * at the stop before.
 */
export function useParkNoteDraft({ initialDraft, proofPreset, initialFiles }: ParkNoteStart): {
  note: ParkNoteDraft
  change: (patch: Partial<ParkNoteDraft>) => void
} {
  const drafted = initialDraft !== undefined
  const refused = useStopFormBack<ParkNoteDraft>(STOP_FORM.note)
  const back = drafted ? undefined : refused
  const unsent = useUnsentWords(!drafted)
  const [note, setNote] = useState<ParkNoteDraft>(() => ({
    draft: initialDraft ?? (unsent || (back?.draft ?? '')),
    proof: back?.proof ?? proofPreset ?? [],
    files: back?.files ?? initialFiles ?? [],
  }))
  useStopDraft({
    open: true,
    words: note.draft === initialDraft ? '' : note.draft,
    ...(drafted ? {} : { form: { name: STOP_FORM.note, value: note } }),
  })
  return { note, change: (patch) => setNote((now) => ({ ...now, ...patch })) }
}
