import type { DeploymentStep } from 'thefactory-tools/types'

import {
  FAKE_NPM_PACKAGE_PAGE,
  FAKE_NPM_REGISTRY,
  FAKE_RELEASE_REFUSAL,
  FAKE_REMOTE_KINDS,
  FAKE_SEMVER,
  FAKE_VERSION_BUMPS,
} from './fakeDeploymentReleaseConstants'

type Bump = (typeof FAKE_VERSION_BUMPS)[number]
type Version = { major: number; minor: number; patch: number; pre?: string }

function parse(value: string): Version | undefined {
  const match = FAKE_SEMVER.exec(value.trim())
  if (!match) return undefined
  return {
    major: Number(match[1]),
    minor: Number(match[2]),
    patch: Number(match[3]),
    ...(match[4] ? { pre: match[4] } : {}),
  }
}

const isBump = (value: string): value is Bump =>
  (FAKE_VERSION_BUMPS as readonly string[]).includes(value)

const exactOf = (value: string): string => value.trim().replace(/^v/, '')

/**
 * The version a publish moves to from `current`, as the backend works it out
 * (npm's own bumps; an exact version as it is). None when it is no version. Pure.
 */
export function fakeNextVersion(current: string, input: string): string | undefined {
  const picked = input.trim()
  if (!isBump(picked)) {
    const exact = exactOf(picked)
    return parse(exact) ? exact : undefined
  }
  const v = parse(current)
  if (!v) return undefined
  switch (picked) {
    case 'major':
      return v.pre && v.minor === 0 && v.patch === 0 ? `${v.major}.0.0` : `${v.major + 1}.0.0`
    case 'minor':
      return v.pre && v.patch === 0 ? `${v.major}.${v.minor}.0` : `${v.major}.${v.minor + 1}.0`
    case 'patch':
      return v.pre ? `${v.major}.${v.minor}.${v.patch}` : `${v.major}.${v.minor}.${v.patch + 1}`
  }
}

/** A release's git tag: `v1.2.3` at the clone's root, `name@1.2.3` in a folder of it. Pure. */
export function fakeReleaseTag(name: string, version: string, folder?: string): string {
  const inFolder = folder !== undefined && folder.replace(/^\.\/?|\/+$/g, '') !== ''
  return inFolder ? `${name}@${version}` : `v${version}`
}

/** Where a published version is seen: the npm site for the public registry, else the registry's document. Pure. */
export function fakeNpmPackageUrl(
  name: string,
  version: string,
  registry: string = FAKE_NPM_REGISTRY,
): string {
  const base = registry.replace(/\/+$/, '')
  if (base === FAKE_NPM_REGISTRY) return `${FAKE_NPM_PACKAGE_PAGE}/${name}/v/${version}`
  const path = name.startsWith('@')
    ? `@${encodeURIComponent(name.slice(1))}`
    : encodeURIComponent(name)
  return `${base}/${path}/${encodeURIComponent(version)}`
}

/** Why a start's version or dry run cannot go, as the backend refuses it, or none. Pure. */
export function fakeReleaseProblem(input: {
  recipe: { steps: readonly Pick<DeploymentStep, 'id' | 'kind'>[] }
  skipStepIds?: readonly string[]
  version?: string
  dryRun?: boolean
}): string | undefined {
  const asked = input.version !== undefined || input.dryRun === true
  const steps = input.recipe.steps
  const publishAt = steps.findIndex((s) => s.kind === 'publish-npm')
  if (asked && publishAt < 0) return FAKE_RELEASE_REFUSAL.withoutPublish
  if (input.version !== undefined && fakeNextVersion('0.0.0', input.version) === undefined) {
    return FAKE_RELEASE_REFUSAL.invalid(input.version)
  }
  if (input.dryRun === true) {
    const skipped = new Set(input.skipStepIds ?? [])
    const pushing = steps
      .slice(0, publishAt)
      .find((s) => !skipped.has(s.id) && FAKE_REMOTE_KINDS.includes(s.kind))
    if (pushing) return FAKE_RELEASE_REFUSAL.dryRunPushes(pushing.id)
  }
  return undefined
}
