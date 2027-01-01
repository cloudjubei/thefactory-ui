import type {
  MachineToolRow,
  MachineToolsListing,
  MachineToolsOwner,
  MachineToolUpdate,
} from 'thefactory-tools/types'
import {
  MACHINE_TOOL_BUTTON_NOUN,
  MACHINE_TOOL_FLOW as FLOW,
  MACHINE_TOOL_STATE_LABEL,
  MACHINE_TOOL_STATE_TONE,
  MACHINE_TOOL_UPDATE_CHIP,
  MACHINE_TOOLS_SETTINGS as TEXT,
} from './machineToolsSettingsConstants'
import type {
  MachineToolChip,
  MachineToolFlowView,
  MachineToolRowView,
} from './machineToolsSettingsTypes'
import { formatBytes } from './path'

const ENDED = new Set(['done', 'failed'])

/** Whether an update is still going. Pure. */
export function isMachineToolUpdateGoing(update: MachineToolUpdate | undefined): boolean {
  return !!update && !ENDED.has(update.status)
}

/** The Tools tab's lead line for a project or a group. Pure. */
export function machineToolsLead(kind: MachineToolsOwner['kind']): string {
  return kind === 'group' ? TEXT.leadGroup : TEXT.leadProject
}

function versionText(row: MachineToolRow): string {
  if (!row.have) return row.needed ? `needs ${row.needed}` : '—'
  if (row.needed && row.state !== 'up-to-date') return `${row.have} → ${row.needed}`
  return row.have
}

function stateChip(row: MachineToolRow): MachineToolChip {
  const label =
    row.state === 'required-by-store' && row.requiredBy
      ? `${MACHINE_TOOL_STATE_LABEL[row.state]} ${row.requiredBy}`
      : row.state === 'comes-with' && row.comesWith
        ? `${MACHINE_TOOL_STATE_LABEL[row.state]} ${row.comesWith}`
        : MACHINE_TOOL_STATE_LABEL[row.state]
  return { label, tone: MACHINE_TOOL_STATE_TONE[row.state] }
}

function updateChip(update: MachineToolUpdate): MachineToolChip {
  const label = MACHINE_TOOL_UPDATE_CHIP[update.status]
  if (update.status === 'failed') return { label, tone: 'stuck' }
  if (update.status === 'updating' && update.percent !== undefined) {
    return { label: `${label} ${update.percent}%`, tone: 'running' }
  }
  return { label, tone: 'running' }
}

function actionLabel(row: MachineToolRow): string | undefined {
  if (!row.updateKind) return undefined
  const verb = row.state === 'not-installed' ? TEXT.install : TEXT.update
  const noun = MACHINE_TOOL_BUTTON_NOUN[row.toolId]
  return noun ? `${verb} ${noun}` : verb
}

/** One row of the Tools tab, with the update going for its tool shown on it. Pure. */
export function machineToolRowView(
  row: MachineToolRow,
  update: MachineToolUpdate | undefined,
  ownerKind: MachineToolsOwner['kind'],
): MachineToolRowView {
  const going = isMachineToolUpdateGoing(update)
  const failed = update?.status === 'failed'
  const action = going ? TEXT.open : actionLabel(row)
  return {
    toolId: row.toolId,
    name: row.name,
    why: row.why,
    version: versionText(row),
    chip: going || failed ? updateChip(update!) : stateChip(row),
    ...(ownerKind === 'group' ? { usedBy: `${TEXT.usedBy} ${row.usedBy.join(', ')}` } : {}),
    ...(action ? { actionLabel: action } : {}),
    ...(row.hint && !action ? { hint: row.hint } : {}),
  }
}

function flowTitle(row: MachineToolRow, update: MachineToolUpdate | undefined): string {
  const from = update ? update.from : row.have
  const to = update ? update.to : row.needed
  const verb = from ? FLOW.update : FLOW.install
  if (from && to) return `${verb} ${row.name} ${from} → ${to}`
  return `${verb} ${row.name}${to ? ` ${to}` : ''}`
}

function diskView(
  row: MachineToolRow,
): Pick<MachineToolFlowView, 'disk' | 'diskShort' | 'primaryDisabled'> {
  if (row.updateKind !== 'command') return {}
  const download = formatBytes(row.downloadBytes)
  const free = formatBytes(row.freeBytes)
  const parts = [...(download ? [FLOW.download(download)] : []), ...(free ? [FLOW.free(free)] : [])]
  const short = formatBytes(row.spaceShortBytes)
  return {
    ...(parts.length > 0 ? { disk: parts.join(FLOW.diskSeparator) } : {}),
    ...(short ? { diskShort: FLOW.diskShort(short), primaryDisabled: true } : {}),
  }
}

