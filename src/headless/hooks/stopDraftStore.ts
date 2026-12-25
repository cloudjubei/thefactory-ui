import type {
  KeptStopWords,
  SentStopDraft,
  StopDraft,
  StopPlace,
  UnsentStopDraft,
} from '../utils/stopDraftTypes'

type OpenDraft = StopDraft & { sentWith?: SentStopDraft }

function once(kept: readonly KeptStopWords[]): KeptStopWords[] {
  const seen = new Map<string, KeptStopWords>()
  for (const { words, ...rest } of kept) {
    const trimmed = words.trim()
    if (trimmed && !seen.has(trimmed)) seen.set(trimmed, { ...rest, words: trimmed })
  }
  return [...seen.values()]
}

/**
 * What a person has open at a run's stop — a note, a form, a question, a pick —
 * kept above the cards, so words outlive the field they were written in: once
 * the stop changes, or the answer they went with is refused, they are `unsent`,
 * never carried into the next stop's answer. A form refused at a stop that
 * still stands opens again as it was.
 */
export class StopDraftStore {
  private readonly _open = new Map<string, OpenDraft>()
  private readonly _listeners = new Set<() => void>()
  private readonly _sending = new Set<SentStopDraft>()
  private _stop: string | undefined
  private _place: StopPlace | undefined
  private _kept: KeptStopWords[] = []
  private _refused: Pick<SentStopDraft, 'stop' | 'forms'> | undefined
  private _unsent: UnsentStopDraft | undefined

  subscribe = (listener: () => void): (() => void) => {
    this._listeners.add(listener)
    return () => this._listeners.delete(listener)
  }

  unsent = (): UnsentStopDraft | undefined => this._unsent

  /** The unsent words a note opened now starts with: none written for another feature. */
  toStartWith(): string {
    return this._unsent && !this._unsent.from ? this._unsent.words : ''
  }

  /** What one field, form or question holds; `undefined` once it is closed. */
  report(id: string, draft: StopDraft | undefined): void {
    if (!draft) return void this._open.delete(id)
    this._open.set(id, draft)
    if (draft.form) this._refused?.forms.delete(draft.form.name)
    if (this._kept.length > 0 && this._stillOpen(this._kept)) this.drop()
  }

  /** The form an answer was sent with at `stop`, while it goes and after it was refused. */
  formBack(name: string, stop: string | undefined): unknown {
    const sent = [...this._sending, ...(this._refused ? [this._refused] : [])].find(
      (one) => one.stop === stop && one.forms.has(name),
    )
    return sent?.forms.get(name)
  }

  /** An answer went out with what is open; `false`, or a failure, says it was refused. */
  sent(sending: Promise<unknown> | void): void {
    const open = [...this._open.values()]
    const sent: SentStopDraft = {
      stop: this._stop,
      words: once(open.map(({ words }) => this._here(words))),
      forms: new Map(open.flatMap(({ form }) => (form ? [[form.name, form.value]] : []))),
      shown: this._unsent,
    }
    for (const draft of open) draft.sentWith = sent
    this._sending.add(sent)
    if (!sending) return this._settle(sent, true)
    void sending.then(
      (ok) => this._settle(sent, ok !== false),
      () => this._settle(sent, false),
    )
  }

  /** The run stands at another stop, or at none. */
  moved(stop: string | undefined, place?: StopPlace): void {
    const elsewhere = stop !== undefined && place?.id !== this._place?.id
    if (stop === this._stop && !elsewhere) return
    const left = [...this._open.values()].filter(({ sentWith }) => !sentWith)
    this._open.clear()
    const words = once([...this._kept, ...left.map((draft) => this._here(draft.words))])
    this._stop = stop
    if (stop !== undefined) {
      this._place = place
      if (this._refused?.stop !== stop) this._refused = undefined
    }
    if (left.length > 0) this._keep('changed', words)
    else if (elsewhere && this._unsent) this._keep(this._unsent.why, this._kept)
  }

  /** Put the unsent words away: the person took them up again, or closed them. */
  drop = (): void => {
    this._kept = []
    if (this._unsent) this._show(undefined)
  }

  private _settle(sent: SentStopDraft, ok: boolean): void {
    this._sending.delete(sent)
    if (ok) {
      if (sent.shown && this._unsent === sent.shown) this.drop()
      return
    }
    for (const draft of this._open.values()) {
      if (draft.sentWith === sent) delete draft.sentWith
      if (draft.form) sent.forms.delete(draft.form.name)
    }
    if (this._stop === undefined || this._stop === sent.stop) this._refused = sent
    if (sent.words.length > 0 && !this._stillOpen(sent.words)) {
      this._keep('refused', once([...this._kept, ...sent.words]))
    }
  }

  private _here(words: string): KeptStopWords {
    return { words, ...(this._place ? { place: this._place } : {}) }
  }

  private _stillOpen(kept: readonly KeptStopWords[]): boolean {
    const open = ['', ...[...this._open.values()].map(({ words }) => words.trim()), ''].join('\n\n')
    return kept.every(({ words }) => open.includes(`\n\n${words}\n\n`))
  }

  private _keep(why: UnsentStopDraft['why'], kept: KeptStopWords[]): void {
    this._kept = kept
    const from = new Set(
      kept.flatMap(({ place }) =>
        place?.label && place.id !== this._place?.id ? [place.label] : [],
      ),
    )
    this._show({
      why,
      words: kept.map(({ words }) => words).join('\n\n'),
      ...(from.size > 0 ? { from: [...from].join(', ') } : {}),
    })
  }

  private _show(unsent: UnsentStopDraft | undefined): void {
    this._unsent = unsent
    for (const listener of this._listeners) listener()
  }
}
