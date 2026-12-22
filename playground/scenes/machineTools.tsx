import type { ReactNode } from 'react'
import type { MachineToolRow, MachineToolUpdate } from 'thefactory-tools/types'
import {
  MACHINE_TOOLS_SETTINGS,
  machineToolFlowView,
  machineToolRowView,
  machineToolsLead,
} from 'thefactory-ui/headless'
import { MachineToolsSettingsPanel, MachineToolUpdateFlow } from 'thefactory-ui/web'
import type { Scene } from '../showcase/types'
import {
  JDK_NOT_INSTALLED,
  JDK_UP_TO_DATE,
  PLATFORM_COMMAND,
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
} from './machineToolsFixtures'

const noop = () => {}

type Owner = 'project' | 'group'

function Tab({
  rows,
  updates = {},
  owner = 'project',
  loadError,
  actionError,
}: {
  rows: MachineToolRow[] | undefined
  updates?: Record<string, MachineToolUpdate>
  owner?: Owner
  loadError?: string
  actionError?: string
}): ReactNode {
  return (
    <div className="max-w-[880px] bg-(--surface-base) p-4">
      <MachineToolsSettingsPanel
        lead={machineToolsLead(owner)}
        rows={rows?.map((row) => machineToolRowView(row, updates[row.toolId], owner))}
        {...(loadError ? { loadError } : {})}
        {...(actionError ? { actionError } : {})}
        onRetry={noop}
        onAction={noop}
      />
    </div>
  )
}

function Flow({ row, update }: { row: MachineToolRow; update?: MachineToolUpdate }): ReactNode {
  const view = machineToolFlowView(row, update)
  return (
    <div className="max-w-[640px] bg-(--surface-base) p-4">
      <div className="flex flex-col gap-3 rounded-xl border border-(--border-subtle) bg-(--surface-raised) p-5">
        <h2 className="m-0 text-base font-semibold text-(--text-primary)">{view.title}</h2>
        <MachineToolUpdateFlow view={view} onPrimary={noop} onSecondary={noop} />
      </div>
    </div>
  )
}

const ALL_STATES: MachineToolRow[] = [
  XCODE_REQUIRED,
  RUNTIME_COMES_WITH,
  PLATFORM_OUT_OF_DATE,
  JDK_UP_TO_DATE,
]

/**
 * Settings › Tools (design A): what a project's or group's checks and
 * deployments need on this Mac, and each update step by step.
 *
 * Web, no login:
 * - /?scene=machine-tools-settings&state=required-by-apple|up-to-date|not-installed|group|updating|checking|failed|loading|load-failed|empty
 * - /?scene=machine-tool-update&state=confirm-app-store|confirm-command|waiting|updating|checking|done|done-no-checks|failed
 *
 * Native: ?view=machine-tools-settings&state=… and ?view=machine-tool-update&state=…
 */
