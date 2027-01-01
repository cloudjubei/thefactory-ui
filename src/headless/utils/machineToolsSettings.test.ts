import { describe, expect, it } from 'vitest'
import type { MachineToolRow, MachineToolsListing, MachineToolUpdate } from 'thefactory-tools/types'
import {
  machineToolFlowView,
  machineToolRowView,
  machineToolsLead,
  pendingMachineToolUpdate,
  withMachineToolUpdate,
} from './machineToolsSettings'

const xcode: MachineToolRow = {
  toolId: 'xcode',
  name: 'Xcode',
  why: 'Builds and uploads to App Store Connect',
  usedBy: ['cotterly-ios'],
  have: '26.2',
  needed: '27',
  state: 'required-by-store',
  requiredBy: 'Apple',
  requiredFrom: 'April 2027',
  updateKind: 'app-store',
}

const runtime: MachineToolRow = {
  toolId: 'iosSimulatorRuntime',
  name: 'iOS Simulator runtime',
  why: 'Runs tests and recordings on a simulator',
  usedBy: ['cotterly-ios'],
  have: '26.2',
  needed: '27',
  state: 'comes-with',
  comesWith: 'Xcode',
}

const platform: MachineToolRow = {
  toolId: 'androidSdkPlatform',
  name: 'Android SDK platform',
  why: 'Builds the APKs',
  usedBy: ['cotterly-android'],
  have: '34',
  needed: '35',
  state: 'out-of-date',
  updateKind: 'command',
}

const update = (over: Partial<MachineToolUpdate> = {}): MachineToolUpdate => ({
  id: 'u1',
  toolId: 'xcode',
  name: 'Xcode',
  owner: { kind: 'project', projectId: 'cotterly-ios' },
  projectIds: ['cotterly-ios'],
  kind: 'app-store',
  from: '26.2',
  to: '27',
  storeUrl: 'macappstore://x',
  storeName: 'App Store',
  status: 'waiting-for-you',
  askedBy: 'person',
  startedAt: 1,
  updatedAt: 1,
  ...over,
})

describe('machineToolRowView', () => {
  it('shows a store-required tool with have → needed, who requires it, and its update button', () => {
    expect(machineToolRowView(xcode, undefined, 'project')).toEqual({
      toolId: 'xcode',
      name: 'Xcode',
      why: 'Builds and uploads to App Store Connect',
      version: '26.2 → 27',
      chip: { label: 'Required by Apple', tone: 'on_hold' },
      actionLabel: 'Update Xcode',
    })
  })

  it('shows a tool that comes with another without a button', () => {
    expect(machineToolRowView(runtime, undefined, 'project')).toMatchObject({
      version: '26.2 → 27',
      chip: { label: 'Comes with Xcode', tone: 'on_hold' },
    })
    expect(machineToolRowView(runtime, undefined, 'project').actionLabel).toBeUndefined()
  })

  it('shows just what this Mac has when it is up to date', () => {
    const view = machineToolRowView(
      { ...xcode, state: 'up-to-date', needed: undefined, updateKind: undefined },
      undefined,
      'project',
    )
    expect(view).toMatchObject({ version: '26.2', chip: { label: 'Up to date', tone: 'done' } })
    expect(view.actionLabel).toBeUndefined()
  })

  it('offers to install a missing tool, and what to do when it cannot', () => {
    expect(
      machineToolRowView(
        { ...platform, have: undefined, state: 'not-installed' },
        undefined,
        'project',
      ),
    ).toMatchObject({
      version: 'needs 35',
      chip: { label: 'Not installed', tone: 'stuck' },
      actionLabel: 'Install platform',
    })
    const jdk = machineToolRowView(
      {
        toolId: 'jdk',
        name: 'JDK',
        why: 'Runs Gradle',
        usedBy: ['a'],
        state: 'not-installed',
        hint: 'Install Android Studio.',
      },
      undefined,
      'project',
    )
    expect(jdk).toMatchObject({ version: '—', hint: 'Install Android Studio.' })
    expect(jdk.actionLabel).toBeUndefined()
  })

  it('shows an out-of-date platform with its update button', () => {
    expect(machineToolRowView(platform, undefined, 'project')).toMatchObject({
      chip: { label: 'Out of date', tone: 'on_hold' },
      actionLabel: 'Update platform',
    })
  })

  it('names the projects that use it on a group’s tab', () => {
    expect(machineToolRowView({ ...xcode, usedBy: ['a', 'b'] }, undefined, 'group').usedBy).toBe(
      'Used by a, b',
    )
    expect(machineToolRowView(xcode, undefined, 'project').usedBy).toBeUndefined()
  })

  it('shows an update going in its chip, with a button to look at it', () => {
    expect(machineToolRowView(xcode, update(), 'project')).toMatchObject({
      chip: { label: 'Waiting for you', tone: 'running' },
      actionLabel: 'Open',
    })
    expect(
      machineToolRowView(
        platform,
        update({ toolId: 'androidSdkPlatform', kind: 'command', status: 'updating', percent: 42 }),
        'project',
      ).chip,
    ).toEqual({
      label: 'Updating 42%',
      tone: 'running',
    })
    expect(machineToolRowView(xcode, update({ status: 'checking' }), 'project').chip).toEqual({
      label: 'Checking',
      tone: 'running',
    })
  })

  it('shows a failed update until it is tried again', () => {
    expect(
      machineToolRowView(xcode, update({ status: 'failed', error: 'x' }), 'project'),
    ).toMatchObject({
      chip: { label: 'Update failed', tone: 'stuck' },
      actionLabel: 'Update Xcode',
    })
  })

  it('goes back to the tool’s own state once its update is done', () => {
    expect(machineToolRowView(xcode, update({ status: 'done' }), 'project').chip.label).toBe(
      'Required by Apple',
    )
  })
})

