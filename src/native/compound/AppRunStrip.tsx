import type { SyncKVStorage } from '../../headless/hooks/useStorageBackedState'
import { useAppRunStrip } from '../../headless/hooks/useAppRunStrip'
import AppRunStripView from './AppRunStripView'

export type AppRunStripProps = {
  projectId: string
  /** Open the full run: its technical details, and an ask that needs more than buttons. */
  onOpenRun: (runId: string) => void
  /** Where the device keeps which finished run was put away: the app's MMKV adapter. */
  storage: SyncKVStorage
}

/**
 * Native peer of the web `AppRunStrip`: the progress strip above a project's
 * app for the run that waits for the person, works or ended last, live. Overseer draws it over the app rather
 * than the app itself, so no app can answer a permission for the person.
 */
export default function AppRunStrip({ projectId, onOpenRun, storage }: AppRunStripProps) {
  const strip = useAppRunStrip(projectId, storage, onOpenRun)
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
