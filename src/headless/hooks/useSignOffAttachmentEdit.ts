import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { SignOffOutputDraftView } from '../utils/groupSignOffTypes'
import { withoutAttachment } from '../utils/signOffAttachments'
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
import { SignOffRemovalQueue } from '../utils/signOffRemovalQueue'

export type UseSignOffAttachmentEdit = {
  /** The message can be edited here: its document is read and editable. */
  canEdit: boolean
  /** The editor shows: an edit is open, and is not a removal being saved. */
  editing: boolean
  /** A removal or an edit is being saved. */
  busy: boolean
  draft?: SignOffOutputDraftView
  /** The open draft's words, as the editor shows them: the block of attached items kept apart. */
  words: string
  /** The message as it stands, the open draft's when one is: what citations are read from. */
  text?: string
  /** Files attached here and not yet in the preview: shown at once. */
  attaching: readonly TicketUpdateCardFile[]
  /**
   * Removed attachments whose lines still speak of them: flagged under the
   * files, and on top of the editor once it is open, for the person to reword.
   */
  flags: readonly SignOffAttachmentFlag[]
  /** The attachments taken out, gone from the list at once and back only if their save fails. */
  removing: ReadonlySet<string>
  remove: (file: { evidenceId: string; name: string }) => void
  /** Attach one more filed item: shown at once, saved at once, or added to the open draft. */
  attach: (file: TicketUpdateCardFile) => void
  startEdit: () => void
  change: (text: string) => void
  save: () => Promise<void>
  cancel: () => void
}

/**
 * Remove an attachment from a Slack preview, attach another, or edit its
 * words, through the edit of the shared output's document. The message keeps
 * its words apart from the block of items it attaches, so editing the words
 * never takes an attachment out: only Remove does. A removal or an attachment
 * shows at once and is saved at once, one after another in the order asked; a
 * removal whose line keeps words flags that line, and Edit opens the message
 * on it. With an edit already open, both change the open draft instead.
 * `initialFlags` shows flags at the start, as a showcase state shows them.
 */
export function useSignOffAttachmentEdit(
  target: SignOffAttachmentEditTarget | undefined,
  initialFlags: readonly SignOffAttachmentFlag[] = [],
): UseSignOffAttachmentEdit {
  const [flags, setFlags] = useState<readonly SignOffAttachmentFlag[]>(initialFlags)
  const [saving, setSaving] = useState(0)
  const [removing, setRemoving] = useState<ReadonlySet<string>>(new Set())
  const [inDraft, setInDraft] = useState<readonly string[]>([])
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
      new SignOffRemovalQueue(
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

  const unhide = useCallback((evidenceId: string) => {
    setRemoving((now) => new Set([...now].filter((id) => id !== evidenceId)))
  }, [])

  const remove = useCallback(
    (file: { evidenceId: string; name: string }) => {
      if (!actions || !key || written === undefined) return
      setRemoving((now) => new Set([...now, file.evidenceId]))
      setAttaching((now) => now.filter((f) => f.evidenceId !== file.evidenceId))
      if (draft !== undefined && !draft.saving) {
        const { text, flagged } = withoutAttachment(draft.text, file)
        actions.changeDraft(key, text)
        setInDraft((now) => [...now, file.evidenceId])
        if (flagged.length > 0) setFlags((now) => [...now, { name: file.name, lines: flagged }])
        return
      }
      setSaving((n) => n + 1)
      void queue
        .remove(file)
        .then(({ saved, flagged }) => {
          if (!saved) return unhide(file.evidenceId)
          if (flagged.length > 0) setFlags((now) => [...now, { name: file.name, lines: flagged }])
        })
        .finally(() => setSaving((n) => n - 1))
    },
    [actions, key, written, draft, queue, unhide],
  )

  const attach = useCallback(
    (file: TicketUpdateCardFile) => {
      if (!actions || !key || written === undefined) return
      const citation = attachmentCitation(file)
      setRemoving((now) => new Set([...now].filter((id) => id !== file.evidenceId)))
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
        .then(({ saved }) => {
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
    if (!actions || !key) return
    if (!(await actions.saveDraft(key))) return
    setFlags([])
    setInDraft([])
  }, [actions, key])

  const cancel = useCallback(() => {
    if (actions && key) actions.cancelEdit(key)
    setRemoving((now) => new Set([...now].filter((id) => !inDraft.includes(id))))
    setInDraft([])
    const kept = new Set(splitSignOffMessage(written ?? '').citations.map((c) => c.evidenceId))
    setAttaching((now) => now.filter((f) => kept.has(f.evidenceId)))
  }, [actions, key, inDraft, written])

  return {
    canEdit,
    editing: draft !== undefined && saving === 0,
    busy: saving > 0 || draft?.saving === true,
    ...(draft ? { draft } : {}),
    words: draft ? splitSignOffMessage(draft.text).words : '',
    ...((draft?.text ?? written) !== undefined ? { text: draft?.text ?? written } : {}),
    attaching,
    flags,
    removing,
    remove,
    attach,
    startEdit,
    change,
    save,
    cancel,
  }
}
