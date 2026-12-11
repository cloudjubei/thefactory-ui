import { describe, expect, it } from 'vitest'
import type {
  DeploymentPendingConfirmation,
  DeploymentRecipe,
  DeploymentRun,
} from 'thefactory-tools/types'
import {
  deploymentBumpConfirmParts,
  deploymentKnownPackageVersion,
  deploymentPackFilesSummary,
  deploymentPublishApproval,
  deploymentPublishConfirmParts,
  deploymentReleaseCard,
  deploymentReleaseInput,
  deploymentReleaseStartView,
  deploymentRestartRelease,
  deploymentStartFromVersion,
} from './deploymentNpm'
import { DEPLOYMENT_RELEASE_DEFAULT_PICK } from './deploymentConstants'
import { NPM_RECIPE, NPM_STEPS, T0, runAt } from './testUtils/deploymentFakes'

const PUSHING_RECIPE: DeploymentRecipe = {
  version: 1,
  steps: [
    { id: 'checkout', kind: 'checkout', branch: 'main' },
    { id: 'push-main', kind: 'push', branch: 'main', optional: true },
    { id: 'publish', kind: 'publish-npm', folder: 'packages/video' },
  ],
  updatedAt: T0,
}

const PLAIN_RECIPE: DeploymentRecipe = {
  version: 1,
  steps: [{ id: 'deploy', kind: 'command', command: 'npm run deploy' }],
  updatedAt: T0,
}

const SHA = 'a41c9e2f00112233445566778899aabbccddeeff'
const FILES = [
  { path: 'dist/index.js', size: 48_200 },
  { path: 'package.json', size: 1_300 },
]

const pick = (over: Partial<typeof DEPLOYMENT_RELEASE_DEFAULT_PICK>) => ({
  ...DEPLOYMENT_RELEASE_DEFAULT_PICK,
  ...over,
})

const publishedRun = (over: Partial<DeploymentRun> = {}): DeploymentRun => {
  const run = runAt(3, 'pending', { status: 'running' }, NPM_RECIPE)
  run.steps.publish!.attempts[0] = {
    ...run.steps.publish!.attempts[0]!,
    sha: SHA,
    publish: { package: 'thefactory-video', from: '0.1.0', version: '0.2.0', files: FILES },
  }
  run.release = {
    package: 'thefactory-video',
    version: '0.2.0',
    url: 'https://www.npmjs.com/package/thefactory-video/v/0.2.0',
    tag: 'thefactory-video@0.2.0',
    branch: 'main',
  }
  return { ...run, ...over }
}

describe('deploymentKnownPackageVersion', () => {
  it('reads the newest run’s release, or the version its publish moved from', () => {
    const released = { ...publishedRun(), id: 'old', createdAt: T0 }
    const dry = runAt(3, 'pending', { id: 'new', createdAt: T0 + 1000, dryRun: true }, NPM_RECIPE)
    dry.steps.publish!.attempts[0] = {
      ...dry.steps.publish!.attempts[0]!,
      publish: { package: 'thefactory-video', from: '0.2.5', version: '0.3.0', dryRun: true },
    }
    expect(deploymentKnownPackageVersion([released])).toBe('0.2.0')
    expect(deploymentKnownPackageVersion([released, dry])).toBe('0.2.5')
    expect(deploymentKnownPackageVersion([dry, released])).toBe('0.2.5')
  })

  it('skips runs that never reached a publish, and knows none without one', () => {
    const plain = runAt(0, 'running', { id: 'plain', createdAt: T0 + 5000 })
    expect(deploymentKnownPackageVersion([plain, publishedRun()])).toBe('0.2.0')
    expect(deploymentKnownPackageVersion([plain])).toBeUndefined()
    expect(deploymentKnownPackageVersion([])).toBeUndefined()
  })

  it('takes the from of a publish that never released', () => {
    const failed = runAt(2, 'failed', { status: 'failed' }, NPM_RECIPE)
    failed.steps.publish!.attempts[0] = {
      ...failed.steps.publish!.attempts[0]!,
      publish: { package: 'thefactory-video', version: '1.0.0' },
    }
    const second = {
      ...failed.steps.publish!.attempts[0]!,
      publish: { ...failed.steps.publish!.attempts[0]!.publish!, from: '0.9.1' },
    }
    expect(deploymentKnownPackageVersion([failed])).toBeUndefined()
    failed.steps.publish!.attempts.push(second)
    expect(deploymentKnownPackageVersion([failed])).toBe('0.9.1')
  })
})