export const MACHINE_TOOLS_SCENES: Scene[] = [
  {
    id: 'machine-tools-settings',
    title: 'Settings › Tools — Tools on this Mac',
    component: 'MachineToolsSettingsPanel',
    group: 'Settings',
    description:
      'A project’s (or group’s) Tools tab: one row per tool its checks and deployments need — why, the version this Mac has against the one needed, a state chip (Up to date, Out of date, Required by <store>, Comes with <tool>, Not installed) and an Update button on rows that can update. Xcode updates through its App Store page; an Android platform installs with sdkmanager; a JDK only says what to do.',
    states: [
      {
        id: 'required-by-apple',
        title: 'Required by Apple',
        description:
          'Apple’s ITMS-90725 warning in the last upload asked for Xcode 27 from April 2027: Xcode is “Required by Apple” with Update Xcode, its simulator runtime “Comes with Xcode”, an Android platform is out of date, the JDK is fine.',
        render: () => <Tab rows={ALL_STATES} />,
      },
      {
        id: 'up-to-date',
        title: 'Everything up to date',
        description: 'Just what this Mac has; no buttons.',
        render: () => (
          <Tab rows={[XCODE_UP_TO_DATE, RUNTIME_UP_TO_DATE, PLATFORM_UP_TO_DATE, JDK_UP_TO_DATE]} />
        ),
      },
      {
        id: 'not-installed',
        title: 'Not installed',
        description:
          'Xcode installs from the App Store; the Android platform the build compiles against installs with sdkmanager; a missing JDK says what to do instead of a button.',
        render: () => (
          <Tab rows={[XCODE_NOT_INSTALLED, PLATFORM_NOT_INSTALLED, JDK_NOT_INSTALLED]} />
        ),
      },
      {
        id: 'group',
        title: 'On a group',
        description:
          'Every member project’s tools on one list, each with the projects that use it.',
        render: () => <Tab owner="group" rows={ALL_STATES} />,
      },
      {
        id: 'updating',
        title: 'Updates going',
        description:
          'An update going shows on its row: Waiting for you (App Store), Updating with how far, Checking while the checks run again. Open shows its dialog.',
        render: () => (
          <Tab
            rows={[XCODE_REQUIRED, RUNTIME_COMES_WITH, PLATFORM_OUT_OF_DATE, JDK_UP_TO_DATE]}
            updates={{ xcode: XCODE_WAITING, androidSdkPlatform: PLATFORM_UPDATING }}
          />
        ),
      },
      {
        id: 'checking',
        title: 'Checks running again',
        description: 'The new Xcode was found; the checks that use it run again.',
        render: () => (
          <Tab rows={[XCODE_REQUIRED, RUNTIME_COMES_WITH]} updates={{ xcode: XCODE_CHECKING }} />
        ),
      },
      {
        id: 'failed',
        title: 'Update failed',
        description: 'The row says so until it is tried again from its button.',
        render: () => (
          <Tab rows={[PLATFORM_OUT_OF_DATE]} updates={{ androidSdkPlatform: PLATFORM_FAILED }} />
        ),
      },
      {
        id: 'loading',
        title: 'Checking this Mac',
        description: 'Before the probes answer.',
        render: () => <Tab rows={undefined} />,
      },
      {
        id: 'load-failed',
        title: 'Could not read',
        description: 'With Try again.',
        render: () => <Tab rows={undefined} loadError={MACHINE_TOOLS_SETTINGS.loadFailed} />,
      },
      {
        id: 'empty',
        title: 'Nothing needed',
        description: 'A project whose checks and deployments need no tool Overseer checks.',
        render: () => <Tab rows={[]} />,
      },
    ],
  },
  {
    id: 'machine-tool-update',
    title: 'Settings › Tools — one update',
    component: 'MachineToolUpdateFlow',
    group: 'Settings',
    description:
      'What one click on Update does (the person’s decision 12-22: App Store hand-off). 1 Confirm what will happen — runs needing the tool wait while it updates. 2 Waiting for you in the App Store, with Open the App Store again (or an sdkmanager install’s progress). 3 Done: the new version found and the checks that ran again. Overseer never handles an Apple ID or password and never accepts a licence for the person.',
    states: [
      {
        id: 'confirm-app-store',
        title: '1 · Confirm (App Store)',
        description: 'Cancel / Open the App Store.',
        render: () => <Flow row={XCODE_REQUIRED} />,
      },
      {
        id: 'confirm-command',
        title: '1 · Confirm (sdkmanager)',
        description: `The exact command: ${PLATFORM_COMMAND}`,
        render: () => <Flow row={PLATFORM_OUT_OF_DATE} />,
      },
      {
        id: 'waiting',
        title: '2 · Waiting for you',
        description: 'The App Store page is open; Overseer watches for the new version.',
        render: () => <Flow row={XCODE_REQUIRED} update={XCODE_WAITING} />,
      },
      {
        id: 'updating',
        title: '2 · Installing',
        description: 'An sdkmanager install with how far it is and its last line.',
        render: () => <Flow row={PLATFORM_OUT_OF_DATE} update={PLATFORM_UPDATING} />,
      },
      {
        id: 'checking',
        title: '2 · Checks running again',
        description: 'Xcode 27.0 found.',
        render: () => <Flow row={XCODE_REQUIRED} update={XCODE_CHECKING} />,
      },
      {
        id: 'done',
        title: '3 · Done',
        description: 'The new version and the checks that ran again with their result.',
        render: () => <Flow row={XCODE_UP_TO_DATE} update={XCODE_DONE} />,
      },
      {
        id: 'done-no-checks',
        title: '3 · Done, no checks',
        description: 'No check of the project uses the tool.',
        render: () => <Flow row={XCODE_UP_TO_DATE} update={XCODE_DONE_NO_CHECKS} />,
      },
      {
        id: 'failed',
        title: 'Failed',
        description: 'Why, with Try again.',
        render: () => <Flow row={PLATFORM_OUT_OF_DATE} update={PLATFORM_FAILED} />,
      },
    ],
  },
]
