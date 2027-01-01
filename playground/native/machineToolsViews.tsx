import { Text, View } from 'react-native'
import { machineToolFlowView, machineToolRowView, machineToolsLead } from 'thefactory-ui/headless'
import { MachineToolsSettingsPanel } from '../../src/native/compound/settings/MachineToolsSettingsPanel'
import { MachineToolUpdateFlow } from '../../src/native/compound/settings/MachineToolUpdateFlow'
import { useNativeTheme } from '../../src/native/hooks/useNativeTheme'
import {
  MACHINE_TOOL_UPDATE_STATES,
  MACHINE_TOOLS_TAB_STATES,
  type MachineToolsTabState,
  type MachineToolUpdateState,
} from '../scenes/machineToolsFixtures'
import type { NativeView } from './views'

const noop = () => {}

function Tab({ state }: { state: MachineToolsTabState }) {
  const owner = state.owner ?? 'project'
  return (
    <View style={{ width: 390, maxWidth: '100%', padding: 16 }}>
      <MachineToolsSettingsPanel
        lead={machineToolsLead(owner)}
        rows={state.rows?.map((row) => machineToolRowView(row, state.updates?.[row.toolId], owner))}
        {...(state.loadError ? { loadError: state.loadError } : {})}
        onRetry={noop}
        onAction={noop}
      />
    </View>
  )
}

function Flow({ state }: { state: MachineToolUpdateState }) {
  const { theme } = useNativeTheme()
  const view = machineToolFlowView(state.row, state.update)
  return (
    <View style={{ width: 390, maxWidth: '100%', padding: 16, gap: 12 }}>
      <Text style={{ fontSize: 16, fontWeight: '600', color: theme.text.primary }}>
        {view.title}
      </Text>
      <MachineToolUpdateFlow view={view} onPrimary={noop} onSecondary={noop} />
    </View>
  )
}

function stateOf<T extends { id: string }>(states: readonly T[], address: URLSearchParams): T {
  return states.find(({ id }) => id === address.get('state')) ?? states[0]!
}

/**
 * The Tools tab and one update on a phone, on the same states as the web scenes.
 * `?view=machine-tools-settings&state=<a state of the web scene>`
 * `?view=machine-tool-update&state=<a step of the web scene>`
 */
export const MACHINE_TOOLS_VIEWS: NativeView[] = [
  {
    id: 'machine-tools-settings',
    title: 'Settings › Tools — Tools on this Mac',
    render: (address) => <Tab state={stateOf(MACHINE_TOOLS_TAB_STATES, address)} />,
  },
  {
    id: 'machine-tool-update',
    title: 'Settings › Tools — one update',
    render: (address) => <Flow state={stateOf(MACHINE_TOOL_UPDATE_STATES, address)} />,
  },
]