describe('deploymentStartFromVersion', () => {
  const pkg = (version: string) => ({ name: 'video', version, source: 'clone' as const })

  it('takes the version the package holds now over what runs saw', () => {
    expect(deploymentStartFromVersion(pkg('0.4.0'), [publishedRun()])).toBe('0.4.0')
    expect(deploymentStartFromVersion(pkg('1.0.0-rc.1'), [])).toBe('1.0.0-rc.1')
  })

  it('guesses from the runs only while the package is not read yet', () => {
    expect(deploymentStartFromVersion(undefined, [publishedRun()])).toBe('0.2.0')
    expect(deploymentStartFromVersion(undefined, [])).toBeUndefined()
  })

  it('knows none once read with no package, or one that holds no version', () => {
    expect(deploymentStartFromVersion(null, [publishedRun()])).toBeUndefined()
    expect(deploymentStartFromVersion(pkg(''), [publishedRun()])).toBeUndefined()
  })
})

describe('deploymentReleaseStartView', () => {
  it('is absent for a recipe that publishes nothing', () => {
    expect(
      deploymentReleaseStartView(PLAIN_RECIPE, DEPLOYMENT_RELEASE_DEFAULT_PICK, []),
    ).toBeUndefined()
    expect(deploymentReleaseStartView(null, DEPLOYMENT_RELEASE_DEFAULT_PICK, [])).toBeUndefined()
  })

  it('sits on the publish step and works the next version out of the known one', () => {
    expect(deploymentReleaseStartView(NPM_RECIPE, pick({ bump: 'minor' }), [], '0.1.0')).toEqual({
      stepId: 'publish',
      bump: 'minor',
      exact: '',
      dryRun: false,
      from: '0.1.0',
      to: '0.2.0',
    })
    expect(deploymentReleaseStartView(NPM_RECIPE, pick({}), [], '1.4.0-rc.2')).toMatchObject({
      to: '1.4.0',
    })
  })

  it('shows no versions while the package’s own one is unknown, but an exact one as typed', () => {
    const view = deploymentReleaseStartView(NPM_RECIPE, pick({ bump: 'major' }), [])
    expect(view).not.toHaveProperty('from')
    expect(view).not.toHaveProperty('to')
    expect(
      deploymentReleaseStartView(NPM_RECIPE, pick({ bump: 'exact', exact: ' v2.0.0-rc.1 ' }), []),
    ).toMatchObject({ to: '2.0.0-rc.1', exact: ' v2.0.0-rc.1 ' })
  })

  it('says why an exact version cannot go: empty, or not a version', () => {
    expect(
      deploymentReleaseStartView(NPM_RECIPE, pick({ bump: 'exact', exact: '  ' }), [], '0.1.0')
        ?.problem,
    ).toBe('Type the exact version, such as 1.4.0.')
    const bad = deploymentReleaseStartView(NPM_RECIPE, pick({ bump: 'exact', exact: '1.4' }), [])
    expect(bad?.problem).toContain('"1.4" is not a version')
    expect(bad).not.toHaveProperty('to')
  })

  it('refuses a dry run that would push before its publish, unless that step is off', () => {
    const dry = pick({ dryRun: true })
    expect(deploymentReleaseStartView(PUSHING_RECIPE, dry, [])?.problem).toContain('push-main')
    expect(deploymentReleaseStartView(PUSHING_RECIPE, dry, ['push-main'])).not.toHaveProperty(
      'problem',
    )
    expect(deploymentReleaseStartView(PUSHING_RECIPE, pick({}), [])).not.toHaveProperty('problem')
  })
})

describe('deploymentReleaseInput', () => {
  it('sends the bump or the exact version, and the dry run, only for a recipe that publishes', () => {
    expect(deploymentReleaseInput(NPM_RECIPE, pick({ bump: 'minor' }))).toEqual({
      version: 'minor',
      dryRun: false,
    })
    expect(
      deploymentReleaseInput(NPM_RECIPE, pick({ bump: 'exact', exact: ' 1.0.0 ', dryRun: true })),
    ).toEqual({ version: '1.0.0', dryRun: true })
    expect(deploymentReleaseInput(PLAIN_RECIPE, pick({ bump: 'major' }))).toBeUndefined()
    expect(deploymentReleaseInput(undefined, pick({}))).toBeUndefined()
  })
})

describe('deploymentRestartRelease', () => {
  it('starts again with the run’s own version and dry run', () => {
    expect(deploymentRestartRelease({ version: '1.0.0-rc.1', dryRun: true }, NPM_RECIPE)).toEqual({
      version: '1.0.0-rc.1',
      dryRun: true,
    })
    expect(deploymentRestartRelease({ version: 'minor' }, NPM_RECIPE)).toEqual({
      version: 'minor',
      dryRun: false,
    })
  })

  it('takes the default bump for a run that picked none, on a recipe that publishes', () => {
    expect(deploymentRestartRelease({ dryRun: true }, NPM_RECIPE)).toEqual({
      version: 'patch',
      dryRun: true,
    })
    expect(deploymentRestartRelease({}, NPM_RECIPE)).toEqual({ version: 'patch', dryRun: false })
  })

  it('sends none once the recipe publishes nothing, or is not read yet', () => {
    expect(
      deploymentRestartRelease({ version: 'major', dryRun: true }, PLAIN_RECIPE),
    ).toBeUndefined()
    expect(deploymentRestartRelease({ version: 'major' }, undefined)).toBeUndefined()
  })
})

