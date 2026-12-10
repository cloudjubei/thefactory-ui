import { withoutAttachment } from './signOffAttachments'
import type { SignOffAttachmentRemoved } from './signOffAttachmentsTypes'

/**
 * Attachments taken out of a Slack message one save at a time, in the order
 * they were taken out: each is dropped from the message as the last save left
 * it, or as it is written when nothing is saving, and saved at once, even when
 * its line keeps words — those lines are handed back, to flag. A save that
 * fails leaves the message as the last one saved, and the next goes on from it.
 */
export class SignOffRemovalQueue {
  private _tail: Promise<unknown> = Promise.resolve()
  private _pending = 0
  private _saved: string | undefined
  private readonly _save: (text: string) => Promise<boolean>
  private readonly _written: () => string

  constructor(save: (text: string) => Promise<boolean>, written: () => string) {
    this._save = save
    this._written = written
  }

  /** Whether a removal is still waiting to be saved. */
  get busy(): boolean {
    return this._pending > 0
  }

  remove(file: { evidenceId: string; name: string }): Promise<SignOffAttachmentRemoved> {
    this._pending += 1
    const step = this._tail.then(async (): Promise<SignOffAttachmentRemoved> => {
      try {
        const { text, flagged } = withoutAttachment(this._saved ?? this._written(), file)
        const saved = await this._save(text)
        if (saved) this._saved = text
        return { saved, flagged }
      } finally {
        this._pending -= 1
        if (this._pending === 0) this._saved = undefined
      }
    })
    this._tail = step.catch(() => undefined)
    return step
  }
}
