import type {
  DeploymentPackFile,
  DeploymentPendingConfirmation,
  DeploymentRecipe,
  DeploymentRun,
  DeploymentStep,
} from 'thefactory-tools/types'
import {
  deploymentDistTag,
  deploymentNextVersion,
  deploymentReleaseProblem,
} from 'thefactory-tools/utils'
import {
  DEPLOYMENT_BUMP_BUTTON,
  DEPLOYMENT_BUMP_NOTE,
  DEPLOYMENT_BUMP_QUESTION,
  DEPLOYMENT_DEFAULT_DIST_TAG,
  DEPLOYMENT_EXACT_VERSION_EMPTY,
  DEPLOYMENT_PACK_FILES,
  DEPLOYMENT_PUBLISH_APPROVAL_ACTION,
  DEPLOYMENT_PUBLISH_APPROVAL_LINE,
  DEPLOYMENT_PUBLISH_APPROVAL_TITLE,
  DEPLOYMENT_PUBLISH_BUTTON,
  DEPLOYMENT_PUBLISH_NOTE,
  DEPLOYMENT_PUBLISH_QUESTION,
  DEPLOYMENT_RELEASE_ALREADY,
  DEPLOYMENT_RELEASE_AT_COMMIT,
  DEPLOYMENT_RELEASE_DRY_RUN_LINE,
  DEPLOYMENT_RELEASE_DEFAULT_PICK,
  DEPLOYMENT_RELEASE_DRY_RUN_TAG,
  DEPLOYMENT_SHORT_SHA_LENGTH,
} from './deploymentConstants'
import type {
  DeploymentBumpView,
  DeploymentPackageVersion,
  DeploymentPublishApprovalView,
  DeploymentPublishConfirmView,
  DeploymentReleaseCardView,
  DeploymentReleaseInput,
  DeploymentReleasePick,
  DeploymentReleaseStartView,
} from './deploymentTypes'
import { formatBytes } from './path'

type Recipe = Pick<DeploymentRecipe, 'steps'> | null | undefined

function publishStepOf(recipe: Recipe): DeploymentStep | undefined {
  return recipe?.steps.find((s) => s.kind === 'publish-npm')
}

function pickedVersion(pick: DeploymentReleasePick): string {
  return pick.bump === 'exact' ? pick.exact.trim() : pick.bump
}

/**
 * The version the package's package.json holds now, as the newest run that
 * reached a publish read it: what it released, else what it moved from. Pure.
 */
export function deploymentKnownPackageVersion(
  runs: readonly Pick<DeploymentRun, 'createdAt' | 'steps' | 'release'>[],
): string | undefined {
  const newest = [...runs].sort((a, b) => b.createdAt - a.createdAt)
  for (const run of newest) {
    if (run.release) return run.release.version
    const from = Object.values(run.steps)
      .flatMap((s) => s.attempts)
      .reverse()
      .find((a) => a.publish?.from)?.publish?.from
    if (from) return from
  }
  return undefined
}

/**
 * The version a start moves from: what the package holds now once read, the
 * newest run's guess only while it is not read yet. Pure.
 */
export function deploymentStartFromVersion(
  pkg: Pick<DeploymentPackageVersion, 'version'> | null | undefined,
  runs: Parameters<typeof deploymentKnownPackageVersion>[0],
): string | undefined {
  if (pkg === undefined) return deploymentKnownPackageVersion(runs)
  return pkg?.version || undefined
}

/**
 * The version and dry run on the start form's publish step: the version it
 * moves from and to when known, and why Start cannot go with this pick.
 * Absent for a recipe that publishes nothing. Pure.
 */
export function deploymentReleaseStartView(
  recipe: Recipe,
  pick: DeploymentReleasePick,
  skips: readonly string[],
  from?: string,
): DeploymentReleaseStartView | undefined {
  const step = publishStepOf(recipe)
  if (!recipe || !step) return undefined
  const version = pickedVersion(pick)
  const problem =
    pick.bump === 'exact' && !version
      ? DEPLOYMENT_EXACT_VERSION_EMPTY
      : deploymentReleaseProblem({
          recipe: { version: 1, steps: recipe.steps, updatedAt: 0 },
          skipStepIds: [...skips],
          version,
          dryRun: pick.dryRun,
        })
  const to = deploymentNextVersion(from ?? '', version)
  return {
    stepId: step.id,
    bump: pick.bump,
    exact: pick.exact,
    dryRun: pick.dryRun,
    ...(from ? { from } : {}),
    ...(to ? { to } : {}),
    ...(problem ? { problem } : {}),
  }
}

/** What a start sends of the pick: only for a recipe that publishes. Pure. */
export function deploymentReleaseInput(
  recipe: Recipe,
  pick: DeploymentReleasePick,
): DeploymentReleaseInput | undefined {
  if (!publishStepOf(recipe)) return undefined
  return { version: pickedVersion(pick), dryRun: pick.dryRun }
}

/**
 * What a start again of a run sends: that run's own version and dry run, the
 * default bump when it picked none. Only while the recipe publishes. Pure.
 */