describe('deploymentPackFilesSummary', () => {
  it('counts the files and adds their sizes', () => {
    expect(deploymentPackFilesSummary(FILES)).toBe('2 files · 48.3 KB')
    expect(deploymentPackFilesSummary([{ path: 'a', size: 10 }])).toBe('1 file · 10 B')
    expect(deploymentPackFilesSummary([])).toBe('0 files · 0 B')
  })
})

const pending = (over: Partial<DeploymentPendingConfirmation>): DeploymentPendingConfirmation => ({
  stepId: 'publish',
  what: 'Publish thefactory-video@0.2.0 to npm',
  branch: 'main',
  sha: SHA,
  commits: [],
  ...over,
})

describe('deploymentPublishConfirmParts', () => {
  it('asks to publish the exact version with its tag and every file', () => {
    expect(
      deploymentPublishConfirmParts(
        pending({
          publish: { package: 'thefactory-video', from: '0.1.0', version: '0.2.0', files: FILES },
        }),
      ),
    ).toEqual({
      question: 'Publish thefactory-video@0.2.0 to npm?',
      button: 'Publish 0.2.0',
      note: 'Anyone can install it once it is published. A version can never be published twice.',
      publish: {
        tag: 'latest',
        files: [
          { path: 'dist/index.js', size: '47.1 KB' },
          { path: 'package.json', size: '1.3 KB' },
        ],
        filesSummary: '2 files · 48.3 KB',
      },
    })
  })

  it('names the next tag for a prerelease, and is absent off a publish', () => {
    expect(
      deploymentPublishConfirmParts(
        pending({
          publish: { package: '@acme/video', from: '1.0.0', version: '1.1.0-rc.1', files: [] },
        }),
      )?.publish.tag,
    ).toBe('next')
    expect(deploymentPublishConfirmParts(pending({}))).toBeUndefined()
  })
})

describe('deploymentBumpConfirmParts', () => {
  const bumps = pending({
    stepId: 'bump',
    branch: 'dev',
    bumps: [
      {
        projectId: 'thefactory-ui',
        state: 'changed',
        from: '^0.1.0',
        to: '^0.2.0',
        sha: 'b'.repeat(40),
      },
      { projectId: 'thefactory-tools', state: 'current', from: '^0.2.0' },
      {
        projectId: 'thefactory-backend',
        state: 'changed',
        from: '~0.1.3',
        to: '^0.2.0',
        sha: 'c'.repeat(40),
      },
      { projectId: 'thefactory-knowledge', state: 'linked', from: 'file:../thefactory-video' },
    ],
  })

  it('lists each project it moves, by its title, from and to', () => {
    expect(deploymentBumpConfirmParts(bumps, { 'thefactory-ui': 'Factory UI' })).toEqual({
      question: 'Move 2 projects to ^0.2.0?',
      button: 'Bump 2 projects',
      note: 'Each gets a commit on dev that moves it in package.json and its lockfile.',
      bumps: [
        { projectId: 'thefactory-ui', title: 'Factory UI', from: '^0.1.0', to: '^0.2.0' },
        {
          projectId: 'thefactory-backend',
          title: 'thefactory-backend',
          from: '~0.1.3',
          to: '^0.2.0',
        },
      ],
    })
  })

  it('speaks of one project, and is absent off a bump', () => {
    const one = pending({
      bumps: [{ projectId: 'p', state: 'changed', from: '^1.0.0', to: '^2.0.0', sha: SHA }],
    })
    expect(deploymentBumpConfirmParts(one)).toMatchObject({
      question: 'Move 1 project to ^2.0.0?',
      button: 'Bump 1 project',
    })
    expect(deploymentBumpConfirmParts(pending({}))).toBeUndefined()
    expect(deploymentBumpConfirmParts(pending({ bumps: [] }))).toBeUndefined()
  })
})

