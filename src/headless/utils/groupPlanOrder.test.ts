import { describe, expect, it } from 'vitest'
import type { ProcessGroupNewProject } from 'thefactory-tools/types'

import {
  groupPlanOrderView,
  groupPlanPublishingChoices,
  groupPlanPublishingWith,
  groupPlanRunAsPlanned,
} from './groupPlanOrder'

const leg = (id: string, projectId: string, dependsOn: string[] = []) => ({
  id,
  projectId,
  dependsOn,
})

const VIDEO: ProcessGroupNewProject = {
  projectId: 'video',
  title: 'Video',
  path: '/work/video',
  scaffoldFrom: 'tools',
  remote: 'github',
  visibility: 'private',
  license: 'Apache-2.0',
  npmAccess: 'public',
  groupId: 'factory',
}

const PRODUCT = { visibility: 'private', license: 'FSL-1.1-ALv2', npmAccess: 'none' } as const

const LIBRARY_CHIPS = [
  {
    field: 'visibility',
    label: 'Repo: Private',
    value: 'private',
    options: [
      { value: 'private', label: 'Private' },
      { value: 'public', label: 'Public' },
    ],
  },
  {
    field: 'license',
    label: 'Licence: Apache-2.0',
    value: 'Apache-2.0',
    options: [
      { value: 'Apache-2.0', label: 'Apache-2.0' },
      { value: 'FSL-1.1-ALv2', label: 'FSL-1.1-ALv2' },
      { value: 'UNLICENSED', label: 'Unlicensed' },
    ],
  },
  {
    field: 'npmAccess',
    label: 'npm: Public',
    value: 'public',
    options: [
      { value: 'public', label: 'Public' },
      { value: 'restricted', label: 'Restricted' },
      { value: 'none', label: 'Not published' },
    ],
  },
]

const NAMES = { tools: 'Tools', ui: 'UI', backend: 'Backend' }

