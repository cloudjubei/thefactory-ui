import type { ProcessGroupPackagePublishState } from 'thefactory-tools/types'
import type { ProcessStatusTone } from './processView'

/** How a group run's package publish reads in a few words, by where it stands, and its tone. */
export const PROCESS_GROUP_PACKAGE_PUBLISH_STATE_VIEW: Record<
  ProcessGroupPackagePublishState,
  { label: string; tone: ProcessStatusTone }
> = {
  starting: { label: 'Starting', tone: 'queued' },
  publishing: { label: 'Publishing', tone: 'working' },
  confirming: { label: 'Confirm to publish', tone: 'on_hold' },
  published: { label: 'Published', tone: 'done' },
  failed: { label: 'Not published', tone: 'stuck' },
  skipped: { label: 'Skipped', tone: 'empty' },
}

/** What a group run's package publish says between the leg making the package and the legs waiting on it. */
export const PROCESS_GROUP_PACKAGE_PUBLISH_COPY = {
  kind: 'Publish',
  title: (packageName: string, version: string | undefined): string =>
    version ? `${packageName}@${version}` : packageName,
  waiting: (names: string, many: boolean): string => `${names} ${many ? 'wait' : 'waits'} on it`,
  bump: (from: string, version: string): string => `${from} → ${version}`,
  published: (packageName: string, version: string): string =>
    `${packageName}@${version} is on the registry.`,
  skipped: 'Carried on without publishing.',
  confirmHint: 'Confirm the version and files below — nothing reaches npm before you do.',
  openDeployment: 'Open its deployment',
} as const
