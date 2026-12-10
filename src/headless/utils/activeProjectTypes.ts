/**
 * The project shown, and the one the person had open when it dropped out of the list
 * (deleted, or listed under a new id before its rename arrived): the selection returns to
 * it once it is listed again.
 */
export type ActiveProjectSelection = {
  id: string | undefined
  missingId?: string
}
