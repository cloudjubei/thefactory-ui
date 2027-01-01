/** A note on lines of a diff, drawn under them with its one button. */
export type DiffLineNote = {
  id: string
  /** The new file's line the note stands under. */
  under: number
  /** The first of the lines it is about, when they are in the file: tinted down to `under`. */
  from?: number
  /** Lines that are not in the file, shown above the note. */
  gone: string[]
  text: string
  action: string
}

/** A place a discard left behind that has no line of its own on screen: its file or line is not in the diff, or it is decided. */
export type LooseDiscardNote = { id: string; text: string; code?: string; action: string }

/** What a changed file's row shows of the places a discard left behind in it. */
export type FileDiscardNotes = { label: string; lines: DiffLineNote[] }
