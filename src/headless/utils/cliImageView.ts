import {
  CLI_IMAGE_BUILD_STARTING,
  CLI_IMAGE_BUILD_STEPS,
  CLI_IMAGE_BUILD_UPDATING,
  CLI_IMAGE_LOG_VISIBLE_LINES,
  CLI_IMAGE_PENDING_UPDATE_PREFIX,
  CLI_IMAGE_STALE_MS,
} from './cliImageViewConstants'
import type {
  CliImageBuild,
  CliImageBuildAction,
  CliImageBuildPhase,
  CliImageBuildStepView,
  CliImageChip,
  CliImageRow,
  CliImageUpdateEvent,
} from './cliImageViewTypes'

/**
 * What a CLI image's version chip says — loading, the installed version, an
 * available update, a running build, a missing image, or an unknown state
 * (never shown as up to date). Pure.
 */
export function cliImageChip(version: CliImageRow | undefined, loading: boolean): CliImageChip {
  if (!version) return { label: loading ? 'Version…' : 'Version unknown', tone: 'muted' }
  const withHint = (chip: CliImageChip, hint: string | undefined): CliImageChip =>
    hint ? { ...chip, hint } : chip
  switch (version.state) {
    case 'updating':
      return { label: `Building ${version.update?.targetVersion ?? ''}…`, tone: 'muted' }
    case 'not-built':
      return withHint({ label: 'Not built', tone: 'error' }, version.detail)
    case 'update-available':
      return {
        label: `${version.installed ?? ''} → ${version.latest ?? ''}`,
        tone: 'warning',
        hint: `Newest published: ${version.latest ?? ''}`,
      }
    case 'up-to-date':
      return {
        label: version.installed ?? '',
        tone: 'muted',
        hint: `Up to date — checked ${version.latestCheckedAt ?? 'never'}`,
      }
    default:
      return withHint(
        {
          label: version.installed
            ? `${version.installed} · update status unknown`
            : 'Version unknown',
          tone: 'muted',
        },
        version.detail,
      )
  }
}

/**
 * The build button beside a CLI image's chip — Build image, Update to <v>,
 * Rebuild, or the busy Updating… / Starting… — or `undefined` when Docker is
 * missing, the image is unknown to the list, or it is up to date and idle. Pure.
 */
export function cliImageBuildAction(
  version: CliImageRow | undefined,
  opts: { docker: 'ok' | 'missing'; starting: boolean; cliName: string },
): CliImageBuildAction | undefined {
  if (opts.docker !== 'ok' || !version) return undefined
  const updating = version.state === 'updating'
  if (version.state === 'up-to-date') return undefined
  const behind = version.state === 'update-available' || version.state === 'not-built'
  const label = updating
    ? CLI_IMAGE_BUILD_UPDATING
    : opts.starting
      ? 'Starting…'
      : version.state === 'not-built'
        ? 'Build image'
        : version.state === 'update-available'
          ? `Update to ${version.latest ?? ''}`
          : 'Rebuild'
  return {
    label,
    tone: behind ? 'success' : 'outline',
    hint:
      version.state === 'unknown'
        ? (version.detail ?? 'Rebuild this image')
        : `Build ${opts.cliName} ${version.latest ?? ''}`,
    busy: updating || opts.starting,
  }
}

/**
 * Whether any CLI image's upstream version was never checked or was checked
 * longer than {@link CLI_IMAGE_STALE_MS} before `now`. Pure.
 */
export function cliImagesNeedCheck(versions: readonly CliImageRow[], now: number): boolean {
  return versions.some(
    (row) => !row.latestCheckedAt || now - Date.parse(row.latestCheckedAt) > CLI_IMAGE_STALE_MS,
  )
}

/**
 * Ids of builds running now that are not in `watched` — the builds a view
 * saw in progress, so it confirms their success and not an old record's. Pure.
 */
export function newlyBuildingImageIds(
  versions: readonly CliImageRow[],
  watched: ReadonlySet<string>,
): string[] {
  return versions
    .filter((row) => row.state === 'updating' && row.update)
    .map((row) => row.update!.updateId)
    .filter((id) => !watched.has(id))
}

/** The label of a build stage, or `undefined` for none. Pure. */
export function cliImageBuildStepLabel(phase: CliImageBuildPhase | undefined): string | undefined {
  return CLI_IMAGE_BUILD_STEPS.find((step) => step.phase === phase)?.label
}

