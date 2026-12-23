import type { CliImageBuild, CliImageRow } from './cliImageViewTypes'

/** What the add-credential form offers for the chosen CLI's sandbox image. */
export type CliSignInInstallView =
  | { kind: 'ready' }
  | { kind: 'missing'; message: string; action: 'install' }
  | { kind: 'building'; update: CliImageBuild }
  | { kind: 'failed'; message: string; action: 'install' }
  | { kind: 'unknown'; message: string; action: 'install' }

function cliImageIsPresent(row: CliImageRow): boolean {
  return Boolean(row.installed) || row.state === 'up-to-date' || row.state === 'update-available'
}

/**
 * Whether sign-in can start for this CLI, or the person must install its
 * image first. Docker missing is unknown: the form says so and still lets
 * the person try Install. A timeout is a row whose state is `unknown`.
 * A failed rebuild that left the installed image in place still signs in.
 * Pure.
 */
export function cliSignInInstallView(opts: {
  cliName: string
  row: CliImageRow | undefined
  docker: 'ok' | 'missing'
}): CliSignInInstallView {
  if (opts.docker !== 'ok') {
    return {
      kind: 'unknown',
      message: `Whether ${opts.cliName} is installed is unknown.`,
      action: 'install',
    }
  }
  const row = opts.row
  if (!row) {
    return {
      kind: 'unknown',
      message: `Whether ${opts.cliName} is installed is unknown.`,
      action: 'install',
    }
  }
  if (row.state === 'updating' && row.update?.status === 'building') {
    return { kind: 'building', update: row.update }
  }
  if (cliImageIsPresent(row)) return { kind: 'ready' }
  if (row.update?.status === 'failed') {
    return {
      kind: 'failed',
      message: row.update.error?.trim() || 'The image build failed.',
      action: 'install',
    }
  }
  if (row.state === 'not-built') {
    return {
      kind: 'missing',
      message: `${opts.cliName} is not installed. Install it before signing in.`,
      action: 'install',
    }
  }
  if (row.state === 'unknown') {
    return {
      kind: 'unknown',
      message: `Whether ${opts.cliName} is installed is unknown.`,
      action: 'install',
    }
  }
  return { kind: 'ready' }
}
