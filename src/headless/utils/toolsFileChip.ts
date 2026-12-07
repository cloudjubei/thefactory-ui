import type { ToolsFileRef, ToolsFileResolution } from 'thefactory-tools/types'
import { isToolsFileRef, isToolsFileResolution } from 'thefactory-tools/validations'

import type { ProcessRunHome, ToolsTreeRoot } from './ownerToolsTypes'
import { TOOLS_FILE_CHIP_COMMIT_LENGTH, TOOLS_SCOPE_LABEL } from './toolsFileChipConstants'
import type { ToolsFileChipView } from './toolsFileChipTypes'

/**
 * A repo's patch as a tools file chip: the file a run read it from, at its
 * commit, else the file a launch names, by its owner's name from `roots`;
 * `undefined` when the patch is not from a tools file. Pure.
 */
export function patchToolsChipOf(
  entry: { patchTools?: unknown; patchFrom?: unknown },
  roots: readonly Pick<ToolsTreeRoot, 'scope' | 'toolsProjectId' | 'label'>[] = [],
): ToolsFileChipView | undefined {
  if (isToolsFileResolution(entry.patchFrom)) return readChip(entry.patchFrom)
  if (!isToolsFileRef(entry.patchTools)) return undefined
  return namedChip(entry.patchTools, roots)
}

function readChip(from: ToolsFileResolution): ToolsFileChipView {
  return {
    path: from.path,
    scope: from.scope,
    toolsProjectId: from.toolsProjectId,
    commit: from.commit.slice(0, TOOLS_FILE_CHIP_COMMIT_LENGTH),
  }
}

function namedChip(
  ref: ToolsFileRef,
  roots: readonly Pick<ToolsTreeRoot, 'scope' | 'toolsProjectId' | 'label'>[],
): ToolsFileChipView {
  const root = roots.find((one) => one.scope === ref.tools)
  return {
    path: ref.path,
    scope: ref.tools,
    ...(root ? { toolsProjectId: root.toolsProjectId, ownerLabel: root.label } : {}),
  }
}

/**
 * Whose tools a chip names: the name it came with, else its tools project's
 * name when that project is known as tools, else its scope. Pure.
 */
export function toolsFileChipOwner(
  chip: ToolsFileChipView,
  project: ProcessRunHome | undefined,
): string {
  return chip.ownerLabel ?? (project?.tools ? project.label : TOOLS_SCOPE_LABEL[chip.scope])
}