/**
 * Every build stage marked done, active or pending against the build's
 * current `phase`; before any stage is reported the first is active and says
 * "Starting…". Pure.
 */
export function cliImageBuildSteps(phase: CliImageBuildPhase | undefined): CliImageBuildStepView[] {
  const activeIndex = Math.max(
    0,
    CLI_IMAGE_BUILD_STEPS.findIndex((step) => step.phase === phase),
  )
  return CLI_IMAGE_BUILD_STEPS.map((step, index) => {
    const state = index < activeIndex ? 'done' : index === activeIndex ? 'active' : 'pending'
    return {
      ...step,
      state,
      text: state === 'active' && !phase ? CLI_IMAGE_BUILD_STARTING : step.label,
    }
  })
}

/** Says a build failed, at which stage when known, and that the old image stays. Pure. */
export function cliImageBuildFailure(update: CliImageBuild): string {
  const step = cliImageBuildStepLabel(update.phase)
  return `Update to ${update.targetVersion} failed${step ? ` at “${step}”` : ''} — the previous image is still in use.`
}

/** Says a build finished, naming the version it installed. Pure. */
export function cliImageBuildSuccess(update: CliImageBuild): string {
  return `Updated to ${update.installedAfter ?? update.targetVersion}`
}

/** A build's running time as m:ss. Pure. */
export function formatBuildElapsed(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000))
  const minutes = Math.floor(total / 60)
  const seconds = total % 60
  return `${minutes}:${seconds.toString().padStart(2, '0')}`
}

/**
 * The build log a view shows — streamed `output` when there is any, else the
 * stored `logTail` — without its trailing newline, kept to the newest
 * {@link CLI_IMAGE_LOG_VISIBLE_LINES} lines. Pure.
 */
export function cliImageBuildLog(output: string | undefined, logTail: string): string {
  const text = (output ?? logTail).replace(/\n$/, '')
  const lines = text.split('\n')
  return lines.length > CLI_IMAGE_LOG_VISIBLE_LINES
    ? lines.slice(-CLI_IMAGE_LOG_VISIBLE_LINES).join('\n')
    : text
}

/** The update id a click puts on `cli` until the start request names the real one. Pure. */
export function pendingCliImageUpdateId(cli: string): string {
  return `${CLI_IMAGE_PENDING_UPDATE_PREFIX}${cli}`
}

/** Whether `updateId` is the placeholder a click wrote, not one the server named. Pure. */
export function isPendingCliImageUpdateId(updateId: string): boolean {
  return updateId.startsWith(CLI_IMAGE_PENDING_UPDATE_PREFIX)
}

/**
 * The row as it looks the moment Update is clicked: building, first step
 * "Starting…", timer running from `startedAt`. Pure.
 */
export function optimisticCliImageBuild(
  row: CliImageRow,
  startedAt: string,
  version?: string,
): CliImageRow {
  return {
    ...row,
    state: 'updating',
    update: {
      updateId: pendingCliImageUpdateId(row.cli),
      cli: row.cli,
      targetVersion: version ?? row.latest ?? '',
      status: 'building',
      startedAt,
      logTail: '',
    },
  }
}

function phaseRank(phase: CliImageBuildPhase | undefined): number {
  if (!phase) return -1
  return CLI_IMAGE_BUILD_STEPS.findIndex((step) => step.phase === phase)
}

function newerPhase(
  left: CliImageBuildPhase | undefined,
  right: CliImageBuildPhase | undefined,
): CliImageBuildPhase | undefined {
  return phaseRank(left) >= phaseRank(right) ? left : right
}

function longerLog(left: string, right: string): string {
  return left.length >= right.length ? left : right
}

function finishedBuild(status: CliImageBuild['status'] | undefined): boolean {
  return status === 'succeeded' || status === 'failed'
}

function rowAfterFailedBuild(row: CliImageRow, update: CliImageBuild): CliImageRow {
  const state = row.installed
    ? row.latest && row.installed !== row.latest
      ? 'update-available'
      : 'up-to-date'
    : 'not-built'
  return { ...row, state, update }
}

function rowMatchesUpdate(row: CliImageRow, updateId: string, cli: string): boolean {
  if (row.update?.updateId === updateId) return true
  return row.cli === cli && row.state === 'updating' && !!row.update
}

