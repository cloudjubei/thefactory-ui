import {
  machineToolRowView,
  machineToolsLead,
  useMachineTools,
  useMachineToolUpdateDialog,
  type MachineToolsSettingsOwner,
} from '../../../headless'
import { Modal } from '../../primitives/Modal'
import { MachineToolsSettingsPanel } from './MachineToolsSettingsPanel'
import { MachineToolUpdateFlow } from './MachineToolUpdateFlow'

export interface MachineToolsSettingsProps {
  /** The project or the group whose tools these are. */
  owner: MachineToolsSettingsOwner
}

/**
 * The Tools tab of a project's or group's Settings: the tools its checks and
 * deployments need on this Mac, and each update in a dialog — confirm, then
 * the update as it goes, then the checks run again. Native peer:
 * `native/compound/settings/MachineToolsSettings`.
 */
export default function MachineToolsSettings({ owner }: MachineToolsSettingsProps) {
  const tools = useMachineTools(owner)
  const dialog = useMachineToolUpdateDialog(tools)
  const { flow } = dialog
  return (
    <>
      <MachineToolsSettingsPanel
        lead={machineToolsLead(owner.kind)}
        rows={tools.listing?.rows.map((row) =>
          machineToolRowView(row, tools.updateOf(row.toolId), owner.kind),
        )}
        {...(tools.loadError ? { loadError: tools.loadError } : {})}
        {...(tools.actionError ? { actionError: tools.actionError } : {})}
        onRetry={tools.reload}
        onAction={dialog.openTool}
      />
      <Modal isOpen={!!flow} onClose={dialog.close} title={flow?.title} size="md">
        {flow ? (
          <MachineToolUpdateFlow
            view={flow}
            onPrimary={dialog.primary}
            onSecondary={dialog.close}
          />
        ) : null}
      </Modal>
    </>
  )
}