describe('machineToolFlowView', () => {
  it('confirms an App Store hand-off: what happens, the person presses Update, runs wait', () => {
    expect(machineToolFlowView(xcode, undefined)).toEqual({
      step: 'confirm',
      title: 'Update Xcode 26.2 → 27',
      lines: [
        'The App Store opens on this Mac. Press Update there.',
        'Overseer never asks for your Apple ID or password.',
        'Runs and deployments that need Xcode wait until it finishes.',
        'The checks run again after.',
      ],
      checks: [],
      primaryLabel: 'Open the App Store',
      secondaryLabel: 'Cancel',
    })
  })

  it('confirms a command update with the command it runs', () => {
    const command = '/sdk/cmdline-tools/latest/bin/sdkmanager --install "platforms;android-35"'
    expect(machineToolFlowView({ ...platform, command }, undefined)).toMatchObject({
      command,
      step: 'confirm',
      title: 'Update Android SDK platform 34 → 35',
      lines: [
        'Overseer runs this on this Mac.',
        'Runs and deployments that need Android SDK platform wait until it finishes.',
        'The checks run again after.',
      ],
      primaryLabel: 'Install',
    })
  })

  it('shows the download against the free disk on a command update', () => {
    const view = machineToolFlowView(
      { ...platform, downloadBytes: 65_878_410, freeBytes: 120 * 1024 ** 3 },
      undefined,
    )
    expect(view.disk).toBe('Download 62.8 MB · 120 GB free on this Mac')
    expect(view.diskShort).toBeUndefined()
    expect(view.primaryDisabled).toBeUndefined()
  })

  it('shows only the free disk when the size is not known, and nothing when neither is', () => {
    expect(machineToolFlowView({ ...platform, freeBytes: 1024 ** 3 }, undefined).disk).toBe(
      '1 GB free on this Mac',
    )
    expect(machineToolFlowView(platform, undefined).disk).toBeUndefined()
    expect(machineToolFlowView({ ...platform, downloadBytes: 1024 }, undefined).disk).toBe(
      'Download 1 KB',
    )
  })

  it('holds the update while the disk is too small, saying how much more to free', () => {
    const short = {
      ...platform,
      downloadBytes: 100 * 1024 ** 2,
      freeBytes: 50 * 1024 ** 2,
      spaceShortBytes: 250 * 1024 ** 2,
    }
    expect(machineToolFlowView(short, undefined)).toMatchObject({
      step: 'confirm',
      disk: 'Download 100 MB · 50 MB free on this Mac',
      diskShort: 'Free 250 MB more on this Mac to install it.',
      primaryLabel: 'Install',
      primaryDisabled: true,
    })
    expect(
      machineToolFlowView(short, update({ kind: 'command', status: 'failed', error: 'x' })),
    ).toMatchObject({
      step: 'failed',
      diskShort: 'Free 250 MB more on this Mac to install it.',
      primaryDisabled: true,
    })
  })

  it('shows no disk on an App Store hand-off', () => {
    const view = machineToolFlowView({ ...xcode, freeBytes: 1 }, undefined)
    expect(view.disk).toBeUndefined()
    expect(view.primaryDisabled).toBeUndefined()
  })

  it('waits for the person in the App Store, offering to open it again', () => {
    expect(machineToolFlowView(xcode, update())).toEqual({
      step: 'waiting',
      title: 'Update Xcode 26.2 → 27',
      chip: { label: 'Waiting for you', tone: 'running' },
      status: 'Press Update in the App Store',
      lines: ['Overseer watches for Xcode 27 and carries on by itself. You can close this.'],
      checks: [],
      primaryLabel: 'Open the App Store again',
      secondaryLabel: 'Close',
    })
  })

  it('shows a command update’s progress', () => {
    expect(
      machineToolFlowView(
        platform,
        update({
          toolId: 'androidSdkPlatform',
          name: 'Android SDK platform',
          kind: 'command',
          from: '34',
          to: '35',
          command: 'sdkmanager --install "platforms;android-35"',
          status: 'updating',
          percent: 42,
          lastLine: 'Downloading',
        }),
      ),
    ).toMatchObject({
      step: 'updating',
      status: 'Installing Android SDK platform 35',
      command: 'sdkmanager --install "platforms;android-35"',
      percent: 42,
      lastLine: 'Downloading',
      secondaryLabel: 'Close',
    })
  })

  it('says what was found while the checks run again', () => {
    expect(machineToolFlowView(xcode, update({ status: 'checking', found: '27.0' }))).toMatchObject(
      {
        step: 'checking',
        chip: { label: 'Checking', tone: 'running' },
        status: 'Xcode 27.0 found. Running the checks again…',
      },
    )
  })

  it('is done with the checks that ran again', () => {
    const done = update({
      status: 'done',
      found: '27.0',
      checks: [
        {
          projectId: 'cotterly-ios',
          check: 'build',
          label: 'Build',
          status: 'passed',
          summary: 'ok',
        },
        {
          projectId: 'cotterly-ios',
          check: 'test',
          label: 'Unit tests',
          status: 'failed',
          summary: '2 failed',
        },
      ],
    })
    expect(machineToolFlowView({ ...xcode, state: 'up-to-date', have: '27.0' }, done)).toEqual({
      step: 'done',
      title: 'Update Xcode 26.2 → 27',
      chip: { label: 'Done', tone: 'done' },
      status: 'Xcode 27.0 is installed',
      lines: ['cotterly-ios checks ran again:'],
      checks: [
        { label: 'Build', passed: true, summary: 'ok' },
        { label: 'Unit tests', passed: false, summary: '2 failed' },
      ],
      secondaryLabel: 'Close',
    })
  })

  it('is done saying when no checks ran, or why they could not', () => {
    expect(
      machineToolFlowView(xcode, update({ status: 'done', found: '27.0', checks: [] })).lines,
    ).toEqual(['No checks use it, so none ran again.'])
    expect(
      machineToolFlowView(
        xcode,
        update({ status: 'done', found: '27.0', checks: [], error: 'no checkout' }),
      ).lines,
    ).toEqual(['The checks could not run again: no checkout'])
  })

  it('fails with why, offering to try again', () => {
    expect(
      machineToolFlowView(
        platform,
        update({ kind: 'command', status: 'failed', error: 'licence not accepted' }),
      ),
    ).toMatchObject({
      step: 'failed',
      chip: { label: 'Failed', tone: 'stuck' },
      lines: ['licence not accepted'],
      primaryLabel: 'Try again',
      secondaryLabel: 'Close',
    })
  })
})

