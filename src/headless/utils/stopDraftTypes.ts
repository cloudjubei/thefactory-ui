/** Whose stop it is: a run and, for one of several features, its name. */
export type StopPlace = { id: string; label?: string | undefined }

/** A form as it stood when it was sent, by the name its composer asks for it under. */
export type StopDraftForm = { name: string; value: unknown }

/** What one field, form or question holds while it is open. */
export type StopDraft = { words: string; form?: StopDraftForm }

/** Words kept, with whose stop they were written at. */
export type KeptStopWords = { words: string; place?: StopPlace }

/** An answer on its way, with what was open as it went. */
export type SentStopDraft = {
  stop: string | undefined
  words: KeptStopWords[]
  forms: Map<string, unknown>
  /** What was shown as unsent when it went: put away once it went through. */
  shown: UnsentStopDraft | undefined
}

/** What a person had open at a stop that went away, not sent. */
export type UnsentStopDraft = {
  /** The stop changed under it, or the answer it went with was refused after its field was gone. */
  why: 'changed' | 'refused'
  /** Their words, empty when they had only opened or picked something. */
  words: string
  /** The feature they were written for, when another one's stop shows now. */
  from?: string
}
