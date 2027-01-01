import { describe, expect, it } from 'vitest'

import {
  groupSignOffDeployTick,
  groupSignOffDeployment,
  groupSignOffDeploymentIds,
  withDeployThen,
} from './groupSignOffDeploy'
import type { GroupSignOffDeploys } from './groupSignOffDeployTypes'

const nameOf = (projectId: string) => `name:${projectId}`
const asked = { askedAt: 1, by: 'person' as const }

const leg = (legId: string, baseBranch?: string, deploy?: Record<string, unknown>) => ({
  legId,
  projectId: legId,
  title: legId,
  ...(baseBranch ? { baseBranch } : {}),
  ...(deploy ? { deploy: { legId, projectId: legId, ...asked, ...deploy } } : {}),
})

const deploys = (legs: GroupSignOffDeploys['legs'], canDeployNow = false): GroupSignOffDeploys => ({
  legs,
  canDeployNow,
})

describe('groupSignOffDeployTick', () => {
  it('names each repo with a recipe and its branch, once merged', () => {
    expect(
      groupSignOffDeployTick(deploys([leg('api', 'main'), leg('ios', 'develop')]), nameOf),
    ).toEqual({
      label: 'Deploy the latest build',
      line: 'name:api from main · name:ios from develop, once merged',
      legIds: ['api', 'ios'],
    })
  })

  it('names a repo without its branch when the branch is not known', () => {
    expect(groupSignOffDeployTick(deploys([leg('api')]), nameOf)?.line).toBe(
      'name:api, once merged',
    )
  })

  it('is not offered with no repo that has a recipe, after the merge, or for repos already asked', () => {
    expect(groupSignOffDeployTick(undefined, nameOf)).toBeUndefined()
    expect(groupSignOffDeployTick(deploys([]), nameOf)).toBeUndefined()
    expect(groupSignOffDeployTick(deploys([leg('api', 'main')], true), nameOf)).toBeUndefined()
    expect(groupSignOffDeployTick(deploys([leg('api', 'main', {})]), nameOf)).toBeUndefined()
  })
})

describe('withDeployThen', () => {
  const choices = [
    { choice: 'approve', label: 'Approve', detail: 'Opens 2 pull requests.', primary: true },
    { choice: 'reject', label: 'Reject', detail: 'Ends the work in every repo.' },
  ]

  it('says Approve then deploys once ticked, and leaves the other answers as they are', () => {
    expect(withDeployThen(choices, true)).toEqual([
      {
        ...choices[0],
        detail: 'Opens 2 pull requests. Then deploys the latest build once merged.',
      },
      choices[1],
    ])
  })

  it('changes nothing unticked', () => {
    expect(withDeployThen(choices, false)).toEqual(choices)
  })
})

describe('groupSignOffDeployment', () => {
  const withProgress = (
    legId: string,
    baseBranch: string | undefined,
    progress: GroupSignOffDeploys['legs'][number]['progress'],
  ) => ({ ...leg(legId, baseBranch, { triedAt: 2 }), ...(progress ? { progress } : {}) })

  it('shows how each repo’s deploy stands, one row each, in the order of the legs', () => {
    expect(
      groupSignOffDeployment(
        deploys([
          withProgress('api', 'main', { status: 'deployed', deploymentId: 'd-1' }),
          withProgress('ios', 'develop', { status: 'deploying', deploymentId: 'd-2' }),
          withProgress('web', 'dev', { status: 'waiting' }),
          leg('cli', 'main'),
          withProgress('docs', undefined, { status: 'failed', reason: 'No saved deployment.' }),
        ]),
        nameOf,
      ),
    ).toEqual({
      heading: 'Deployment',
      open: 'Open Deployments',
      rows: [
        { key: 'api', badge: { label: 'Deployed', tone: 'done' }, line: 'name:api from main' },
        {
          key: 'ios',
          badge: { label: 'Deploying', tone: 'working' },
          line: 'name:ios from develop',
        },
        { key: 'web', badge: { label: 'Once merged', tone: 'queued' }, line: 'name:web from dev' },
        {
          key: 'docs',
          badge: { label: 'Failed', tone: 'stuck' },
          line: 'name:docs',
          reason: 'No saved deployment.',
        },
      ],
    })
  })

  it('waits for the merge while a deploy says nothing of how it stands', () => {
    expect(
      groupSignOffDeployment(deploys([withProgress('api', 'main', undefined)]), nameOf)?.rows,
    ).toEqual([
      { key: 'api', badge: { label: 'Once merged', tone: 'queued' }, line: 'name:api from main' },
    ])
  })

  it('says a failed deploy failed with no reason when none is given', () => {
    expect(
      groupSignOffDeployment(deploys([withProgress('api', 'main', { status: 'failed' })]), nameOf)
        ?.rows,
    ).toEqual([
      { key: 'api', badge: { label: 'Failed', tone: 'stuck' }, line: 'name:api from main' },
    ])
  })

  it('names the deployment runs whose news changes the section', () => {
    expect(
      groupSignOffDeploymentIds(
        deploys([
          withProgress('api', 'main', { status: 'deploying', deploymentId: 'd-1' }),
          withProgress('ios', 'main', { status: 'waiting' }),
          leg('web', 'main'),
        ]),
      ),
    ).toEqual(['d-1'])
    expect(groupSignOffDeploymentIds(undefined)).toEqual([])
  })

  it('is absent when no deploy was asked for', () => {
    expect(groupSignOffDeployment(undefined, nameOf)).toBeUndefined()
    expect(groupSignOffDeployment(deploys([leg('api', 'main')]), nameOf)).toBeUndefined()
  })
})
