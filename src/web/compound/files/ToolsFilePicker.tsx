import { useState, type ReactNode } from 'react'

import {
  TOOLS_FILE_PICK_COPY,
  PROCESS_LAUNCH_COPY,
  toolsFileRefOf,
  toolsRootOfRef,
  type ToolsFileRef,
  type ToolsTreeRoot,
} from '../../../headless'
import { IconClose, IconWrench } from '../../icons'
import { Button } from '../../primitives/Button'
import FileTree from './FileTree'
import { FileTypeIcon } from './FileTypeIcon'

export type ToolsFilePickerProps = {
  label: string
  /** The file picked, as the process keeps it. */
  value: ToolsFileRef | undefined
  /** Each owner's tools to browse, the project's first. */
  roots: readonly ToolsTreeRoot[]
  onPick: (ref: ToolsFileRef | undefined) => void
  optional?: boolean
  bad?: boolean
  busy?: boolean
  /** Start with the trees open. */
  defaultOpen?: boolean
  /** Drawn at the end of the label's line, such as a switch of where the value comes from. */
  labelAside?: ReactNode
}

/**
 * A tools file to pick: the field shows the file picked and whose tools it is
 * in, and Choose opens the tools under it, one tree per owner, the project's
 * first.
 */
export default function ToolsFilePicker({
  label,
  value,
  roots,
  onPick,
  optional = false,
  bad = false,
  busy = false,
  defaultOpen = false,
  labelAside,
}: ToolsFilePickerProps) {
  const [open, setOpen] = useState(defaultOpen)
  const owner = toolsRootOfRef(value, roots)
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <div className="flex min-w-0 items-center justify-between gap-2">
        <span className="text-[12.5px] font-medium text-(--text-secondary)">
          {label}
          {optional ? (
            <small className="ml-1 font-normal text-(--text-muted)">
              {PROCESS_LAUNCH_COPY.optional}
            </small>
          ) : null}
        </span>
        {labelAside}
      </div>
      <div
        className={`flex min-w-0 items-center gap-2 rounded-md border bg-(--surface-raised) px-2.5 py-1.5 ${
          bad ? 'border-red-400' : 'border-(--border-default)'
        }`}
        aria-invalid={bad || undefined}
      >
        {value ? (
          <>
            <FileTypeIcon name={value.path} size={14} className="inline-flex shrink-0" />
            <span className="min-w-0 flex-1 truncate text-sm" title={value.path}>
              {value.path}
            </span>
            {owner ? (
              <span className="shrink-0 text-[11px] text-(--text-muted)">{owner.label}</span>
            ) : null}
            {optional ? (
              <button
                type="button"
                disabled={busy}
                aria-label={TOOLS_FILE_PICK_COPY.none}
                onClick={() => onPick(undefined)}
                className="inline-flex size-6 shrink-0 items-center justify-center rounded text-(--text-secondary) hover:bg-(--surface-hover)"
              >
                <IconClose className="size-3" />
              </button>
            ) : null}
          </>
        ) : (
          <span className="min-w-0 flex-1 truncate text-sm text-(--text-muted)">
            {TOOLS_FILE_PICK_COPY.none}
          </span>
        )}
        <Button
          size="sm"
          variant="secondary"
          disabled={busy}
          aria-expanded={open}
          onClick={() => setOpen((now) => !now)}
        >
          {open ? TOOLS_FILE_PICK_COPY.close : TOOLS_FILE_PICK_COPY.choose}
        </Button>
      </div>
      {open ? (
        <div className="mt-0.5 max-h-72 overflow-auto rounded-md border border-(--border-default) bg-(--surface-raised) p-1">
          {roots.length === 0 ? (
            <p className="px-2 py-1.5 text-[12px] text-(--text-muted)">
              {TOOLS_FILE_PICK_COPY.noTools}
            </p>
          ) : (
            roots.map((root) => (
              <div key={root.toolsProjectId} className="flex flex-col">
                <span className="flex items-center gap-1.5 px-2 pt-1.5 pb-0.5 text-[10px] font-semibold uppercase tracking-wider text-(--text-muted)">
                  <IconWrench className="size-3 shrink-0" />
                  {root.label}
                </span>
                <FileTree
                  files={root.files}
                  selectedPath={owner?.toolsProjectId === root.toolsProjectId ? value?.path : null}
                  defaultExpandedDepth={2}
                  onSelectFile={(path) => {
                    onPick(toolsFileRefOf(root, path))
                    setOpen(false)
                  }}
                />
              </div>
            ))
          )}
        </div>
      ) : null}
    </div>
  )
}
