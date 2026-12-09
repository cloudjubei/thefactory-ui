import { createContext } from 'react'

/**
 * Where a `NoteForAgentPopover` opens: the page's body by default, or a layer drawn above
 * everything else (report mode, over Overseer's own dialogs), so the note shows above it too.
 */
export const NoteForAgentPopoverHost = createContext<HTMLElement | null>(null)
