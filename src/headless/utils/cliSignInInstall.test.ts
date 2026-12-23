import { describe, expect, it } from 'vitest'

import type { CliImageRow } from './cliImageViewTypes'
import { cliSignInInstallView } from './cliSignInInstall'

const built: CliImageRow = {
  cli: 'claude-code',
  image: 'fake/claude-code',
  installed: '1.0.0',
  latest: '1.1.0',
  state: 'update-available',
}

const missing: CliImageRow = {
  cli: 'antigravity',
  image: 'fake/antigravity',
  latest: '1.0.0',
  state: 'not-built',
  detail: 'This sandbox image has not been built on this host yet.',
}

const building: CliImageRow = {
  ...missing,
  state: 'updating',
  update: {
    updateId: 'u-agy',
    cli: 'antigravity',
    targetVersion: '1.0.0',
    status: 'building',
    phase: 'building',
    startedAt: '2026-12-21T00:00:00.000Z',
    logTail: 'Building antigravity 1.0.0\n',
  },
}

const failed: CliImageRow = {
  ...missing,
  update: {
    updateId: 'u-agy',
    cli: 'antigravity',
    targetVersion: '1.0.0',
    status: 'failed',
    phase: 'verifying',
    startedAt: '2026-12-21T00:00:00.000Z',
    finishedAt: '2026-12-21T00:01:00.000Z',
    logTail: 'Building antigravity 1.0.0\n',
    error: 'The new image did not report version 1.0.0.',
  },
}

const timeout: CliImageRow = {
  cli: 'antigravity',
  image: 'fake/antigravity',
  state: 'unknown',
  detail: 'Docker did not answer in time.',
}

const dockerMiss: CliImageRow = {
  cli: 'antigravity',
  image: '',
  state: 'unknown',
  detail: 'Docker is not reachable — start Docker to read or update the CLI images.',
}

const failedRebuild: CliImageRow = {
  ...built,
  update: {
    updateId: 'u-claude',
    cli: 'claude-code',
    targetVersion: '1.1.0',
    status: 'failed',
    phase: 'verifying',
    startedAt: '2026-12-21T00:00:00.000Z',
    finishedAt: '2026-12-21T00:01:00.000Z',
    logTail: 'Building claude-code 1.1.0\n',
    error: 'The new image did not report version 1.1.0.',
  },
}

describe('cliSignInInstallView', () => {
  it('offers sign-in when the image is present', () => {
    expect(cliSignInInstallView({ cliName: 'Claude Code', row: built, docker: 'ok' })).toEqual({
      kind: 'ready',
    })
  })

  it('asks to install when the image is missing', () => {
    expect(cliSignInInstallView({ cliName: 'Antigravity', row: missing, docker: 'ok' })).toEqual({
      kind: 'missing',
      message: 'Antigravity is not installed. Install it before signing in.',
      action: 'install',
    })
  })

  it('shows the build while the image is installing', () => {
    expect(cliSignInInstallView({ cliName: 'Antigravity', row: building, docker: 'ok' })).toEqual({
      kind: 'building',
      update: building.update,
    })
  })

  it('offers sign-in once a missing image has been built', () => {
    expect(
      cliSignInInstallView({
        cliName: 'Antigravity',
        row: { ...missing, state: 'up-to-date', installed: '1.0.0' },
        docker: 'ok',
      }),
    ).toEqual({ kind: 'ready' })
  })

  it('shows a failed build and offers Install again', () => {
    expect(cliSignInInstallView({ cliName: 'Antigravity', row: failed, docker: 'ok' })).toEqual({
      kind: 'failed',
      message: 'The new image did not report version 1.0.0.',
      action: 'install',
    })
  })

  it('offers sign-in when a rebuild failed and the installed image is still present', () => {
    expect(
      cliSignInInstallView({ cliName: 'Claude Code', row: failedRebuild, docker: 'ok' }),
    ).toEqual({ kind: 'ready' })
  })

  it('says the state is unknown when Docker timed out and still offers Install', () => {
    expect(cliSignInInstallView({ cliName: 'Antigravity', row: timeout, docker: 'ok' })).toEqual({
      kind: 'unknown',
      message: 'Whether Antigravity is installed is unknown.',
      action: 'install',
    })
  })

  it('says the state is unknown when Docker does not answer and still offers Install', () => {
    expect(
      cliSignInInstallView({ cliName: 'Antigravity', row: dockerMiss, docker: 'missing' }),
    ).toEqual({
      kind: 'unknown',
      message: 'Whether Antigravity is installed is unknown.',
      action: 'install',
    })
  })
})
