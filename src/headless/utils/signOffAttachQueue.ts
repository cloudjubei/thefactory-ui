import { withAttachmentCited } from './signOffMessage'
import type { SignOffCitation } from './signOffMessageTypes'

/**
 * Filed items attached to a Slack message one save at a time, in the order
 * asked: each is cited in the message as the last save left it, or as it is
 * written when nothing is saving, and saved at once. A save that fails leaves
 * the message as the last one saved, and the next goes on from it.
 */
export class SignOffAttachQueue {
  private _tail: Promise<unknown> = Promise.resolve()
  private _pending = 0
  private _saved: string | undefined
  private readonly _save: (text: string) => Promise<boolean>
  private readonly _written: () => string

  constructor(save: (text: string) => Promise<boolean>, written: () => string) {
    this._save = save
    this._written = written
  }

  /** Attach one more filed item: cited in the message's block, after those it attaches. Whether it was saved. */
  attach(citation: SignOffCitation): Promise<boolean> {
    this._pending += 1
    const step = this._tail.then(async (): Promise<boolean> => {
      try {
        const text = withAttachmentCited(this._saved ?? this._written(), citation)
        const saved = await this._save(text)
        if (saved) this._saved = text
        return saved
      } finally {
        this._pending -= 1
        if (this._pending === 0) this._saved = undefined
      }
    })
    this._tail = step.catch(() => undefined)
    return step
  }
}