describe('pendingMachineToolUpdate', () => {
  it('stands in for an update the person just started, at the step it starts at', () => {
    expect(pendingMachineToolUpdate(xcode, { kind: 'group', groupId: 'g' }, 5)).toEqual({
      id: 'pending:xcode',
      toolId: 'xcode',
      name: 'Xcode',
      owner: { kind: 'group', groupId: 'g' },
      projectIds: ['cotterly-ios'],
      kind: 'app-store',
      from: '26.2',
      to: '27',
      status: 'waiting-for-you',
      askedBy: 'person',
      startedAt: 5,
      updatedAt: 5,
    })
    expect(pendingMachineToolUpdate(platform, { kind: 'project', projectId: 'a' }, 5).status).toBe(
      'updating',
    )
  })
})

describe('withMachineToolUpdate', () => {
  const listing: MachineToolsListing = {
    owner: { kind: 'project', projectId: 'cotterly-ios' },
    rows: [xcode],
    updates: [update({ id: 'old', status: 'failed' })],
    probedAt: 1,
  }

  it("puts an update in place of its tool's, for a tool the listing shows", () => {
    const next = withMachineToolUpdate(listing, update({ id: 'new' }))
    expect(next.updates.map((u) => u.id)).toEqual(['new'])
  })

  it('leaves the listing alone for a tool it does not show', () => {
    expect(withMachineToolUpdate(listing, update({ toolId: 'jdk' }))).toBe(listing)
  })
})

describe('machineToolsLead', () => {
  it('says whose checks and deployments', () => {
    expect(machineToolsLead('project')).toBe(
      "What this project's checks and deployments need, and what this Mac has.",
    )
    expect(machineToolsLead('group')).toBe(
      "What this group's projects need for their checks and deployments, and what this Mac has.",
    )
  })
})