function adoptUpdateId(row: CliImageRow, updateId: string): CliImageRow {
  if (!row.update || row.update.updateId === updateId) return row
  if (!isPendingCliImageUpdateId(row.update.updateId)) return row
  return { ...row, update: { ...row.update, updateId } }
}

/**
 * Apply one `cli:image-update` event to the rows the UI already holds. `known`
 * is false when no row is this build, so the caller reloads the list. Pure.
 */
export function applyCliImageUpdateEvent(
  rows: readonly CliImageRow[],
  event: CliImageUpdateEvent,
  finishedAt: string,
): { rows: CliImageRow[]; known: boolean } {
  const index = rows.findIndex((row) => rowMatchesUpdate(row, event.updateId, event.cli))
  if (index < 0) return { rows: [...rows], known: false }
  const current = adoptUpdateId(rows[index]!, event.updateId)
  let next = current
  if (event.type === 'chunk') {
    const logTail = `${current.update?.logTail ?? ''}${event.event.chunk}`
    next = current.update ? { ...current, update: { ...current.update, logTail } } : current
  } else if (event.type === 'phase' && current.update) {
    next = {
      ...current,
      state: 'updating',
      update: { ...current.update, status: 'building', phase: event.event.phase },
    }
  } else if (event.type === 'completed' && current.update) {
    next = {
      ...current,
      state: 'up-to-date',
      installed: event.event.installedVersion,
      latest: event.event.installedVersion,
      update: {
        ...current.update,
        status: 'succeeded',
        installedAfter: event.event.installedVersion,
        finishedAt,
      },
    }
  } else if (event.type === 'error' && current.update) {
    next = rowAfterFailedBuild(current, {
      ...current.update,
      status: 'failed',
      error: event.event.error,
      finishedAt,
    })
  }
  return {
    rows: rows.map((row, i) => (i === index ? next : row)),
    known: true,
  }
}

function mergeCliImageRow(local: CliImageRow, incoming: CliImageRow): CliImageRow {
  const localUpdate = local.update
  const incomingUpdate = incoming.update

  if (local.state === 'updating' && localUpdate?.status === 'building') {
    if (incoming.state !== 'updating' || incomingUpdate?.status !== 'building') {
      if (
        incomingUpdate &&
        incomingUpdate.updateId === localUpdate.updateId &&
        finishedBuild(incomingUpdate.status)
      ) {
        return incoming
      }
      return local
    }
    if (incomingUpdate) {
      const updateId = isPendingCliImageUpdateId(localUpdate.updateId)
        ? incomingUpdate.updateId
        : localUpdate.updateId
      if (
        !isPendingCliImageUpdateId(localUpdate.updateId) &&
        incomingUpdate.updateId !== localUpdate.updateId
      ) {
        return local
      }
      return {
        ...incoming,
        state: 'updating',
        update: {
          ...incomingUpdate,
          updateId,
          startedAt: localUpdate.startedAt,
          phase: newerPhase(localUpdate.phase, incomingUpdate.phase),
          logTail: longerLog(localUpdate.logTail, incomingUpdate.logTail),
        },
      }
    }
    return local
  }

  if (localUpdate && finishedBuild(localUpdate.status)) {
    if (incomingUpdate?.updateId === localUpdate.updateId && incomingUpdate.status === 'building') {
      return local
    }
    if (incoming.state === 'updating' && incomingUpdate?.updateId === localUpdate.updateId) {
      return local
    }
    if (
      incomingUpdate?.updateId === localUpdate.updateId &&
      incomingUpdate.status === localUpdate.status
    ) {
      return incoming
    }
    if (!incomingUpdate || incomingUpdate.updateId !== localUpdate.updateId) {
      if (incoming.state === 'updating') return local
    }
  }

  return incoming
}

/**
 * A list reload never removes a build the UI knows is running, and never
 * undoes a newer phase or a finished result. Pure.
 */
export function mergeCliImageReload(
  local: readonly CliImageRow[],
  incoming: readonly CliImageRow[],
): CliImageRow[] {
  if (local.length === 0) return [...incoming]
  const localByCli = new Map(local.map((row) => [row.cli, row]))
  const merged = incoming.map((row) => {
    const held = localByCli.get(row.cli)
    return held ? mergeCliImageRow(held, row) : row
  })
  for (const row of local) {
    if (!incoming.some((item) => item.cli === row.cli)) merged.push(row)
  }
  return merged
}
