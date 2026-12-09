import {
  designCompareRows,
  expandDesignCases,
  parseDesignCaseManifest,
} from 'thefactory-tools/utils'
import type { ReferenceDescription, ReferenceFact, ResourceLink } from 'thefactory-tools/types'
import type { DesignIndex } from '../api'
import { cleanCliToolName } from './cliRunner'
import { DESIGN_PROPOSAL_STATUS_LABELS } from './designViewConstants'
import { asRecord, storyWriteAnswer } from './toolPreview'
import {
  CHAT_MADE_TEXT,
  DESIGN_PROPOSAL_MAKING_TOOLS,
  DESIGN_PROPOSAL_TOOLS,
  GROUP_STORY_PATH,
  MADE_FEATURE_TOOL,
  MADE_GROUP_STORY_TOOL,
  MADE_STORY_TOOL,
} from './chatMadeLinksConstants'
import type {
  ChatMadeItem,
  ChatMadeItemsInput,
  DesignDraftCases,
  DesignProposalCallView,
  DesignProposalMade,
  GroupStoryLink,
} from './chatMadeLinksTypes'

type DesignLink = Extract<ResourceLink, { kind: 'design' }>

function text(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value : undefined
}

function parsed(result: unknown): unknown {
  if (typeof result !== 'string') return result
  try {
    return JSON.parse(result)
  } catch {
    return undefined
  }
}

function joinedOnce(names: ReadonlyArray<string | undefined>): string | undefined {
  const once = [...new Set(names.filter((n): n is string => !!n))]
  return once.length > 0 ? once.join(', ') : undefined
}

/** True for a design tool whose call makes or names a proposal. Pure. */
export function isDesignProposalTool(name: string | undefined): boolean {
  return !!name && DESIGN_PROPOSAL_TOOLS.includes(cleanCliToolName(name))
}

function proposalMade(raw: unknown, projectId: string): DesignProposalMade | undefined {
  const proposal = asRecord(raw)
  const proposalId = text(proposal.id)
  if (!proposalId) return undefined
  const title = text(proposal.title)
  const entries = Array.isArray(proposal.entries) ? proposal.entries : []
  const screen = joinedOnce(entries.map((e) => text(asRecord(e).screen)))
  return { projectId, proposalId, ...(title ? { title } : {}), ...(screen ? { screen } : {}) }
}

function proposalsAnswered(
  name: string,
  args: Record<string, unknown>,
  result: unknown,
  projectId: string,
): DesignProposalMade[] {
  if (Array.isArray(result)) {
    return result.flatMap((p) => proposalMade(p, projectId) ?? [])
  }
  const answer = asRecord(result)
  const wrapped = proposalMade(answer.proposal, projectId) ?? proposalMade(answer, projectId)
  if (wrapped) return [wrapped]
  const named = text(args.proposalId)
  if (name !== 'viewDesignProposal' || !named || answer.error !== undefined) return []
  const title = text(answer.proposal)
  const screen = text(asRecord(answer.entry).screen)
  return [
    {
      projectId,
      proposalId: named,
      ...(title ? { title } : {}),
      ...(screen ? { screen } : {}),
    },
  ]
}

function storyItems(name: string, result: unknown, projectId: string | undefined): ChatMadeItem[] {
  if (!projectId) return []
  const answer = storyWriteAnswer(result)
  const whole = asRecord(result)
  const storyId = answer?.storyId ?? text(whole.id)
  if (!storyId) return []
  if (name === MADE_STORY_TOOL) return [{ kind: 'story', projectId, storyId }]
  const features = Array.isArray(whole.features) ? whole.features : []
  const featureId = answer
    ? text(answer.feature?.id)
    : text(asRecord(features[features.length - 1]).id)
  return featureId ? [{ kind: 'feature', projectId, storyId, featureId }] : []
}

function groupStoryItems(result: unknown, chatGroupId: string | undefined): ChatMadeItem[] {
  const answer = asRecord(result)
  const groupStoryId = text(answer.groupStoryId)
  const groupId = text(answer.groupId) ?? chatGroupId
  if (!groupStoryId || !groupId) return []
  const title = text(answer.title)
  return [{ kind: 'group-story', groupId, groupStoryId, ...(title ? { title } : {}) }]
}

/**
 * What a finished tool call made or named, for chips on its row: the design
 * proposals it made, decided or looked at (a draft makes one per choice), the
 * story or feature it added, the group story it created. In the project or
 * group the call names, else the chat's. Nothing before the call succeeded,
 * or for a refusal. Pure.
 */