/**
 * What the update dialog shows: the confirm before it starts, then the
 * update as it goes — waiting for the person in the App Store, installing,
 * the checks running again — and how it ended. Pure.
 */
export function machineToolFlowView(
  row: MachineToolRow,
  update: MachineToolUpdate | undefined,
): MachineToolFlowView {
  const title = flowTitle(row, update)
  if (!update) {
    const appStore = row.updateKind === 'app-store'
    return {
      step: 'confirm',
      title,
      lines: appStore ? FLOW.appStoreLines(row.name) : FLOW.commandLines(row.name),
      ...(row.command ? { command: row.command } : {}),
      ...diskView(row),
      checks: [],
      primaryLabel: appStore ? FLOW.openStore : FLOW.installButton,
      secondaryLabel: FLOW.cancel,
    }
  }
  const command = update.command ? { command: update.command } : {}
  switch (update.status) {
    case 'waiting-for-you':
      return {
        step: 'waiting',
        title,
        chip: { label: FLOW.waitingChip, tone: 'running' },
        status: FLOW.waitingStatus,
        lines: [FLOW.waitingLine(update.name, update.to)],
        checks: [],
        primaryLabel: FLOW.openStoreAgain,
        secondaryLabel: FLOW.close,
      }
    case 'updating':
      return {
        step: 'updating',
        title,
        status: FLOW.installing(update.name, update.to),
        lines: [],
        ...command,
        ...(update.percent !== undefined ? { percent: update.percent } : {}),
        ...(update.lastLine ? { lastLine: update.lastLine } : {}),
        checks: [],
        secondaryLabel: FLOW.close,
      }
    case 'checking':
      return {
        step: 'checking',
        title,
        chip: { label: FLOW.checkingChip, tone: 'running' },
        status: FLOW.checking(update.name, update.found),
        lines: [],
        checks: [],
        secondaryLabel: FLOW.close,
      }
    case 'done': {
      const checks = update.checks ?? []
      const projects = [...new Set(checks.map(({ projectId }) => projectId))].join(', ')
      return {
        step: 'done',
        title,
        chip: { label: FLOW.doneChip, tone: 'done' },
        status: FLOW.done(update.name, update.found),
        lines: [
          checks.length > 0
            ? FLOW.checksRan(projects)
            : update.error
              ? FLOW.checksFailed(update.error)
              : FLOW.noChecks,
        ],
        checks: checks.map(({ label, status, summary }) => ({
          label,
          passed: status === 'passed',
          summary,
        })),
        secondaryLabel: FLOW.close,
      }
    }
    case 'failed':
      return {
        step: 'failed',
        title,
        chip: { label: FLOW.failedChip, tone: 'stuck' },
        lines: update.error ? [update.error] : [],
        ...command,
        ...diskView(row),
        checks: [],
        primaryLabel: FLOW.tryAgain,
        secondaryLabel: FLOW.close,
      }
  }
}

/** An update the person just started, shown until the server answers. Pure. */
export function pendingMachineToolUpdate(
  row: MachineToolRow,
  owner: MachineToolsOwner,
  now: number,
): MachineToolUpdate {
  return {
    id: `pending:${row.toolId}`,
    toolId: row.toolId,
    name: row.name,
    owner,
    projectIds: [...row.usedBy],
    kind: row.updateKind ?? 'command',
    ...(row.have ? { from: row.have } : {}),
    ...(row.needed ? { to: row.needed } : {}),
    status: row.updateKind === 'app-store' ? 'waiting-for-you' : 'updating',
    askedBy: 'person',
    startedAt: now,
    updatedAt: now,
  }
}

/** The listing with an update in place of its tool's, for a tool it shows. Pure. */
export function withMachineToolUpdate(
  listing: MachineToolsListing,
  update: MachineToolUpdate,
): MachineToolsListing {
  if (!listing.rows.some(({ toolId }) => toolId === update.toolId)) return listing
  return {
    ...listing,
    updates: [update, ...listing.updates.filter(({ toolId }) => toolId !== update.toolId)],
  }
}
