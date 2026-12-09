import { describe, expect, it } from 'vitest'
import type { DeploymentStep } from 'thefactory-tools/types'

import {
  fakeNextVersion,
  fakeNpmPackageUrl,
  fakeReleaseProblem,
  fakeReleaseTag,
} from './fakeDeploymentReleaseUtils'

describe('fakeNextVersion', () => {
  it('bumps the part asked for and zeroes the ones after it', () => {
    expect(fakeNextVersion('0.1.0', 'patch')).toBe('0.1.1')
    expect(fakeNextVersion('0.1.3', 'minor')).toBe('0.2.0')
    expect(fakeNextVersion('0.1.3', 'major')).toBe('1.0.0')
  })

  it('releases a prerelease with the bump that reaches it', () => {
    expect(fakeNextVersion('1.2.3-beta.1', 'patch')).toBe('1.2.3')
    expect(fakeNextVersion('1.2.0-rc.1', 'minor')).toBe('1.2.0')
    expect(fakeNextVersion('1.2.3-rc.1', 'minor')).toBe('1.3.0')
    expect(fakeNextVersion('2.0.0-rc.1', 'major')).toBe('2.0.0')
    expect(fakeNextVersion('2.1.0-rc.1', 'major')).toBe('3.0.0')
  })

  it('takes an exact version as it is, without a leading v, and none for words or a bad current', () => {
    expect(fakeNextVersion('0.1.0', ' v1.4.0 ')).toBe('1.4.0')
    expect(fakeNextVersion('0.1.0', 'soon')).toBeUndefined()
    expect(fakeNextVersion('nope', 'patch')).toBeUndefined()
  })
})

describe('fakeReleaseTag', () => {
  it('tags a root package vX and one in a folder name@X', () => {
    expect(fakeReleaseTag('pkg', '1.0.0')).toBe('v1.0.0')
    expect(fakeReleaseTag('pkg', '1.0.0', './')).toBe('v1.0.0')
    expect(fakeReleaseTag('pkg', '1.0.0', 'packages/pkg/')).toBe('pkg@1.0.0')
  })
})

describe('fakeNpmPackageUrl', () => {
  it('links the npm site for the public registry, the registry document otherwise', () => {
    expect(fakeNpmPackageUrl('thefactory-video', '0.2.0')).toBe(
      'https://www.npmjs.com/package/thefactory-video/v/0.2.0',
    )
    expect(fakeNpmPackageUrl('@scope/pkg', '1.0.0+b', 'https://npm.example.com/')).toBe(
      'https://npm.example.com/@scope%2Fpkg/1.0.0%2Bb',
    )
  })
})

describe('fakeReleaseProblem', () => {
  const step = (id: string, kind: DeploymentStep['kind']) => ({ id, kind }) as DeploymentStep
  const publishing = { steps: [step('push', 'push'), step('publish', 'publish-npm')] }

  it('lets a start without a version or dry run go, whatever the recipe', () => {
    expect(fakeReleaseProblem({ recipe: { steps: [step('push', 'push')] } })).toBeUndefined()
  })

  it('refuses a version or dry run on a recipe that does not publish', () => {
    expect(fakeReleaseProblem({ recipe: { steps: [] }, version: 'patch' })).toBe(
      'A version and a dry run only go with a deployment that has a publish-npm step.',
    )
    expect(fakeReleaseProblem({ recipe: { steps: [] }, dryRun: true })).toBeDefined()
  })

  it('refuses a version that is neither a bump nor exact', () => {
    expect(fakeReleaseProblem({ recipe: publishing, version: 'soon' })).toBe(
      '"soon" is not a version: pick patch, minor, major or an exact version such as 1.4.0.',
    )
    expect(fakeReleaseProblem({ recipe: publishing, version: 'v2.0.0' })).toBeUndefined()
  })

  it('refuses a dry run that would change a remote before the publish, unless that step is skipped', () => {
    expect(fakeReleaseProblem({ recipe: publishing, dryRun: true })).toBe(
      'A dry run publishes nothing, but push would change a remote before the publish step: run it for real or skip that step.',
    )
    expect(
      fakeReleaseProblem({ recipe: publishing, dryRun: true, skipStepIds: ['push'] }),
    ).toBeUndefined()
  })
})