describe('groupPlanOrderView', () => {
  it('orders the legs in steps by what each waits for, a new project marked new and named by its title', () => {
    const view = groupPlanOrderView(
      {
        legs: [
          leg('l-ui', 'ui', ['l-tools']),
          leg('l-tools', 'tools', ['l-video']),
          leg('l-video', 'video'),
        ],
        newProjects: [VIDEO],
      },
      NAMES,
    )
    expect(view?.steps).toEqual([
      [{ legId: 'l-video', projectId: 'video', projectName: 'Video', isNew: true }],
      [{ legId: 'l-tools', projectId: 'tools', projectName: 'Tools', isNew: false }],
      [{ legId: 'l-ui', projectId: 'ui', projectName: 'UI', isNew: false }],
    ])
  })

  it('puts legs that wait for nothing in the same step side by side, one chip per project', () => {
    const view = groupPlanOrderView(
      {
        legs: [
          leg('l-tools', 'tools'),
          leg('l-backend', 'backend'),
          leg('l-backend-2', 'backend'),
          leg('l-ui', 'ui', ['l-tools', 'l-backend']),
        ],
      },
      NAMES,
    )
    expect(view?.steps.map((s) => s.map((c) => c.projectId))).toEqual([
      ['tools', 'backend'],
      ['ui'],
    ])
    expect(view?.newProjects).toEqual([])
  })

  it('reads a leg after the latest leg it waits for, ignoring one the run does not have', () => {
    const view = groupPlanOrderView(
      {
        legs: [leg('a', 'tools'), leg('b', 'backend', ['a']), leg('c', 'ui', ['a', 'b', 'gone'])],
      },
      NAMES,
    )
    expect(view?.steps.map((s) => s.map((c) => c.legId))).toEqual([['a'], ['b'], ['c']])
  })

  it('still orders legs caught in a loop of waits, without hanging', () => {
    const view = groupPlanOrderView(
      { legs: [leg('a', 'tools', ['b']), leg('b', 'ui', ['a'])] },
      NAMES,
    )
    expect(
      view?.steps
        .flat()
        .map((c) => c.legId)
        .sort(),
    ).toEqual(['a', 'b'])
  })

  it('shows no order for a single leg with no new project', () => {
    expect(groupPlanOrderView({ legs: [leg('a', 'tools')] }, NAMES)).toBeUndefined()
    expect(groupPlanOrderView({ legs: [] }, NAMES)).toBeUndefined()
  })

  it('folds a new project to one line that opens to its setup and its place in the order', () => {
    const view = groupPlanOrderView(
      {
        legs: [
          leg('l-video', 'video'),
          leg('l-tools', 'tools', ['l-video']),
          leg('l-ui', 'ui', ['l-video']),
        ],
        newProjects: [VIDEO],
      },
      NAMES,
    )
    expect(view?.newProjects).toEqual([
      {
        projectId: 'video',
        title: 'Video',
        line: '/work/video · from Tools · GitHub',
        publishing: LIBRARY_CHIPS,
        editable: false,
        lines: [
          { label: 'Project', value: 'video', mono: true },
          { label: 'Title', value: 'Video' },
          { label: 'Folder', value: '/work/video', mono: true },
          { label: 'Setup from', value: 'Tools' },
          { label: 'Remote', value: 'A new GitHub repository' },
          { label: 'Order', value: 'First · Tools and UI wait for it' },
        ],
      },
    ])
  })

  it('places a new project that waits for others, with no remote, and says why creating it failed', () => {
    const view = groupPlanOrderView(
      {
        legs: [leg('l-tools', 'tools'), leg('l-video', 'video', ['l-tools'])],
        newProjects: [{ ...VIDEO, remote: 'none', error: 'git init failed' }],
      },
      NAMES,
    )
    const [project] = view!.newProjects
    expect(project.line).toBe('/work/video · from Tools · No remote')
    expect(project.lines.find((l) => l.label === 'Remote')?.value).toBe('None: only its folder')
    expect(project.lines.find((l) => l.label === 'Order')?.value).toBe('Step 2 · after Tools')
    expect(project.error).toBe('git init failed')
  })

  it('says one project waits for it in the singular, and a created project no longer shows its failure', () => {
    const view = groupPlanOrderView(
      {
        legs: [leg('l-video', 'video'), leg('l-tools', 'tools', ['l-video'])],
        newProjects: [{ ...VIDEO, createdAt: 5, error: 'old failure' }],
      },
      NAMES,
    )
    const [project] = view!.newProjects
    expect(project.lines.find((l) => l.label === 'Order')?.value).toBe('First · Tools waits for it')
    expect(project.error).toBeUndefined()
  })

  it('names a new project with no leg yet as having no place in the order', () => {
    const view = groupPlanOrderView({ legs: [leg('a', 'tools')], newProjects: [VIDEO] }, NAMES)
    expect(view?.steps).toEqual([
      [{ legId: 'a', projectId: 'tools', projectName: 'Tools', isNew: false }],
    ])
    expect(view?.newProjects[0].lines.find((l) => l.label === 'Order')?.value).toBe(
      'No leg works in it yet',
    )
  })
})

describe('a new project’s publishing on the gate', () => {
  it('shows a product’s choices as chips, editable only for the projects the gate may change', () => {
    const view = groupPlanOrderView(
      {
        legs: [leg('l-app', 'app'), leg('l-video', 'video')],
        newProjects: [VIDEO, { ...VIDEO, projectId: 'app', title: 'App', ...PRODUCT }],
      },
      NAMES,
      ['app'],
    )
    const [video, app] = view!.newProjects
    expect(video.editable).toBe(false)
    expect(app.editable).toBe(true)
    expect(app.publishing.map((c) => [c.field, c.label, c.value])).toEqual([
      ['visibility', 'Repo: Private', 'private'],
      ['license', 'Licence: FSL-1.1-ALv2', 'FSL-1.1-ALv2'],
      ['npmAccess', 'npm: Not published', 'none'],
    ])
  })

  it('never offers public npm to an unlicensed project', () => {
    const view = groupPlanOrderView(
      {
        legs: [leg('l-video', 'video')],
        newProjects: [{ ...VIDEO, license: 'UNLICENSED', npmAccess: 'restricted' }],
      },
      NAMES,
    )
    const npm = view!.newProjects[0].publishing.find((c) => c.field === 'npmAccess')!
    expect(npm.options).toEqual([
      { value: 'public', label: 'Public', disabled: true },
      { value: 'restricted', label: 'Restricted' },
      { value: 'none', label: 'Not published' },
    ])
  })

  it('changes one choice, closing public npm when the licence becomes unlicensed', () => {
    const library = { visibility: 'private', license: 'Apache-2.0', npmAccess: 'public' } as const
    expect(groupPlanPublishingWith(library, 'visibility', 'public')).toEqual({
      ...library,
      visibility: 'public',
    })
    expect(groupPlanPublishingWith(library, 'license', 'UNLICENSED')).toEqual({
      visibility: 'private',
      license: 'UNLICENSED',
      npmAccess: 'none',
    })
    expect(
      groupPlanPublishingWith({ ...PRODUCT, license: 'UNLICENSED' }, 'npmAccess', 'public'),
    ).toEqual({
      ...PRODUCT,
      license: 'UNLICENSED',
    })
    expect(groupPlanPublishingWith(PRODUCT, 'npmAccess', 'restricted')).toEqual({
      ...PRODUCT,
      npmAccess: 'restricted',
    })
  })

  it('sends only the choices that change a project the gate shows', () => {
    const shown = [VIDEO, { ...VIDEO, projectId: 'app', ...PRODUCT }]
    expect(
      groupPlanPublishingChoices(shown, {
        video: { visibility: 'public', license: 'Apache-2.0', npmAccess: 'public' },
        app: PRODUCT,
        gone: PRODUCT,
      }),
    ).toEqual([
      { projectId: 'video', visibility: 'public', license: 'Apache-2.0', npmAccess: 'public' },
    ])
    expect(groupPlanPublishingChoices(undefined, { video: PRODUCT })).toEqual([])
  })
})

