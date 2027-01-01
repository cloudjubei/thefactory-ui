import { useAppRunStrip } from '../../headless/hooks/useAppRunStrip'
import AppRunStripView from './AppRunStripView'
import { localStorageAdapter } from './storage/localStorageAdapter'

export type AppRunStripProps = {
  projectId: string
  /** Open the full run: its technical details, and an ask that needs more than buttons. */
  onOpenRun: (runId: string) => void
}

/**
 * The progress strip above a project's app: the run that waits for the person, works or ended last, live.
 * Overseer draws it over the app rather than the app itself, so every
 * template has it and no app can answer a permission for the person. Nothing
 * shows without such a run.
 */
export default function AppRunStrip({ projectId, onOpenRun }: AppRunStripProps) {
  const strip = useAppRunStrip(projectId, localStorageAdapter, onOpenRun)
  const { view } = strip
  if (!view) return null
  return (
    <AppRunStripView
      key={view.runId}
      view={view}
      open={strip.open}
      onOpenChange={strip.setOpen}
      onPress={strip.press}
      onReply={strip.reply}
      onStop={strip.stop}
      onDismiss={strip.dismiss}
      onDetails={() => onOpenRun(view.runId)}
      {...(strip.error ? { error: strip.error } : {})}
    />
  )
}
