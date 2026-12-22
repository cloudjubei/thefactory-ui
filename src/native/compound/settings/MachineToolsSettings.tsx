import {
  machineToolRowView,
  machineToolsLead,
  useMachineTools,
  useMachineToolUpdateDialog,
  type MachineToolsSettingsOwner,
} from '../../../headless'
import BottomSheet from '../../primitives/BottomSheet'
import { MachineToolsSettingsPanel } from './MachineToolsSettingsPanel'
import { MachineToolUpdateFlow } from './MachineToolUpdateFlow'

export interface MachineToolsSettingsProps {
  /** The project or the group whose tools these are. */
  owner: MachineToolsSettingsOwner
}

/**
 * Native peer of [web's `MachineToolsSettings`](../../../web/compound/settings/MachineToolsSettings.tsx):
 * the Tools tab, each update in a sheet — confirm, the update as it goes,
 * then the checks run again.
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
      <BottomSheet isOpen={!!flow} onClose={dialog.close} {...(flow ? { title: flow.title } : {})}>
        {flow ? (
          <MachineToolUpdateFlow
            view={flow}
            onPrimary={dialog.primary}
            onSecondary={dialog.close}
          />
        ) : null}
      </BottomSheet>
    </>
  )
}
