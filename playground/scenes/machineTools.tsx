import type { ReactNode } from 'react'
import { machineToolFlowView, machineToolRowView, machineToolsLead } from 'thefactory-ui/headless'
import { MachineToolsSettingsPanel, MachineToolUpdateFlow } from 'thefactory-ui/web'
import type { Scene } from '../showcase/types'
import {
  MACHINE_TOOL_UPDATE_STATES,
  MACHINE_TOOLS_TAB_STATES,
  type MachineToolsTabState,
  type MachineToolUpdateState,
} from './machineToolsFixtures'

const noop = () => {}

function Tab({ state }: { state: MachineToolsTabState }): ReactNode {
  const owner = state.owner ?? 'project'
  return (
    <div className="max-w-[880px] bg-(--surface-base) p-4">
      <MachineToolsSettingsPanel
        lead={machineToolsLead(owner)}
        rows={state.rows?.map((row) => machineToolRowView(row, state.updates?.[row.toolId], owner))}
        {...(state.loadError ? { loadError: state.loadError } : {})}
        onRetry={noop}
        onAction={noop}
      />
    </div>
  )
}

function Flow({ state }: { state: MachineToolUpdateState }): ReactNode {
  const view = machineToolFlowView(state.row, state.update)
  return (
    <div className="max-w-[640px] bg-(--surface-base) p-4">
      <div className="flex flex-col gap-3 rounded-xl border border-(--border-subtle) bg-(--surface-raised) p-5">
        <h2 className="m-0 text-base font-semibold text-(--text-primary)">{view.title}</h2>
        <MachineToolUpdateFlow view={view} onPrimary={noop} onSecondary={noop} />
      </div>
    </div>
  )
}

/**
 * Settings › Tools (design A): what a project's or group's checks and
 * deployments need on this Mac, and each update step by step.
 *
 * Web, no login:
 * - /?scene=machine-tools-settings&state=required-by-apple|up-to-date|not-installed|group|updating|checking|failed|loading|load-failed|empty
 * - /?scene=machine-tool-update&state=confirm-app-store|confirm-command|confirm-disk-short|waiting|updating|checking|done|done-no-checks|failed
 *
 * Native, on the same states: ?view=machine-tools-settings&state=… and ?view=machine-tool-update&state=…
 */
export const MACHINE_TOOLS_SCENES: Scene[] = [
  {
    id: 'machine-tools-settings',
    title: 'Settings › Tools — Tools on this Mac',
    component: 'MachineToolsSettingsPanel',
    group: 'Settings',
    description:
      'A project’s (or group’s) Tools tab: one row per tool its checks and deployments need — why, the version this Mac has against the one needed, a state chip (Up to date, Out of date, Required by <store>, Comes with <tool>, Not installed) and an Update button on rows that can update. Xcode updates through its App Store page; an Android platform installs with sdkmanager; a JDK only says what to do.',
    states: MACHINE_TOOLS_TAB_STATES.map((state) => ({
      id: state.id,
      title: state.title,
      description: state.description,
      render: () => <Tab state={state} />,
    })),
  },
  {
    id: 'machine-tool-update',
    title: 'Settings › Tools — one update',
    component: 'MachineToolUpdateFlow',
    group: 'Settings',
    description:
      'What one click on Update does (the person’s decision 12-22: App Store hand-off). 1 Confirm what will happen — an sdkmanager install shows its download against the free disk and is held when the disk is too small; runs needing the tool wait while it updates. 2 Waiting for you in the App Store, with Open the App Store again (or an sdkmanager install’s progress). 3 Done: the new version found and the checks that ran again. Overseer never handles an Apple ID or password and never accepts a licence for the person.',
    states: MACHINE_TOOL_UPDATE_STATES.map((state) => ({
      id: state.id,
      title: state.title,
      description: state.description,
      render: () => <Flow state={state} />,
    })),
  },
]
