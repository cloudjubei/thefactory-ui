import type { ProcessLaunchPatchSource } from './processLaunchFormTypes'

/** Every word of the form a process launches from. */
export const PROCESS_LAUNCH_COPY = {
  ask: 'Start a run',
  verb: 'Start run',
  addVariant: 'Add a variant',
  variantLabel: 'Label',
  unnamedVariant: (at: number): string => `Variant ${at}`,
  variantNeedsLabel: (list: string, at: number): string => `${list}: variant ${at} needs a label.`,
  variantTwice: (list: string, label: string): string =>
    `${list}: more than one variant is called "${label}".`,
  removeVariant: (at: number): string => `Remove variant ${at}`,
  removeThisVariant: 'Remove this variant',
  refPlaceholder: 'A commit or branch',
  ref: 'Ref',
  refOf: (repo: string): string => `${repo} ref`,
  oneRef: 'Use one ref',
  splitRefs: (repos: readonly string[]): string =>
    `Use ${repos.map((repo) => `a ${repo}`).join(' and ')} ref`,
  patch: 'Patch',
  patchOf: (repo: string): string => `${repo} patch`,
  patchNone: 'None',
  patchWritten: 'A patch',
  patchSource: 'Patch from',
  optional: 'optional',
  chooseNote: 'Choose a note',
  chooseProcess: 'Choose a process',
  noNotes: 'This project has no notes yet.',
  loading: 'Reading the form…',
  notSet: 'Not set',
  starting: 'Starting…',
  refused: 'The run did not start.',
  noPlace: 'No project or group selected.',
  stillNeeded: 'Still needed:',
  gapInVariant: (variant: string, field: string): string => `${variant}: ${field}`,
} as const

/** How long a form rests before it is checked again. */
export const PROCESS_LAUNCH_PREVIEW_DEBOUNCE_MS = 350

/** A ref shown on a chip: a full commit by its first characters. */
export const PROCESS_LAUNCH_SHORT_REF = 7

/** Where a repo's row of a refs field is named in what the person left: after the field's key. */
export const PROCESS_LAUNCH_ROW_MARK = '#'

/** The kinds drawn side by side in one row, once the card is wide enough for two. */
export const PROCESS_LAUNCH_SHORT_KINDS: readonly string[] = ['note-reference', 'number']

/** Where a repo's patch can be picked from, as the switch over the patch field offers them. */
export const PROCESS_LAUNCH_PATCH_SOURCES: readonly {
  value: ProcessLaunchPatchSource
  label: string
}[] = [
  { value: 'note', label: 'Note' },
  { value: 'tools', label: 'Tools file' },
]
