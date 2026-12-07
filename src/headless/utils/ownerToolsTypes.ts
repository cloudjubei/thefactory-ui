import type { ToolsFileRef, ToolsOwner, ToolsOwnerFiles, ToolsScope } from 'thefactory-tools/types'

export type { ToolsFileRef, ToolsOwner, ToolsOwnerFiles, ToolsScope }

/** A project as the owner-tools helpers read it: a tools project names its owner in `toolsOf`. */
export type ToolsProjectLike = {
  id: string
  title?: string
  toolsOf?: ToolsOwner
  repo_url?: string
}

/** A projects group as the owner-tools helpers read it. */
export type ToolsGroupLike = {
  id: string
  projects: string[]
}

/** Where a run listed in a project's list comes from, when it is not that project's own. */
export type ProcessRunHome = {
  label: string
  /** It is the owner's tools: its chip wears the wrench. */
  tools: boolean
}

/** Which side the Tools tab shows: the owner's tools, or the agent tool runner. */
export type OwnerToolsSide = 'owner' | 'agent'

/** One owner's tools as the file picker and the Tools tab browse them. */
export type ToolsTreeRoot = {
  scope: ToolsScope
  toolsProjectId: string
  /** "Acme web Tools" / "Acme group tools". */
  label: string
  files: { relativePath: string }[]
}

/** What the tools' remote section shows. */
export type ToolsRemoteView =
  | { kind: 'entry' }
  | { kind: 'form'; url: string; error?: string }
  | { kind: 'connected'; url: string; pending: boolean }

/** What happens to the remote section. */
export type ToolsRemoteEvent =
  | { type: 'open' }
  | { type: 'cancel' }
  | { type: 'edit'; url: string }
  | { type: 'submit' }
  | { type: 'connected'; url: string }
  | { type: 'refused'; url: string; error: string }
  | { type: 'loaded'; url: string | undefined }

/** Where a script step's script comes from in the process editor. */
export type ProcessScriptSource = 'tools' | 'input'
