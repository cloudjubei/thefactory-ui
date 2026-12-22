import type { ProofEvidenceKind } from 'thefactory-tools/types'

const quoted = (titles: readonly string[]) => titles.map((t) => `“${t}”`).join(', ')

/** Every word the Evidence section says. */
export const SIGN_OFF_EVIDENCE_SECTION_COPY = {
  heading: 'Evidence',
  count: (filed: number, total: number) => `${filed} of ${total} filed`,
  reveal: 'Show in Finder',
  filed: 'Filed',
  missing: 'Missing',
  open: 'Open',
  captureAgain: 'Capture again',
  notFiled: 'Promised in the plan, not filed',
  missingLead: (titles: readonly string[]) =>
    titles.length === 1
      ? `One item is missing: ${quoted(titles)}.`
      : `${titles.length} items are missing: ${quoted(titles)}.`,
  approveStillWorks: (count: number) =>
    count === 1
      ? 'Approve still works; the missing item is listed in the hand-over.'
      : 'Approve still works; the missing items are listed in the hand-over.',
  approveWaits: (count: number) =>
    count === 1 ? 'Approve waits until it is filed.' : 'Approve waits until they are filed.',
  captureNote: (title: string, kind: string) =>
    `Capture the evidence “${title}” (${kind}) the plan promised, and file it with recordReviewEvidence naming it as its evidenceItem.`,
  revealFailed: 'The folder could not be shown.',
} as const

/** How each kind of promised evidence is named in a row's detail. */
export const SIGN_OFF_EVIDENCE_KIND_LABELS: Readonly<Record<ProofEvidenceKind, string>> = {
  recording: 'Recording',
  screenshot: 'Screenshot',
  file: 'File',
}

/** What a recording's thumbnail says. */
export const SIGN_OFF_EVIDENCE_RECORDING_THUMB = '▶'

/** What a missing item's thumbnail says. */
export const SIGN_OFF_EVIDENCE_MISSING_THUMB = '—'
