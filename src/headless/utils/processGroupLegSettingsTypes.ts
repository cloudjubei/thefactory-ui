import type { ProcessGroupLegBaseChange } from 'thefactory-tools/types'

/** An earlier leg of the same project a leg may stack on. */
export interface ProcessGroupLegStackOption {
  legId: string
  label: string
}

/** A leg's settings as its form starts: where it starts now, and the legs it may stack on. */
export interface ProcessGroupLegSettingsView {
  baseBranch: string
  stackAfter: string
  stackOptions: ProcessGroupLegStackOption[]
}

/** What the person typed and picked in a leg's settings. */
export interface ProcessGroupLegSettingsForm {
  baseBranch: string
  stackAfter: string
}

export type { ProcessGroupLegBaseChange }
