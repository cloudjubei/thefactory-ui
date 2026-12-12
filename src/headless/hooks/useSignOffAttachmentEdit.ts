import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { SignOffOutputDraftView } from '../utils/groupSignOffTypes'
import {
  attachmentCitation,
  splitSignOffMessage,
  withAttachmentCited,
  withSignOffWords,
} from '../utils/signOffMessage'
import type { TicketUpdateCardFile } from '../utils/ticketUpdateTypes'
import type {
  SignOffAttachmentEditTarget,
  SignOffAttachmentFlag,
} from '../utils/signOffAttachmentsTypes'
import { SignOffAttachQueue } from '../utils/signOffAttachQueue'

export type UseSignOffAttachmentEdit = {
  /** The message can be edited here: its document is read and editable. */
  canEdit: boolean
  /** The editor shows: an edit is open, and is not an attachment being saved. */
  editing: boolean
  /** An attachment or an edit is being saved. */
  busy: boolean
  draft?: SignOffOutputDraftView
  /** The open draft's words, as the editor shows them: the block of attached items kept apart. */
  words: string
  /** The message as it stands, the open draft's when one is: what citations are read from. */
  text?: string
  /** Files attached here and not yet in the preview: shown at once. */
  attaching: readonly TicketUpdateCardFile[]
  /**
   * Files left out of the sign-off whose lines still speak of them: flagged
   * under the files, and on top of the editor once it is open, for the person
   * to reword, until the message is saved.
   */
  flags: readonly SignOffAttachmentFlag[]
  /** Attach one more filed item: shown at once, saved at once, or added to the open draft. */
  attach: (file: TicketUpdateCardFile) => void
  startEdit: () => void
  change: (text: string) => void
  save: () => Promise<void>
  cancel: () => void
}

const NO_FLAGS: readonly SignOffAttachmentFlag[] = []

/**
 * Attach a filed item to a Slack preview, or edit its words, through the edit
 * of the shared output's document. The message keeps its words apart from the
 * block of items it attaches, so editing the words never takes an attachment
 * out: leaving a file out of the sign-off does, and its lines that keep words
 * are flagged on the section, for Edit to open the message on. An attachment
 * shows at once and is saved at once, one after another in the order asked;
 * with an edit already open, it changes the open draft instead.
 */
export function useSignOffAttachmentEdit(
  target: SignOffAttachmentEditTarget | undefined,
): UseSignOffAttachmentEdit {
  const [saving, setSaving] = useState(0)
  const [attaching, setAttaching] = useState<readonly TicketUpdateCardFile[]>([])
  const section = target?.section
  const actions = target?.actions
  const key = section?.key
  const written = section?.text
  const draft = section?.draft
  const canEdit = !!actions && !!key && written !== undefined

  const latest = useRef({ actions, key, written })
  useEffect(() => {
    latest.current = { actions, key, written }
  }, [actions, key, written])

  const queue = useMemo(
    () =>
      new SignOffAttachQueue(
        async (text) => {
          const { actions: now, key: at } = latest.current
          if (!now || !at) return false
          now.startEdit(at)
          now.changeDraft(at, text)
          return now.saveDraft(at)
        },
        () => latest.current.written ?? '',
      ),
    [],
  )

  const attach = useCallback(
    (file: TicketUpdateCardFile) => {
      if (!actions || !key || written === undefined) return
      const citation = attachmentCitation(file)
      setAttaching((now) =>
        now.some((f) => f.evidenceId === file.evidenceId) ? now : [...now, file],
      )
      if (draft !== undefined && !draft.saving) {
        actions.changeDraft(key, withAttachmentCited(draft.text, citation))
        return
      }
      setSaving((n) => n + 1)
      void queue
        .attach(citation)
        .then((saved) => {
          if (!saved) setAttaching((now) => now.filter((f) => f.evidenceId !== file.evidenceId))
        })
        .finally(() => setSaving((n) => n - 1))
    },
    [actions, key, written, draft, queue],
  )

  const startEdit = useCallback(() => {
    if (actions && key) actions.startEdit(key)
  }, [actions, key])

  const change = useCallback(
    (words: string) => {
      if (actions && key && draft) actions.changeDraft(key, withSignOffWords(draft.text, words))
    },
    [actions, key, draft],
  )

  const save = useCallback(async () => {
    if (actions && key) await actions.saveDraft(key)
  }, [actions, key])

  const cancel = useCallback(() => {
    if (actions && key) actions.cancelEdit(key)
    const kept = new Set(splitSignOffMessage(written ?? '').citations.map((c) => c.evidenceId))
    setAttaching((now) => now.filter((f) => kept.has(f.evidenceId)))
  }, [actions, key, written])

  return {
    canEdit,
    editing: draft !== undefined && saving === 0,
    busy: saving > 0 || draft?.saving === true,
    ...(draft ? { draft } : {}),
    words: draft ? splitSignOffMessage(draft.text).words : '',
    ...((draft?.text ?? written) !== undefined ? { text: draft?.text ?? written } : {}),
    attaching,
    flags: section?.flags ?? NO_FLAGS,
    attach,
    startEdit,
    change,
    save,
    cancel,
  }
}