export function deploymentRestartRelease(
  run: Pick<DeploymentRun, 'version' | 'dryRun'>,
  recipe: Recipe,
): DeploymentReleaseInput | undefined {
  if (!publishStepOf(recipe)) return undefined
  return {
    version: run.version ?? DEPLOYMENT_RELEASE_DEFAULT_PICK.bump,
    dryRun: run.dryRun === true,
  }
}

/** How many files a publish puts out and their size together. Pure. */
export function deploymentPackFilesSummary(files: readonly DeploymentPackFile[]): string {
  const size = files.reduce((sum, f) => sum + f.size, 0)
  return DEPLOYMENT_PACK_FILES(files.length, formatBytes(size) ?? '')
}

/** What the confirm of a publish asks: the exact version, its tag and the files. Pure. */
export function deploymentPublishConfirmParts(pending: DeploymentPendingConfirmation):
  | {
      question: string
      button: string
      note: string
      publish: DeploymentPublishConfirmView
    }
  | undefined {
  const plan = pending.publish
  if (!plan) return undefined
  return {
    question: DEPLOYMENT_PUBLISH_QUESTION(plan.package, plan.version),
    button: DEPLOYMENT_PUBLISH_BUTTON(plan.version),
    note: DEPLOYMENT_PUBLISH_NOTE,
    publish: {
      tag: deploymentDistTag(plan.version) ?? DEPLOYMENT_DEFAULT_DIST_TAG,
      files: plan.files.map((f) => ({ path: f.path, size: formatBytes(f.size) ?? '' })),
      filesSummary: deploymentPackFilesSummary(plan.files),
    },
  }
}

/** What the confirm of a bump asks: each project it moves, from and to. Pure. */
export function deploymentBumpConfirmParts(
  pending: DeploymentPendingConfirmation,
  titles?: Readonly<Record<string, string>>,
):
  | {
      question: string
      button: string
      note: string
      bumps: DeploymentBumpView[]
    }
  | undefined {
  const bumps: DeploymentBumpView[] = (pending.bumps ?? [])
    .filter((b) => b.state === 'changed')
    .map((b) => ({
      projectId: b.projectId,
      title: titles?.[b.projectId] ?? b.projectId,
      from: b.from ?? '',
      to: b.to ?? '',
    }))
  if (bumps.length === 0) return undefined
  return {
    question: DEPLOYMENT_BUMP_QUESTION(bumps.length, bumps[0]!.to),
    button: DEPLOYMENT_BUMP_BUTTON(bumps.length),
    note: DEPLOYMENT_BUMP_NOTE(pending.branch),
    bumps,
  }
}

function hostOf(url: string): string | undefined {
  try {
    return new URL(url).host.replace(/^www\./, '')
  } catch {
    return undefined
  }
}

/** npm's page a running publish step waits on the person to approve it on, and what to tell them. Pure. */
export function deploymentPublishApproval(
  run: Pick<DeploymentRun, 'steps'>,
  step: DeploymentStep,
): DeploymentPublishApprovalView | undefined {
  if (step.kind !== 'publish-npm') return undefined
  const state = run.steps[step.id]
  const publish = state?.attempts.at(-1)?.publish
  if (state?.status !== 'running' || !publish?.approval) return undefined
  return {
    title: DEPLOYMENT_PUBLISH_APPROVAL_TITLE(`${publish.package}@${publish.version}`),
    line: DEPLOYMENT_PUBLISH_APPROVAL_LINE,
    url: publish.approval.url,
    action: DEPLOYMENT_PUBLISH_APPROVAL_ACTION,
  }
}

/**
 * What a passed publish step put out: the package and version, its tag, where
 * to see it, its files and commit; a dry run as what it would have. Pure.
 */
export function deploymentReleaseCard(
  run: Pick<DeploymentRun, 'steps' | 'release'>,
  step: DeploymentStep,
): DeploymentReleaseCardView | undefined {
  if (step.kind !== 'publish-npm') return undefined
  const state = run.steps[step.id]
  const attempt = state?.attempts.at(-1)
  const publish = attempt?.publish
  if (state?.status !== 'passed' || !publish) return undefined
  const files = publish.files ? deploymentPackFilesSummary(publish.files) : undefined
  if (publish.dryRun) {
    return {
      title: `${publish.package}@${publish.version}`,
      tag: DEPLOYMENT_RELEASE_DRY_RUN_TAG,
      line: publish.alreadyPublished
        ? DEPLOYMENT_RELEASE_ALREADY
        : DEPLOYMENT_RELEASE_DRY_RUN_LINE(files ?? ''),
    }
  }
  const release = run.release
  if (!release) return undefined
  const urlLabel = hostOf(release.url)
  const commit = attempt.sha
    ? DEPLOYMENT_RELEASE_AT_COMMIT(attempt.sha.slice(0, DEPLOYMENT_SHORT_SHA_LENGTH))
    : undefined
  return {
    title: `${release.package}@${release.version}`,
    tag: deploymentDistTag(release.version) ?? DEPLOYMENT_DEFAULT_DIST_TAG,
    url: release.url,
    ...(urlLabel ? { urlLabel } : {}),
    line: release.alreadyPublished
      ? DEPLOYMENT_RELEASE_ALREADY
      : [files, commit].filter(Boolean).join(' · '),
  }
}
