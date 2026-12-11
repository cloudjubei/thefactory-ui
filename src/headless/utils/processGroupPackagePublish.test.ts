import { describe, expect, it } from 'vitest'
import type {
  ProcessGroupLeg,
  ProcessGroupPackagePublish,
  ProcessGroupRun,
} from 'thefactory-tools/types'
import { processGroupPackagePublishView } from './processGroupPackagePublish'
import { processGroupLegRows, processGroupLiveState } from './processGroupView'

const publish = (over: Partial<ProcessGroupPackagePublish> = {}): ProcessGroupPackagePublish => ({
  packageName: 'thefactory-video',
  from: '0.1.0',
  bump: 'patch',
  version: '0.1.1',
  waiting: [{ legId: 'tools', projectId: 'thefactory-tools', spec: '^0.1.0' }],
  state: 'publishing',
  waitReason: 'Waits for thefactory-video@0.1.1 to be published.',
  deploymentRunId: 'dep-1',
  decidedAt: 1,
  updatedAt: 1,
  ...over,
})

const leg = (id: string, over: Partial<ProcessGroupLeg> = {}): ProcessGroupLeg => ({
  id,
  projectId: `thefactory-${id}`,
  storyId: `s-${id}`,
  title: id,
  dependsOn: [],
  status: 'blocked',
  ...over,
})

const group = (
  made: ProcessGroupPackagePublish,
  extra: ProcessGroupLeg[] = [],
): ProcessGroupRun => ({
  id: 'g1',
  groupId: 'factory',
  title: 'Video',
  status: 'running',
  legs: [
    leg('video', {
      runId: 'r1',
      status: made.state === 'failed' ? 'package-publish-failed' : 'package-publishing',
      packagePublish: made,
    }),
    leg('tools', { dependsOn: ['video'] }),
    ...extra,
  ],
  startedAt: 0,
  updatedAt: 0,
})

describe('processGroupPackagePublishView', () => {
  it('names the package, its version, its bump, the legs waiting and its deployment', () => {
    const g = group(publish())
    expect(processGroupPackagePublishView(g, g.legs[0]!)).toEqual({
      legId: 'video',
      projectId: 'thefactory-video',
      kind: 'Publish',
      title: 'thefactory-video@0.1.1',
      label: 'Publishing',
      tone: 'working',
      bump: '0.1.0 → 0.1.1',
      waiting: 'thefactory-tools waits on it',
      deploymentRunId: 'dep-1',
      confirming: false,
    })
  })

  it('asks for the confirm while its deployment waits on the person', () => {
    const g = group(publish({ state: 'confirming' }))
    expect(processGroupPackagePublishView(g, g.legs[0]!)).toMatchObject({
      label: 'Confirm to publish',
      tone: 'on_hold',
      confirming: true,
    })
  })

  it('says what stopped it short, without a version when no bump meets the specs', () => {
    const made = publish({
      state: 'failed',
      problem: { kind: 'no-version', message: 'No bump meets ^3.0.0.' },
    })
    delete made.bump
    delete made.version
    delete made.deploymentRunId
    const g = group(made, [leg('web', { dependsOn: ['video'] })])
    made.waiting.push({ legId: 'web', projectId: 'thefactory-web', spec: '^3.0.0' })
    const view = processGroupPackagePublishView(g, g.legs[0]!)!
    expect(view).toMatchObject({
      title: 'thefactory-video',
      label: 'Not published',
      tone: 'stuck',
      waiting: 'thefactory-tools and thefactory-web wait on it',
      problem: 'No bump meets ^3.0.0.',
    })
    expect(view).not.toHaveProperty('bump')
    expect(view).not.toHaveProperty('deploymentRunId')
  })

  it('says what was published, or that the run carried on without it', () => {
    const published = group(publish({ state: 'published', published: '0.1.1' }))
    expect(processGroupPackagePublishView(published, published.legs[0]!)).toMatchObject({
      label: 'Published',
      done: 'thefactory-video@0.1.1 is on the registry.',
    })
    const skipped = group(publish({ state: 'skipped', skipped: { by: 'person', at: 2 } }))
    expect(processGroupPackagePublishView(skipped, skipped.legs[0]!)).toMatchObject({
      label: 'Skipped',
      done: 'Carried on without publishing.',
    })
  })

  it('has none for a leg that publishes nothing', () => {
    const g = group(publish())
    expect(processGroupPackagePublishView(g, g.legs[1]!)).toBeUndefined()
  })
})

describe('the group run’s legs while a package is published', () => {
  it('shows the publish on the leg making it, and its wait on the leg held for it', () => {
    const rows = processGroupLegRows(group(publish())).flat()
    expect(rows[0]).toMatchObject({
      label: 'Merged · publishing',
      tone: 'working',
      packagePublish: { title: 'thefactory-video@0.1.1' },
    })
    expect(rows[1]).toMatchObject({
      waitsFor: 'Waits for thefactory-video@0.1.1 to be published.',
    })
  })

  it('reads a publish stopped short as stuck on the leg', () => {
    const rows = processGroupLegRows(
      group(publish({ state: 'failed', problem: { kind: 'declined', message: 'Stopped.' } })),
    ).flat()
    expect(rows[0]).toMatchObject({ label: 'Merged · not published', tone: 'stuck' })
  })

  it('needs the person while a publish waits for their confirm, and runs while it publishes', () => {
    expect(processGroupLiveState(group(publish({ state: 'confirming' })))).toBe('needs-you')
    expect(processGroupLiveState(group(publish()))).toBe('running')
  })
})
