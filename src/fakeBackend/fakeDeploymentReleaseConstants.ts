import type { DeploymentStepKind } from 'thefactory-tools/types'

/** The public npm registry, and the site a version published there is seen on. */
export const FAKE_NPM_REGISTRY = 'https://registry.npmjs.org'
export const FAKE_NPM_PACKAGE_PAGE = 'https://www.npmjs.com/package'

/** The bumps a start may pick; anything else is an exact version. */
export const FAKE_VERSION_BUMPS = ['patch', 'minor', 'major'] as const

export const FAKE_SEMVER =
  /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?(?:\+[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/

/** The step kinds that change a remote, which a dry run may not run before its publish. */
export const FAKE_REMOTE_KINDS: readonly DeploymentStepKind[] = ['push', 'merge']

/** The backend's refusals of a start's version or dry run, word for word. */
export const FAKE_RELEASE_REFUSAL = {
  withoutPublish: 'A version and a dry run only go with a deployment that has a publish-npm step.',
  invalid: (value: string): string =>
    `"${value}" is not a version: pick patch, minor, major or an exact version such as 1.4.0.`,
  dryRunPushes: (stepId: string): string =>
    `A dry run publishes nothing, but ${stepId} would change a remote before the publish step: run it for real or skip that step.`,
} as const
