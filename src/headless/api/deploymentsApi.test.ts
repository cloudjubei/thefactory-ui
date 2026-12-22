import { beforeEach, describe, expect, it, vi } from 'vitest'

const client = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
  put: vi.fn(),
  delete: vi.fn(),
}))

vi.mock('./generated/client.gen', () => ({ client }))

import {
  answerDeploymentVersion,
  confirmDeploymentStep,
  getDeployment,
  getDeploymentGroupRun,
  getDeploymentPackage,
  getDeploymentRecipe,
  getDeploymentStepLog,
  listDeployments,
  listGroupDeployments,
  retryDeploymentStep,
  revealDeploymentOutput,
  saveDeploymentRecipe,
  skipDeploymentStep,
  startDeployment,
  startGroupDeployment,
  stopDeployment,
} from './deploymentsApi'

const JSON_HEADERS = { 'Content-Type': 'application/json' }

beforeEach(() => {
  for (const fn of Object.values(client)) fn.mockReset()
})

describe('the deployment reads', () => {
  it('read a recipe, a project’s runs and a group’s group runs out of their envelopes, ids encoded', async () => {
    client.get
      .mockResolvedValueOnce({ data: { recipe: null } })
      .mockResolvedValueOnce({ data: { runs: ['r'] } })
      .mockResolvedValueOnce({ data: { groupRuns: ['g'] } })
    expect(await getDeploymentRecipe('web app')).toBeNull()
    expect(await listDeployments('web app')).toEqual(['r'])
    expect(await listGroupDeployments('o s')).toEqual(['g'])
    expect(client.get.mock.calls.map(([o]) => o.url)).toEqual([
      '/api/v1/projects/web%20app/deployment-recipe',
      '/api/v1/projects/web%20app/deployments',
      '/api/v1/groups/o%20s/deployments',
    ])
  })

  it('read the package a project’s publish puts out through the generated call, null when none', async () => {
    const pkg = { name: 'video', version: '0.3.0', source: 'clone' }
    client.get.mockResolvedValueOnce({ data: { package: pkg } })
    client.get.mockResolvedValueOnce({ data: { package: null } })
    expect(await getDeploymentPackage('web app')).toEqual(pkg)
    expect(await getDeploymentPackage('docs')).toBeNull()
    expect(client.get.mock.calls.map(([o]) => [o.url, o.path, o.throwOnError])).toEqual([
      ['/api/v1/projects/{projectId}/deployment-package', { projectId: 'web app' }, true],
      ['/api/v1/projects/{projectId}/deployment-package', { projectId: 'docs' }, true],
    ])
  })

  it('read a run, a group run and a step’s log from where it asks', async () => {
    client.get.mockResolvedValue({ data: 'answer' })
    expect(await getDeployment('r/1')).toBe('answer')
    expect(await getDeploymentGroupRun('g1')).toBe('answer')
    expect(await getDeploymentStepLog('r1', 'ci dev', { attempt: 2, from: 10 })).toBe('answer')
    await getDeploymentStepLog('r1', 's')
    expect(client.get.mock.calls.map(([o]) => [o.url, o.query])).toEqual([
      ['/api/v1/deployments/r%2F1', undefined],
      ['/api/v1/deployment-group-runs/g1', undefined],
      ['/api/v1/deployments/r1/steps/ci%20dev/log', { attempt: 2, from: 10 }],
      ['/api/v1/deployments/r1/steps/s/log', {}],
    ])
  })
})

describe('answering a version ask', () => {
  it('posts the versions, or none, through the generated call', async () => {
    client.post.mockResolvedValueOnce({ data: 'run' })
    const body = {
      stepId: 'bump',
      versions: [{ label: 'App', version: '5.16.14' }],
      decidedVia: 'web' as const,
    }
    expect(await answerDeploymentVersion('r 1', body)).toBe('run')
    const [options] = client.post.mock.calls[0]!
    expect([options.url, options.path, options.body, options.throwOnError]).toEqual([
      '/api/v1/deployments/{runId}/version',
      { runId: 'r 1' },
      body,
      true,
    ])
  })
})

describe('showing a built file in Finder', () => {
  it('posts the file’s path through the generated call, its run and step in the path', async () => {
    client.post.mockResolvedValueOnce({ data: { revealed: true } })
    expect(await revealDeploymentOutput('r 1', 'test-apk', 'out/a.apk')).toEqual({ revealed: true })
    const [options] = client.post.mock.calls[0]!
    expect([options.url, options.path, options.body, options.throwOnError]).toEqual([
      '/api/v1/deployments/{runId}/steps/{stepId}/outputs/reveal',
      { runId: 'r 1', stepId: 'test-apk' },
      { path: 'out/a.apk' },
      true,
    ])
  })
})

describe('the deployment writes', () => {
  it('save a recipe’s steps with a PUT', async () => {
    client.put.mockResolvedValue({ data: 'saved' })
    expect(await saveDeploymentRecipe('p', [])).toBe('saved')
    expect(client.put).toHaveBeenCalledWith({
      url: '/api/v1/projects/p/deployment-recipe',
      body: { steps: [] },
      headers: JSON_HEADERS,
      throwOnError: true,
    })
  })

  it('post each start and decision to its route with its body', async () => {
    client.post.mockResolvedValue({ data: 'run' })
    const start = {
      skipStepIds: ['a'],
      decidedVia: 'web' as const,
      runner: 'cli' as const,
      model: 'opus',
    }
    const group = { projects: [{ projectId: 'p' }], decidedVia: 'web' as const }
    expect(await startDeployment('p', start)).toBe('run')
    expect(await startGroupDeployment('g', group)).toBe('run')
    expect(await confirmDeploymentStep('r', { stepId: 's', sha: 'abc', decidedVia: 'web' })).toBe(
      'run',
    )
    expect(await retryDeploymentStep('r', { stepId: 's', decidedVia: 'mobile' })).toBe('run')
    expect(await skipDeploymentStep('r', { stepId: 's', decidedVia: 'desktop' })).toBe('run')
    expect(await stopDeployment('r', { decidedVia: 'web' })).toBe('run')
    expect(client.post.mock.calls.map(([o]) => [o.url, o.body])).toEqual([
      ['/api/v1/projects/p/deployments', start],
      ['/api/v1/groups/g/deployments', group],
      ['/api/v1/deployments/r/confirm', { stepId: 's', sha: 'abc', decidedVia: 'web' }],
      ['/api/v1/deployments/r/retry', { stepId: 's', decidedVia: 'mobile' }],
      ['/api/v1/deployments/r/skip', { stepId: 's', decidedVia: 'desktop' }],
      ['/api/v1/deployments/r/stop', { decidedVia: 'web' }],
    ])
    expect(client.post.mock.calls.every(([o]) => o.throwOnError === true)).toBe(true)
  })
})
