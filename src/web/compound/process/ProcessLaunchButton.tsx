import { useCallback, useState, type ReactNode } from 'react'
import type { WorkScope } from 'thefactory-tools/types'

import {
  PROCESS_LAUNCH_COPY,
  useLaunchableProcesses,
  useProcessLaunchStart,
  type LaunchModelChipSlot,
} from '../../../headless'
import Spinner from '../../primitives/Spinner'
import Tooltip from '../../primitives/Tooltip'
import { IconPlay } from '../../icons'
import OverflowMenu from '../OverflowMenu'
import ProcessLaunchDock from '../chat/ProcessLaunchDock'

/** What a page needs to offer Start a run: the person's agent and the app's model chip. */
export type ProcessLaunchOffer = {
  chatRunner: 'api' | 'cli'
  agent?: Record<string, unknown>
  renderModelChip?: (picked: LaunchModelChipSlot) => ReactNode
}

export type ProcessLaunchButtonProps = ProcessLaunchOffer & {
  /** Where the runs start: a project, or a group. */
  scope: WorkScope
  /** Open the run once it is started, where it belongs. */
  onStarted: (runId: string, scope: WorkScope) => void
}

const BUTTON_CLASS =
  'grid h-7 w-7 shrink-0 place-items-center rounded-md border border-(--border-default) bg-(--surface-raised) text-(--text-secondary) hover:border-(--border-strong) hover:text-(--text-primary)'

/**
 * Start a run of a process that starts from a form, where the page is — a
 * project or a group: one button for one process, a menu for several, then
 * the launch card. Start run closes the card at once and the button spins
 * until the run opens; a refused launch opens the card again with its form as
 * it was and why.
 */
export default function ProcessLaunchButton({
  scope,
  chatRunner,
  agent,
  renderModelChip,
  onStarted,
}: ProcessLaunchButtonProps) {
  const launchable = useLaunchableProcesses(scope)
  const { pending, start, dismiss } = useProcessLaunchStart(scope)
  const [picked, setPicked] = useState<string | undefined>()
  const starting = pending !== undefined && pending.error === undefined
  const shown = picked ?? (pending?.error !== undefined ? pending.processId : undefined)

  const close = useCallback(() => {
    setPicked(undefined)
    dismiss()
  }, [dismiss])
  const onLaunch = useCallback(
    async (metadata: Record<string, unknown>) => {
      if (!shown) return
      setPicked(undefined)
      const flight = start(shown, metadata)
      flight.then(
        (run) => onStarted(run.id, run.scope),
        () => undefined,
      )
      await flight
    },
    [shown, start, onStarted],
  )
  const pick = useCallback(
    (processId: string) => {
      dismiss()
      setPicked(processId)
    },
    [dismiss],
  )

  if (launchable.length === 0) return null
  return (
    <>
      {starting ? (
        <Tooltip
          placement="bottom"
          content={<span className="text-xs">{PROCESS_LAUNCH_COPY.starting}</span>}
        >
          <span role="status" aria-label={PROCESS_LAUNCH_COPY.starting} className={BUTTON_CLASS}>
            <Spinner size={14} />
          </span>
        </Tooltip>
      ) : launchable.length === 1 ? (
        <Tooltip
          placement="bottom"
          content={<span className="text-xs">{PROCESS_LAUNCH_COPY.ask}</span>}
        >
          <button
            type="button"
            aria-label={PROCESS_LAUNCH_COPY.ask}
            onClick={() => pick(launchable[0]!.id)}
            className={BUTTON_CLASS}
          >
            <IconPlay className="h-4 w-4" />
          </button>
        </Tooltip>
      ) : (
        <OverflowMenu
          label={PROCESS_LAUNCH_COPY.ask}
          icon={<IconPlay className="h-4 w-4" />}
          items={launchable.map((definition) => ({
            key: definition.id,
            label: definition.name,
            icon: <IconPlay className="size-4" />,
            onSelect: () => pick(definition.id),
          }))}
        />
      )}
      {shown ? (
        <ProcessLaunchDock
          isOpen
          scope={scope}
          processId={shown}
          {...(pending?.error !== undefined && pending.processId === shown
            ? { refused: pending.error }
            : {})}
          chatRunner={chatRunner}
          {...(agent ? { agent } : {})}
          onLaunch={onLaunch}
          onClose={close}
          {...(renderModelChip ? { renderModelChip } : {})}
        />
      ) : null}
    </>
  )
}
