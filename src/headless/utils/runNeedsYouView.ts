import { NEEDS_YOU_PROVEN_SUMMARY } from 'thefactory-tools/constants'
import {
  formatReference,
  isAgentDeferredNeedsYou,
  isNeedsYouCoveredByEvidence,
  isProcessNeedsYouItemOpen,
  processNeedsYouItems,
  processNeedsYouOpenCount,
} from 'thefactory-tools/utils'
import type { ProcessNeedsYouItem, ProcessNeedsYouResolution } from 'thefactory-tools/types'

import {
  NEEDS_YOU_AGENT_DEFERRED_OUTCOME,
  NEEDS_YOU_ALL_DECIDED,
  NEEDS_YOU_COVERED_OUTCOME,
  NEEDS_YOU_FINE_LABEL,
  NEEDS_YOU_FINE_OUTCOME,
  NEEDS_YOU_FINE_SUMMARY,
  NEEDS_YOU_KEEP_LABEL,
  NEEDS_YOU_NOTHING,
  NEEDS_YOU_QUOTE_HEADING,
  NEEDS_YOU_TITLE_MAX_CHARS,
  NEEDS_YOU_TITLE_SEPARATORS,
  NEEDS_YOU_TRIAGE_BRIEF,
} from './runNeedsYouViewConstants'
import type { NeedsYouCard, NeedsYouCardsView, NeedsYouResolveAction } from './runNeedsYouViewTypes'

/** An item's leading phrase as its title, when one comes first and short enough; else the whole item. Pure. */
export function runNeedsYouItemParts(text: string): { title: string; body: string | undefined } {
  let cut: { at: number; length: number } | undefined
  for (const separator of NEEDS_YOU_TITLE_SEPARATORS) {
    const at = text.indexOf(separator)
    if (at > 0 && at <= NEEDS_YOU_TITLE_MAX_CHARS && (!cut || at < cut.at)) {
      cut = { at, length: separator.length }
    }
  }
  if (!cut) return { title: text, body: undefined }
  const body = text.slice(cut.at + cut.length).trim()
  return body ? { title: text.slice(0, cut.at).trim(), body } : { title: text, body: undefined }
}

/** How a settled item was settled, in a line; one the agent deferred asks the person to confirm. Pure. */
export function runNeedsYouOutcome(resolution: ProcessNeedsYouResolution): string {
  const change = resolution.change
  if (change?.kind === 'feature-added') {
    return `Added “${change.title}” to this run — sign-off waits for it`
  }
  if (change?.kind === 'feature-changed') {
    return `Changed “${change.title}” and sent it back for a fix pass`
  }
  if (change?.kind === 'story-created') return `New story “${change.title}” created`
  if (isNeedsYouCoveredByEvidence(resolution)) {
    const words = resolution.summary === NEEDS_YOU_PROVEN_SUMMARY ? undefined : resolution.summary
    return NEEDS_YOU_COVERED_OUTCOME(words)
  }
  if (isAgentDeferredNeedsYou(resolution)) {
    return NEEDS_YOU_AGENT_DEFERRED_OUTCOME(resolution.summary)
  }
  if (resolution.kind === 'deferred') {
    return resolution.summary ? `Left for later: ${resolution.summary}` : 'Left for later'
  }
  if (!resolution.summary || resolution.summary === NEEDS_YOU_FINE_SUMMARY) {
    return NEEDS_YOU_FINE_OUTCOME
  }
  return `Decided: ${resolution.summary}`
}

/**
 * What an open card's ✓ records: an item the agent deferred keeps its deferral
 * and the agent's reason, now the person's; any other is fine as it is. Pure.
 */
export function runNeedsYouResolveAction(item: ProcessNeedsYouItem): NeedsYouResolveAction {
  const resolution = item.resolution
  if (resolution && isAgentDeferredNeedsYou(resolution)) {
    return {
      label: NEEDS_YOU_KEEP_LABEL,
      kind: 'deferred',
      ...(resolution.summary ? { summary: resolution.summary } : {}),
    }
  }
  return { label: NEEDS_YOU_FINE_LABEL, kind: 'resolved' }
}

function cardOf(item: ProcessNeedsYouItem): NeedsYouCard {
  return {
    id: item.id,
    text: item.text,
    ...runNeedsYouItemParts(item.text),
    open: isProcessNeedsYouItemOpen(item),
    outcome: item.resolution ? runNeedsYouOutcome(item.resolution) : undefined,
    resolve: runNeedsYouResolveAction(item),
    ...(item.resolution?.evidenceIds?.length ? { evidenceIds: item.resolution.evidenceIds } : {}),
  }
}

/** An open card whose proof is being filed, shown covered at once in the words it will record. Pure. */
export function runNeedsYouProvingCard(
  card: NeedsYouCard,
  summary: string | undefined,
): NeedsYouCard {
  if (summary === undefined || !card.open) return card
  return { ...card, open: false, outcome: NEEDS_YOU_COVERED_OUTCOME(summary) }
}

/**
 * The final report's "Needs you" list as cards — each addressable by its id,
 * open until a person settles it, one the agent only deferred too — with the line the section's header says:
 * how many decisions are left. An item about another project's work than
 * `projectId`, the one the run works in, is no card: that project's story
 * proves it. A run that spans its group (`projectId` absent) keeps them all.
 */
export function runNeedsYouView(
  needsYou: readonly string[],
  resolutions: Readonly<Record<string, ProcessNeedsYouResolution>> | undefined,
  projectId: string | undefined,
): NeedsYouCardsView {
  const items = processNeedsYouItems(needsYou, resolutions, projectId)
  const openCount = processNeedsYouOpenCount(items)
  const summary =
    items.length === 0
      ? NEEDS_YOU_NOTHING
      : openCount === 0
        ? NEEDS_YOU_ALL_DECIDED
        : `${openCount} ${openCount === 1 ? 'decision' : 'decisions'} left`
  return { cards: items.map(cardOf), openCount, summary, attention: openCount > 0 }
}

/** The run chat's draft for discussing an item: the item quoted, then a line to write on. */
export function runNeedsYouDiscussDraft(text: string): string {
  const quoted = text
    .split('\n')
    .map((line) => `> ${line}`)
    .join('\n')
  return `> **${NEEDS_YOU_QUOTE_HEADING}**\n${quoted}\n\n`
}

/**
 * What "Sort these out with the manager" sends to the run's chat: weigh every
 * open item, say how serious it is, and propose fixing it in this run, filing
 * it as a follow-up, or settling it as fine — then act once agreed. The open
 * items follow, numbered, each as its reference, so the message shows each one
 * as the item and the manager reads which it is. Pure.
 */
export function runNeedsYouTriageBrief(
  cards: readonly Pick<NeedsYouCard, 'id' | 'open'>[],
  runId: string,
): string {
  const items = cards
    .filter((c) => c.open)
    .map((c, i) => `${i + 1}. ${formatReference({ kind: 'run', runId, needsYouItemId: c.id })}`)
  return [
    NEEDS_YOU_TRIAGE_BRIEF.lead,
    NEEDS_YOU_TRIAGE_BRIEF.courses.join('\n'),
    NEEDS_YOU_TRIAGE_BRIEF.ask,
    items.join('\n'),
  ].join('\n\n')
}
