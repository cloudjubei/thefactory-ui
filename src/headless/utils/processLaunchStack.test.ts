import type { UiStackSetting } from 'thefactory-tools/types'
import { uiStackTargetsFor } from 'thefactory-tools/utils'
import { describe, expect, it } from 'vitest'

import { processLaunchRepos } from './processLaunchForm'
import { processLaunchStack } from './processLaunchStack'

const GROUP_STACK: UiStackSetting = {
  entry: 'web',
  parts: [
    { role: 'backend', project: 'api', serve: ['serve'] },
    { role: 'web', project: 'site', serve: ['serve'] },
  ],
}
const OWN_STACK: UiStackSetting = {
  entry: 'shop',
  parts: [
    { role: 'shop', serve: ['serve'] },
    { role: 'store', project: 'api', serve: ['serve'] },
  ],
}
const GROUPS = [{ id: 'other' }, { id: 'main', serveStack: GROUP_STACK }]
const APP = { hasApp: true, appDir: 'app' }

const askedBy = (stack: UiStackSetting | undefined) =>
  processLaunchRepos({ kind: 'project', projectId: 'p1' }, stack).repos.map((repo) => repo.label)

describe('processLaunchStack', () => {
  it('serves an App project from its App alone, whatever its main group serves', () => {
    const stack = processLaunchStack({ mainGroupId: 'main', metadata: APP }, GROUPS)
    expect(stack).toEqual({ entry: 'app', parts: [{ role: 'app', projectApp: 'app' }] })
    expect(askedBy(stack)).toEqual(['Ref'])
  })

  it('gives the App part a ref: the one the form asks for names its project', () => {
    const stack = processLaunchStack({ mainGroupId: 'main', metadata: APP }, GROUPS)!
    const [repo] = processLaunchRepos({ kind: 'project', projectId: 'p1' }, stack).repos
    expect(uiStackTargetsFor(stack, [{ project: repo!.project!, ref: 'abc' }], 'p1')).toEqual([
      { role: 'app', project: 'p1', ref: 'abc' },
    ])
  })

  it('serves an App project with a stack of its own from that stack', () => {
    const stack = processLaunchStack(
      { mainGroupId: 'main', metadata: { ...APP, serveStack: OWN_STACK } },
      GROUPS,
    )
    expect(stack).toBe(OWN_STACK)
    expect(askedBy(stack)).toEqual(['Shop ref', 'Store ref'])
  })

  it('serves a project with no App and no stack of its own from its main group’s stack', () => {
    const plain = { mainGroupId: 'main', metadata: { hasApp: false, appDir: 'app' } }
    expect(processLaunchStack(plain, GROUPS)).toBe(GROUP_STACK)
    expect(processLaunchStack({ mainGroupId: 'main' }, GROUPS)).toBe(GROUP_STACK)
  })

  it('serves nothing with neither, no main group, or no project read yet', () => {
    expect(processLaunchStack({ mainGroupId: 'other', metadata: {} }, GROUPS)).toBeUndefined()
    expect(processLaunchStack({ metadata: {} }, GROUPS)).toBeUndefined()
    expect(processLaunchStack({ mainGroupId: 'main' }, undefined)).toBeUndefined()
    expect(processLaunchStack(undefined, GROUPS)).toBeUndefined()
  })
})
