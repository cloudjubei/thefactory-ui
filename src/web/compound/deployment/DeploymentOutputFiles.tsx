import {
  DEPLOYMENT_SHOW_IN_FINDER,
  type DeploymentOutputFileView,
  type DeploymentRevealState,
} from '../../../headless'
import { IconFile, IconFolder } from '../../icons'

export type DeploymentOutputFilesProps = {
  files: DeploymentOutputFileView[]
  /** Show a file in Finder on the host Mac, selected. */
  onReveal: (file: DeploymentOutputFileView) => void
  /** Whether a file was shown, or why it could not be. */
  revealOf: (file: DeploymentOutputFileView) => DeploymentRevealState | undefined
}

/**
 * What a build step built, one line per file: its name as a link and a
 * folder button, both showing it in Finder; its size; and, under it, why the
 * host could not show it.
 */
export default function DeploymentOutputFiles({
  files,
  onReveal,
  revealOf,
}: DeploymentOutputFilesProps) {
  if (files.length === 0) return null
  return (
    <div className="mt-1 flex flex-col gap-1">
      {files.map((file) => {
        const state = revealOf(file)
        const shown = state !== undefined && 'shown' in state
        const reveal = (e: { stopPropagation: () => void }) => {
          e.stopPropagation()
          onReveal(file)
        }
        return (
          <div key={file.path} className="flex flex-col gap-0.5">
            <div className="flex min-w-0 items-center gap-2">
              <IconFile className="h-3.5 w-3.5 shrink-0 text-(--text-muted)" />
              <button
                type="button"
                title={file.path}
                onClick={reveal}
                className="min-w-0 truncate text-left text-xs text-(--accent-primary) hover:underline"
              >
                {file.name}
              </button>
              <span className="shrink-0 text-[11.5px] text-(--text-muted) tabular-nums">
                {file.size}
              </span>
              <button
                type="button"
                aria-label={DEPLOYMENT_SHOW_IN_FINDER}
                title={DEPLOYMENT_SHOW_IN_FINDER}
                aria-pressed={shown}
                onClick={reveal}
                className={`ml-auto inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border hover:bg-(--surface-base) ${shown ? 'border-(--accent-primary)' : 'border-(--border-default)'}`}
              >
                <IconFolder className="h-3.5 w-3.5" />
              </button>
            </div>
            {state && 'error' in state ? (
              <span className="pl-5.5 text-[11.5px] text-(--status-stuck-soft-fg)">
                {state.error}
              </span>
            ) : null}
          </div>
        )
      })}
    </div>
  )
}