describe('deploymentPublishApproval', () => {
  const publishStep = NPM_STEPS[2]!
  const APPROVE = 'https://www.npmjs.com/auth/cli/approve-1'
  const holding = (over: { status?: 'running' | 'failed'; url?: string } = {}) => {
    const run = runAt(2, over.status ?? 'running', {}, NPM_RECIPE)
    run.steps.publish!.attempts[0] = {
      ...run.steps.publish!.attempts[0]!,
      publish: {
        package: 'thefactory-video',
        version: '0.2.0',
        ...(over.url !== undefined ? { approval: { url: over.url, askedAt: T0 } } : {}),
      },
    }
    return run
  }

  it('shows npm’s approval page while the publish waits on the person', () => {
    expect(deploymentPublishApproval(holding({ url: APPROVE }), publishStep)).toEqual({
      title: 'npm asks you to approve publishing thefactory-video@0.2.0',
      line: 'Your npm account signs in with two-factor authentication. Approve on npm’s page; the publish carries on by itself.',
      url: APPROVE,
      action: 'Approve on npm',
    })
  })

  it('shows nothing once the publish is not waiting, for another step, or with no page', () => {
    expect(deploymentPublishApproval(holding(), publishStep)).toBeUndefined()
    expect(
      deploymentPublishApproval(holding({ status: 'failed', url: APPROVE }), publishStep),
    ).toBeUndefined()
    expect(deploymentPublishApproval(holding({ url: APPROVE }), NPM_STEPS[1]!)).toBeUndefined()
    expect(deploymentPublishApproval(publishedRun(), publishStep)).toBeUndefined()
  })
})

describe('deploymentReleaseCard', () => {
  const publishStep = NPM_STEPS[2]!

  it('shows what was published: package@version, tag, link, files and commit', () => {
    expect(deploymentReleaseCard(publishedRun(), publishStep)).toEqual({
      title: 'thefactory-video@0.2.0',
      tag: 'latest',
      url: 'https://www.npmjs.com/package/thefactory-video/v/0.2.0',
      urlLabel: 'npmjs.com',
      line: '2 files · 48.3 KB · commit a41c9e2',
    })
  })

  it('links a registry of its own by its host, and leaves out what it does not know', () => {
    const run = publishedRun()
    run.release = {
      ...run.release!,
      version: '0.3.0-beta.1',
      url: 'https://npm.acme.dev/x/0.3.0-beta.1',
    }
    run.steps.publish!.attempts[0] = {
      ...run.steps.publish!.attempts[0]!,
      sha: undefined,
      publish: { package: 'thefactory-video', version: '0.3.0-beta.1' },
    }
    expect(deploymentReleaseCard(run, publishStep)).toEqual({
      title: 'thefactory-video@0.3.0-beta.1',
      tag: 'next',
      url: 'https://npm.acme.dev/x/0.3.0-beta.1',
      urlLabel: 'npm.acme.dev',
      line: '',
    })
  })

  it('says a version already there was not published again', () => {
    const run = publishedRun()
    run.release = { ...run.release!, alreadyPublished: true }
    expect(deploymentReleaseCard(run, publishStep)?.line).toBe(
      'It was on the registry already: nothing was published.',
    )
  })

  it('shows a dry run as what it would publish, without a link', () => {
    const run = runAt(3, 'pending', { status: 'succeeded', dryRun: true }, NPM_RECIPE)
    run.steps.publish!.attempts[0] = {
      ...run.steps.publish!.attempts[0]!,
      publish: {
        package: 'thefactory-video',
        from: '0.1.0',
        version: '0.1.1',
        files: FILES,
        dryRun: true,
      },
    }
    expect(deploymentReleaseCard(run, publishStep)).toEqual({
      title: 'thefactory-video@0.1.1',
      tag: 'Dry run',
      line: 'Would publish 2 files · 48.3 KB. Nothing was published.',
    })
    run.steps.publish!.attempts[0]!.publish = {
      package: 'thefactory-video',
      version: '0.1.1',
      dryRun: true,
      alreadyPublished: true,
    }
    expect(deploymentReleaseCard(run, publishStep)?.line).toBe(
      'It was on the registry already: nothing was published.',
    )
  })

  it('is absent before the publish passed and on any other step', () => {
    const waiting = runAt(2, 'waiting', { status: 'awaiting-confirmation' }, NPM_RECIPE)
    waiting.steps.publish!.attempts[0] = {
      ...waiting.steps.publish!.attempts[0]!,
      publish: { package: 'thefactory-video', version: '0.2.0', files: FILES },
    }
    expect(deploymentReleaseCard(waiting, publishStep)).toBeUndefined()
    const failedDry = runAt(2, 'failed', { status: 'failed', dryRun: true }, NPM_RECIPE)
    failedDry.steps.publish!.attempts[0]!.publish = {
      package: 'thefactory-video',
      from: '0.1.0',
      version: '0.1.1',
      dryRun: true,
    }
    expect(deploymentReleaseCard(failedDry, publishStep)).toBeUndefined()
    expect(deploymentReleaseCard(publishedRun(), NPM_STEPS[1]!)).toBeUndefined()
    const noRelease = publishedRun({ release: undefined })
    expect(deploymentReleaseCard(noRelease, publishStep)).toBeUndefined()
    const bare = publishedRun()
    bare.steps.publish!.attempts[0]!.publish = undefined
    expect(deploymentReleaseCard(bare, publishStep)).toBeUndefined()
  })
})
