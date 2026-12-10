import { useCallback, useState } from 'react'
import type { SignOffOutputDraftView } from '../utils/groupSignOffTypes'
import { withoutAttachment } from '../utils/signOffAttachments'
import type {
  SignOffAttachmentEditTarget,
  SignOffAttachmentFlag,
} from '../utils/signOffAttachmentsTypes'

export type UseSignOffAttachmentEdit = {
  /** The message can be edited here: its document is read and editable. */
  canEdit: boolean
  /** The editor shows: an edit is open, and is not a removal being saved by itself. */
  editing: boolean
  /** A save is under way: nothing else is taken out until it is done. */
  busy: boolean
  draft?: SignOffOutputDraftView
  /** A removed attachment the message's words still speak of: the edit is open on those lines. */
  flag?: SignOffAttachmentFlag
  /** The attachments taken out, gone from the list at once. */
  removing: ReadonlySet<string>
  remove: (file: { evidenceId: string; name: string }) => void
  startEdit: () => void
  change: (text: string) => void
  save: () => Promise<void>
  cancel: () => void
}

/**
 * Remove an attachment from a Slack preview, or edit its message, through the
 * edit of the shared output's document. A removal goes at once: one whose
 * citation stood alone is saved straight away; one whose line still has words
 * opens the edit on that line, flagged, for the person to reword and save. An
 * edit open from elsewhere shows here too: it is the same unsaved draft.
 * `initialFlag` opens it flagged, as a showcase state shows it.
 */
export function useSignOffAttachmentEdit(
  target: SignOffAttachmentEditTarget | undefined,
  initialFlag?: SignOffAttachmentFlag,
): UseSignOffAttachmentEdit {
  const [flag, setFlag] = useState<SignOffAttachmentFlag | undefined>(initialFlag)
  const [autoSaving, setAutoSaving] = useState(false)
  const [removing, setRemoving] = useState<ReadonlySet<string>>(new Set())
  const section = target?.section
  const actions = target?.actions
  const key = section?.key
  const written = section?.text
  const draft = section?.draft
  const canEdit = !!actions && !!key && written !== undefined

  const unhide = useCallback((evidenceId: string) => {
    setRemoving((now) => new Set([...now].filter((id) => id !== evidenceId)))
  }, [])

  const remove = useCallback(
    (file: { evidenceId: string; name: string }) => {
      if (!actions || !key || written === undefined) return
      const editing = draft !== undefined
      const { text, flagged } = withoutAttachment(draft?.text ?? written, file)
      setRemoving((now) => new Set([...now, file.evidenceId]))
      if (!editing) actions.startEdit(key)
      actions.changeDraft(key, text)
      if (flagged.length > 0) {
        setFlag({ name: file.name, lines: flagged })
        return
      }
      if (editing) return
      setAutoSaving(true)
      void actions
        .saveDraft(key)
        .then((saved) => {
          if (!saved) unhide(file.evidenceId)
        })
        .finally(() => setAutoSaving(false))
    },
    [actions, key, written, draft, unhide],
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
    if (await actions.saveDraft(key)) setFlag(undefined)
  }, [actions, key])

  const cancel = useCallback(() => {
    if (actions && key) actions.cancelEdit(key)
    setFlag(undefined)
    setRemoving(new Set())
  }, [actions, key])

  return {
    canEdit,
    editing: draft !== undefined && !autoSaving,
    busy: autoSaving || draft?.saving === true,
    ...(draft ? { draft } : {}),
    ...(flag ? { flag } : {}),
    removing,
    remove,
    startEdit,
    change,
    save,
    cancel,
  }
}
