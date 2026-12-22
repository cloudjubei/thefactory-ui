import type { SignOffEvidenceListing, SignOffEvidenceRow } from 'thefactory-tools/types'
import { formatBytes } from './path'
import {
  SIGN_OFF_EVIDENCE_KIND_LABELS,
  SIGN_OFF_EVIDENCE_MISSING_THUMB,
  SIGN_OFF_EVIDENCE_RECORDING_THUMB,
  SIGN_OFF_EVIDENCE_SECTION_COPY,
} from './signOffEvidenceSectionConstants'
import type { ParkAnswerHolds } from './processParkAnswersTypes'
import type {
  SignOffEvidenceRowView,
  SignOffEvidenceSectionView,
} from './signOffEvidenceSectionTypes'

const copy = SIGN_OFF_EVIDENCE_SECTION_COPY

function thumbOf(row: SignOffEvidenceRow): string {
  if (row.state === 'missing') return SIGN_OFF_EVIDENCE_MISSING_THUMB
  if (row.kind === 'recording') return SIGN_OFF_EVIDENCE_RECORDING_THUMB
  const extension = row.fileName?.split('.').pop()
  return extension && extension !== row.fileName
    ? extension.toUpperCase()
    : SIGN_OFF_EVIDENCE_KIND_LABELS[row.kind]
}

function rowView(row: SignOffEvidenceRow, index: number): SignOffEvidenceRowView {
  const base = { key: String(index), title: row.title, thumb: thumbOf(row) }
  if (row.state === 'missing' || !row.evidenceId) {
    return {
      ...base,
      detail: copy.notFiled,
      state: { label: copy.missing, tone: 'review' },
      action: {
        kind: 'capture',
        label: copy.captureAgain,
        note: copy.captureNote(row.title, row.kind),
      },
    }
  }
  const detail = [SIGN_OFF_EVIDENCE_KIND_LABELS[row.kind], formatBytes(row.bytes), row.capturedOn]
    .filter((part): part is string => !!part)
    .join(' · ')
  return {
    ...base,
    detail,
    state: { label: copy.filed, tone: 'done' },
    action: { kind: 'open', label: copy.open, evidenceId: row.evidenceId },
  }
}

/**
 * A run's Evidence section from its listing: one row per promised item, Filed
 * with Open or Missing with Capture again, how many were filed, and — when
 * any is missing — a line saying so, with Approve held when the setting says
 * a missing item blocks it. Nothing while the setting is off. Pure.
 */
export function signOffEvidenceSectionView(
  listing: SignOffEvidenceListing | undefined,
): SignOffEvidenceSectionView | undefined {
  if (!listing?.required) return undefined
  const missing = listing.rows.filter((row) => row.state === 'missing').map((row) => row.title)
  const blocks = listing.missingBlocksApprove && missing.length > 0
  const warning =
    missing.length === 0
      ? undefined
      : `${copy.missingLead(missing)} ${
          blocks ? copy.approveWaits(missing.length) : copy.approveStillWorks(missing.length)
        }`
  return {
    heading: copy.heading,
    count: copy.count(listing.filed, listing.total),
    revealLabel: copy.reveal,
    rows: listing.rows.map(rowView),
    ...(warning ? { warning } : {}),
    holds: blocks && warning ? { approve: warning } : {},
  }
}

/**
 * What the Evidence sections of several runs — a group's legs — hold back
 * together: Approve, with the first reason, while any of them holds it. Pure.
 */
export function signOffEvidenceHolds(
  listings: readonly (SignOffEvidenceListing | undefined)[],
): ParkAnswerHolds {
  const reason = listings
    .map((listing) => signOffEvidenceSectionView(listing)?.holds.approve)
    .find((held): held is string => held !== undefined)
  return reason ? { approve: reason } : {}
}