export function chatMadeItems(input: ChatMadeItemsInput): ChatMadeItem[] {
  if (input.resultType !== 'success' || !input.name) return []
  const name = cleanCliToolName(input.name)
  const args = asRecord(input.args)
  const result = parsed(input.result)
  const projectId = text(args.projectId) ?? input.projectId
  if (DESIGN_PROPOSAL_TOOLS.includes(name)) {
    if (!projectId) return []
    return proposalsAnswered(name, args, result, projectId).map((proposal) => ({
      kind: 'design-proposal',
      proposal,
    }))
  }
  if (name === MADE_STORY_TOOL || name === MADE_FEATURE_TOOL) {
    return storyItems(name, result, projectId)
  }
  if (name === MADE_GROUP_STORY_TOOL) {
    return groupStoryItems(result, text(args.groupId) ?? input.groupId)
  }
  return []
}

/**
 * The group story an in-app link opens — `/groups/<id>/stories/<id>`, written
 * bare or on the app's own origin. `undefined` for any other address. Pure.
 */
export function groupStoryLinkOf(href: string, appOrigin: string): GroupStoryLink | undefined {
  let url: URL
  try {
    const base = new URL(appOrigin)
    url = new URL(href, base)
    if (url.origin !== base.origin) return undefined
  } catch {
    return undefined
  }
  const match = GROUP_STORY_PATH.exec(url.pathname)
  if (!match) return undefined
  try {
    return { groupId: decodeURIComponent(match[1]!), groupStoryId: decodeURIComponent(match[2]!) }
  } catch {
    return undefined
  }
}

/**
 * The cases an HTML draft declares, by their labels: the choices it asks the
 * person to choose between, and the variants each is drawn in. `undefined`
 * when it declares none or the declaration cannot be read. Pure.
 */
export function designDraftCases(html: string | undefined): DesignDraftCases | undefined {
  if (!html) return undefined
  try {
    const manifest = parseDesignCaseManifest(html)
    if (!manifest) return undefined
    const cases = expandDesignCases(manifest)
    return {
      choices: manifest.choose.length > 0 ? [...new Set(cases.map((c) => c.choiceLabel))] : [],
      variants: manifest.variants.length > 0 ? [...new Set(cases.map((c) => c.variant))] : [],
    }
  } catch {
    return undefined
  }
}

/**
 * A design proposal as its chip reads: its title and screens as the design
 * has them now, with its status; what the call said while the design is read
 * (or, without anything said, looking it up); gone when the design read has
 * no such proposal. Pure.
 */
export function designProposalDescription(
  index: DesignIndex | undefined,
  isLoaded: boolean,
  link: DesignLink,
  known: { title?: string; screen?: string } = {},
): ReferenceDescription {
  const base = { kind: 'design' as const, label: CHAT_MADE_TEXT.proposal }
  const proposal =
    isLoaded && index ? index.proposals.find((p) => p.id === link.proposalId) : undefined
  if (proposal && index) {
    const screen = joinedOnce(designCompareRows(index, proposal).map((r) => r.screenName))
    const facts: ReferenceFact[] = [
      ...(screen ? [{ label: CHAT_MADE_TEXT.screen, value: screen }] : []),
      { label: CHAT_MADE_TEXT.status, value: DESIGN_PROPOSAL_STATUS_LABELS[proposal.status] },
    ]
    return { ...base, title: proposal.title, facts, link }
  }
  const title = known.title ? { title: known.title } : {}
  if (isLoaded && index) return { ...base, ...title, missing: true, link }
  if (!known.title) return { ...base, loading: true, link }
  return {
    ...base,
    ...title,
    ...(known.screen ? { facts: [{ label: CHAT_MADE_TEXT.screen, value: known.screen }] } : {}),
    link,
  }
}

function fileName(path: string | undefined): string | undefined {
  return path?.split('/').pop() || undefined
}

/**
 * A design proposal tool's call as its preview reads: the title, screens and
 * files it names, a draft's cases (never its HTML) and the agent's reason —
 * then, once it succeeded, the proposals it made or named. Pure.
 */
export function designProposalCallView(input: ChatMadeItemsInput): DesignProposalCallView {
  const args = asRecord(input.args)
  const entries = (Array.isArray(args.entries) ? args.entries : []).map(asRecord)
  const title = text(args.title)
  const screen = joinedOnce([text(args.screenName), ...entries.map((e) => text(e.screenName))])
  const file = joinedOnce(
    [args, ...entries].map((e) => fileName(text(e.path)) ?? fileName(text(e.url))),
  )
  const cases = designDraftCases(text(args.html))
  const why = text(args.why)
  return {
    ...(title ? { title } : {}),
    ...(screen ? { screen } : {}),
    ...(file ? { file } : {}),
    ...(cases ? { cases } : {}),
    ...(why ? { why } : {}),
    makes: DESIGN_PROPOSAL_MAKING_TOOLS.includes(cleanCliToolName(input.name ?? '')),
    proposals: chatMadeItems(input).flatMap((item) =>
      item.kind === 'design-proposal' ? [item.proposal] : [],
    ),
  }
}
