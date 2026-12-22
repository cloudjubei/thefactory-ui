import { Text, View } from 'react-native'
import type { MachineToolRow, MachineToolUpdate } from 'thefactory-tools/types'
import {
  MACHINE_TOOLS_SETTINGS,
  machineToolFlowView,
  machineToolRowView,
  machineToolsLead,
} from 'thefactory-ui/headless'
import { MachineToolsSettingsPanel } from '../../src/native/compound/settings/MachineToolsSettingsPanel'
import { MachineToolUpdateFlow } from '../../src/native/compound/settings/MachineToolUpdateFlow'
import {
  JDK_NOT_INSTALLED,
  JDK_UP_TO_DATE,
  PLATFORM_FAILED,
  PLATFORM_NOT_INSTALLED,
  PLATFORM_OUT_OF_DATE,
  PLATFORM_UP_TO_DATE,
  PLATFORM_UPDATING,
  RUNTIME_COMES_WITH,
  RUNTIME_UP_TO_DATE,
  XCODE_CHECKING,
  XCODE_DONE,
  XCODE_DONE_NO_CHECKS,
  XCODE_NOT_INSTALLED,
  XCODE_REQUIRED,
  XCODE_UP_TO_DATE,
  XCODE_WAITING,
} from '../scenes/machineToolsFixtures'
import type { NativeView } from './views'

const noop = () => {}

const ALL_STATES = [XCODE_REQUIRED, RUNTIME_COMES_WITH, PLATFORM_OUT_OF_DATE, JDK_UP_TO_DATE]

function tab(
  rows: MachineToolRow[] | undefined,
  updates: Record<string, MachineToolUpdate> = {},
  owner: 'project' | 'group' = 'project',
  loadError?: string,
) {
  return (
    <View style={{ width: 390, maxWidth: '100%', padding: 16 }}>
      <MachineToolsSettingsPanel
        lead={machineToolsLead(owner)}
        rows={rows?.map((row) => machineToolRowView(row, updates[row.toolId], owner))}
        {...(loadError ? { loadError } : {})}
        onRetry={noop}
        onAction={noop}
      />
    </View>
  )
}

function flow(row: MachineToolRow, update?: MachineToolUpdate) {
  const view = machineToolFlowView(row, update)
  return (
    <View style={{ width: 390, maxWidth: '100%', padding: 16, gap: 12 }}>
      <Text style={{ fontSize: 16, fontWeight: '600' }}>{view.title}</Text>
      <MachineToolUpdateFlow view={view} onPrimary={noop} onSecondary={noop} />
    </View>
  )
}

/**
 * The Tools tab and one update on a phone, the same states as the web scenes.
 * `?view=machine-tools-settings&state=required-by-apple|up-to-date|not-installed|group|updating|checking|failed|loading|load-failed|empty`
 * `?view=machine-tool-update&state=confirm-app-store|confirm-command|waiting|updating|checking|done|done-no-checks|failed`
 */
export const MACHINE_TOOLS_VIEWS: NativeView[] = [
  {
    id: 'machine-tools-settings',
    title: 'Settings › Tools — Tools on this Mac',
    render: (address) => {
      switch (address.get('state') ?? 'required-by-apple') {
        case 'up-to-date':
          return tab([XCODE_UP_TO_DATE, RUNTIME_UP_TO_DATE, PLATFORM_UP_TO_DATE, JDK_UP_TO_DATE])
        case 'not-installed':
          return tab([XCODE_NOT_INSTALLED, PLATFORM_NOT_INSTALLED, JDK_NOT_INSTALLED])
        case 'group':
          return tab(ALL_STATES, {}, 'group')
        case 'updating':
          return tab(ALL_STATES, { xcode: XCODE_WAITING, androidSdkPlatform: PLATFORM_UPDATING })
        case 'checking':
          return tab([XCODE_REQUIRED, RUNTIME_COMES_WITH], { xcode: XCODE_CHECKING })
        case 'failed':
          return tab([PLATFORM_OUT_OF_DATE], { androidSdkPlatform: PLATFORM_FAILED })
        case 'loading':
          return tab(undefined)
        case 'load-failed':
          return tab(undefined, {}, 'project', MACHINE_TOOLS_SETTINGS.loadFailed)
        case 'empty':
          return tab([])
        default:
          return tab(ALL_STATES)
      }
    },
  },
  {
    id: 'machine-tool-update',
    title: 'Settings › Tools — one update',
    render: (address) => {
      switch (address.get('state') ?? 'confirm-app-store') {
        case 'confirm-command':
          return flow(PLATFORM_OUT_OF_DATE)
        case 'waiting':
          return flow(XCODE_REQUIRED, XCODE_WAITING)
        case 'updating':
          return flow(PLATFORM_OUT_OF_DATE, PLATFORM_UPDATING)
        case 'checking':
          return flow(XCODE_REQUIRED, XCODE_CHECKING)
        case 'done':
          return flow(XCODE_UP_TO_DATE, XCODE_DONE)
        case 'done-no-checks':
          return flow(XCODE_UP_TO_DATE, XCODE_DONE_NO_CHECKS)
        case 'failed':
          return flow(PLATFORM_OUT_OF_DATE, PLATFORM_FAILED)
        default:
          return flow(XCODE_REQUIRED)
      }
    },
  },
]