describe('groupPlanRunAsPlanned', () => {
  const run = { legs: [leg('t1', 'tools'), leg('b1', 'backend')], newProjects: [VIDEO] }
  const AUDIO = { ...VIDEO, projectId: 'audio', title: 'Audio', path: '/work/audio' }

  it('shows the run as approving would start it: the projects its leg planners planned, in the order they planned', () => {
    const order = [leg('audio', 'audio'), leg('t1', 'tools', ['audio']), leg('b1', 'backend')]
    expect(groupPlanRunAsPlanned(run, { newProjects: [AUDIO], order })).toEqual({
      legs: order,
      newProjects: [VIDEO, AUDIO],
    })
  })

  it('lists planned projects on the run’s own legs when approving could not take them in', () => {
    expect(groupPlanRunAsPlanned({ legs: run.legs }, { newProjects: [AUDIO] })).toEqual({
      legs: run.legs,
      newProjects: [AUDIO],
    })
  })

  it('shows the planned projects as the person chose to publish them', () => {
    const order = [leg('audio', 'audio'), leg('t1', 'tools', ['audio'])]
    expect(
      groupPlanRunAsPlanned(
        run,
        { newProjects: [AUDIO], order },
        { audio: PRODUCT, video: PRODUCT },
      ).newProjects,
    ).toEqual([VIDEO, { ...AUDIO, ...PRODUCT }])
  })

  it('shows a project the run was given once, as the person chose to publish it, and editable', () => {
    const DONE = { ...VIDEO, projectId: 'done', title: 'Done', path: '/work/done', createdAt: 1 }
    const given = { legs: run.legs, newProjects: [VIDEO, DONE] }
    const asPlanned = groupPlanRunAsPlanned(
      given,
      { newProjects: [VIDEO, AUDIO] },
      { video: PRODUCT, done: PRODUCT },
    )
    expect(asPlanned).toEqual({
      legs: run.legs,
      newProjects: [{ ...VIDEO, ...PRODUCT }, DONE, AUDIO],
    })
    const view = groupPlanOrderView(groupPlanRunAsPlanned(given, { newProjects: [VIDEO] }), NAMES, [
      'video',
    ])
    expect(view?.newProjects.map((p) => [p.projectId, p.editable])).toEqual([
      ['video', true],
      ['done', false],
    ])
  })

  it('is the run as it is when its leg planners planned no project', () => {
    expect(groupPlanRunAsPlanned(run, {})).toEqual(run)
    expect(groupPlanRunAsPlanned(run, undefined)).toEqual(run)
  })

  it('orders a planned project ahead of the legs that need it in the strip', () => {
    const view = groupPlanOrderView(
      groupPlanRunAsPlanned(
        { legs: [leg('t1', 'tools'), leg('b1', 'backend')] },
        {
          newProjects: [AUDIO],
          order: [
            leg('audio', 'audio'),
            leg('t1', 'tools', ['audio']),
            leg('b1', 'backend', ['t1']),
          ],
        },
      ),
      NAMES,
    )
    expect(view?.steps.map((s) => s.map((c) => [c.projectName, c.isNew]))).toEqual([
      [['Audio', true]],
      [['Tools', false]],
      [['Backend', false]],
    ])
  })
})
