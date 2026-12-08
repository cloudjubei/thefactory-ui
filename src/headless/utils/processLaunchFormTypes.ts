import type {
  ProcessInput,
  ProcessInputField,
  ProcessInputRef,
  ProcessInputValue,
  ProcessVariant,
  ToolsFileRef,
} from 'thefactory-tools/types'

import type { ToolsFileChipView } from './toolsFileChipTypes'

/** A repo a variant takes a ref for: a part of how the product is served, or the project itself. */
export type ProcessLaunchRepo = {
  key: string
  /** What the form calls its ref. */
  label: string
  role?: string
  project?: string
  /** The project whose git its ref is picked from: its own, or the project serving its role. Never sent. */
  gitProject?: string
}

/** The repos a refs value asks for, and whether one ref can stand for all of them. */
export type ProcessLaunchRepos = {
  repos: readonly ProcessLaunchRepo[]
  /** The whole product comes from the one project, so one ref can serve it. */
  one?: ProcessLaunchRepo
}

/** A note as the form names it. */
export type ProcessLaunchNoteName = { id: string; label: string }

/** One repo's row of a refs value as the form holds it. */
export type ProcessLaunchRefDraft = {
  repo: ProcessLaunchRepo
  ref: string
  /** The patch's text, as the run takes it. */
  patch: string
  /** The note the patch is in, read by the host when the run starts; the form holds no text for it. */
  patchNote?: string
  /** What the form calls the patch: the note it came from. */
  patchLabel?: string
  /** The tools file the patch is in, read by the host when the run starts; the form holds no text for it. */
  patchTools?: ToolsFileRef
}

/** Where a repo's patch is picked from: a note, or a tools file. */
export type ProcessLaunchPatchSource = 'note' | 'tools'

/** What a field of the form holds: words, a row per repo, or a tools file. */
export type ProcessLaunchFieldDraft = string | readonly ProcessLaunchRefDraft[] | ToolsFileRef

/** One variant as the form holds it. */
export type ProcessLaunchVariantDraft = {
  /** Keeps its row when its label changes. */
  key: string
  label: string
  /** The id the launch named, until its label is changed. */
  id?: string
  values: Readonly<Record<string, ProcessLaunchFieldDraft>>
}

/** What an input holds. */
export type ProcessLaunchValueDraft = ProcessLaunchFieldDraft | readonly ProcessLaunchVariantDraft[]

/** A launch form as filled so far, by input name. */
export type ProcessLaunchDraft = {
  values: Readonly<Record<string, ProcessLaunchValueDraft>>
  /** The next variant's row key. */
  nextKey: number
  /** The fields the person edited and left, by field key: their problems show from then on. */
  left?: readonly string[]
  /** Start run was pressed while something was wrong: every problem shows. */
  pressed?: boolean
}

/** What the form sends, by input name. */
export type ProcessLaunchInputValues = Record<string, ProcessInputValue | ProcessVariant[]>

/** The first thing wrong with a form, and the field that holds it. */
export type ProcessLaunchProblem = {
  message: string
  /** The field to mark. */
  fieldKey: string
  /** The variant it is in, to open that row. */
  variantKey?: string
}

/** One chip of a folded variant row: a ref, a patch, a tools file input, or a patch in a tools file. */
export type ProcessLaunchVariantChip =
  | { key: string; kind: 'ref' | 'patch' | 'file'; text: string }
  | { key: string; kind: 'tools'; file: ToolsFileChipView }

/** A field the form still needs, by the name the card gives it. */
export type ProcessLaunchGap = {
  fieldKey: string
  /** The variant it is in, to open that row. */
  variantKey?: string
  name: string
}

/** A field asked to be brought into view and focused; `seq` tells one ask from the next. */
export type ProcessLaunchFocus = {
  fieldKey: string
  variantKey?: string
  seq: number
}

/** How the card says the form's first problem: a quiet hint, until Start run is pressed. */
export type ProcessLaunchProblemTone = 'hint' | 'error'

/** A variant folded to one line: its name and what it is made of. */
export type ProcessLaunchVariantRow = {
  key: string
  name: string
  /** Nothing named it yet: it shows as "Variant 2". */
  unnamed: boolean
  chips: readonly ProcessLaunchVariantChip[]
  /** It holds a problem the card shows. */
  bad: boolean
}

/** The form's inputs in the order they are drawn: each choice, a row of short fields, then each long one. */
export type ProcessLaunchLayout = {
  choices: readonly ProcessInput[]
  short: readonly ProcessInput[]
  long: readonly ProcessInput[]
}

export type { ProcessInput, ProcessInputField, ProcessInputRef }
