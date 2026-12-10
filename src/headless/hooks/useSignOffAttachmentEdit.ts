import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { SignOffOutputDraftView } from '../utils/groupSignOffTypes'
import { withoutAttachment } from '../utils/signOffAttachments'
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
  /**
   * Removed attachments whose lines still speak of them: flagged under the
   * files, and on top of the editor once it is open, for the person to reword.
   */
  flags: readonly SignOffAttachmentFlag[]
  /** The attachments taken out, gone from the list at once and back only if their save fails. */
  removing: ReadonlySet<string>
  remove: (file: { evidenceId: string; name: string }) => void
  startEdit: () => void
  change: (text: string) => void
  save: () => Promise<void>
  cancel: () => void
}

/**
 * Remove an attachment from a Slack preview, or edit its message, through the
 * edit of the shared output's document. A removal is gone at once and saved
 * at once, one after another in the order taken out, even when its line keeps
 * words — that line is then flagged, and Edit opens the message on it. With an
 * edit already open, a removal changes the open draft instead. `initialFlags`
 * shows flags at the start, as a showcase state shows them.
 */
export function useSignOffAttachmentEdit(
  target: SignOffAttachmentEditTarget | undefined,
  initialFlags: readonly SignOffAttachmentFlag[] = [],
): UseSignOffAttachmentEdit {
  const [flags, setFlags] = useState<readonly SignOffAttachmentFlag[]>(initialFlags)
  const [saving, setSaving] = useState(0)
  const [removing, setRemoving] = useState<ReadonlySet<string>>(new Set())
  const [inDraft, setInDraft] = useState<readonly string[]>([])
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

  const startEdit = useCallback(() => {
    if (actions && key) actions.startEdit(key)
  }, [actions, key])

  const change = useCallback(
    (text: string) => {
      if (actions && key) actions.changeDraft(key, text)
    },
    [actions, key],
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
  }, [actions, key, inDraft])

  return {
    canEdit,
    editing: draft !== undefined && saving === 0,
    busy: saving > 0 || draft?.saving === true,
    ...(draft ? { draft } : {}),
    flags,
    removing,
    remove,
    startEdit,
    change,
    save,
    cancel,
  }
}
