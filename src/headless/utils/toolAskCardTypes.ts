import type { DesignDraftCases } from './chatMadeLinksTypes'
import type { WorkLaunchMode } from 'thefactory-tools/types'
import type { PendingToolGrantDecision } from './chatTypes'
import type { EvaluationLaunchAskBodyView } from './evaluationLaunchAskViewTypes'
import type { TicketProvider } from './ticketProviderTypes'
import type { SupervisorFindingView } from './supervisorPanelTypes'

/** The tile a waiting tool's card shows in its header. */
export type ToolAskIcon =
  | 'git'
  | 'merge'
  | 'push'
  | 'package'
  | 'network'
  | 'fetch'
  | 'message'
  | 'file'
  | 'delete'
  | 'run'
  | 'stop'
  | 'ticket'
  | 'work-item'
  | 'tool'

/** An ordinary ask, or one that throws something away for good. */
export type ToolAskTone = 'ask' | 'danger'

/** The thing a waiting tool's card shows — what it installs, sends, writes, deletes. */
export type ToolAskBody =
  | { kind: 'package'; ecosystem: string; name: string; version?: string }
  | { kind: 'network'; host: string }
  | { kind: 'fetch'; url: string }
  | {
      kind: 'message'
      /** Host label for the target (`targetLabel`), else its title or id. */
      target: string
      targetProjectId?: string
      targetChatId?: string
      /** The target chat's title (`targetTitle` on the approval detail). */
      targetTitle?: string
      message: string
      awaitReply: boolean
      /** True when the target or message could not be read — show `raw`. */
      incomplete?: boolean
      /** The payload as JSON when `incomplete`. */
      raw?: string
    }
  | { kind: 'write'; projectId?: string; path: string; content: string; lines: number }
  | { kind: 'delete-story'; storyId: string; featureId?: string }
  | {
      kind: 'delete'
      what: string
      /** What it would remove, one per line: each path, or the one thing it names. */
      items?: string[]
    }
  | { kind: 'details'; text?: string }
  /** Host-check consent: the lead and the exact commands that would run on the host. */
  | { kind: 'host-check-consent'; lead: string; commands: string[] }
  /** Text naming stories and features by id — drawn with their chips. */
  | { kind: 'references'; text: string }
  | { kind: 'git' }
  | { kind: 'launch' }
  /** Accepting a feature request: the request, and the way its work starts — the agent's proposal, when it made one. */
  | { kind: 'accept-request'; requestId: string; mode?: WorkLaunchMode }
  | { kind: 'proposal' }
  | {
      kind: 'review'
      /** The chat's review branch — decided, or closed as already on its base. */
      branch: string
      /** Where a merge or pull request takes it. */
      target?: string
      fileCount: number
      /** The first files, as many as the host listed. */
      files: string[]
      /** How they stand against their base, when closing them as already on it. */
      note?: string
    }
  | {
      kind: 'question'
      storyTitle?: string
      featureTitle: string
      /** The question as the run asked it. */
      question: string
      /** The answer the agent proposes — the person's to change. */
      answer: string
    }
  | {
      kind: 'design'
      /** The project it names, in a chat over several; else the chat's own. */
      projectId?: string
      entries: DesignAskEntry[]
      /** New screens the agent says are not one of those they resemble. */
      newScreens: Array<{ name: string; closest: string[]; why: string }>
      /** An HTML draft's cases: each choice a proposal, each variant an image of it. */
      cases?: DesignDraftCases
    }
  /** A ticket's status move: its system, the ticket and the target the agent asked for. Nothing has moved yet. */
  | {
      kind: 'ticket-move'
      provider: TicketProvider
      ticketKey: string
      target?: string
      comment?: string
    }
  /** The group story an agent proposes for a ticket: its arguments, for the proposal's own card to draw. */
  | { kind: 'ticket-story'; proposal: Record<string, unknown> }
  /** A decision note an agent proposes: its words, and the notes and files it would replace. */
  | {
      kind: 'decision-note'
      value: string
      description?: string
      supersedes: string[]
      groupId?: string
    }
  /** A knowledge evaluation launch: every resolved setting, the model, and what its dry run says it would do. */
  | ({ kind: 'evaluation-launch' } & EvaluationLaunchAskBodyView)

/** One image a design ask files: the screen and state it names, by id or by name, its variant and file. */
export type DesignAskEntry = {
  screenId?: string
  screenName?: string
  stateId?: string
  stateName?: string
  variant?: string
  file?: string
}

/**
 * Every tool that waits on the person, read as one card: the host's plain
 * sentence of what it wants, the headline, the agent's reason, the thing
 * itself, the consequence where it is not obvious, and a verb on the button.
 */
export type ToolAskCardView = {
  icon: ToolAskIcon
  tone: ToolAskTone
  /** What the agent wants, in the host's words — not the agent's. */
  ask: string
  /** A short tag at the header's end: where it acts, or that it cannot be undone. */
  tag?: string
  headline: string
  /** The agent's own reason, when it gave one. */
  why?: string
  /** What follows from approving, where it is not obvious. */
  consequence?: string
  /** The approve button's verb. */
  verb: string
  body: ToolAskBody
  /** What was found on the stop a supervisor's ask is about: it leads the card, its full text behind Why. */
  finding?: SupervisorFindingView
}

/** One place an approval may reach: this once, or always in a place. */
export type ToolAskScopeOption = {
  decision: PendingToolGrantDecision
  label: string
  hint: string
}

/** A decided card folded to one line. */
export type ToolAskDecidedLine = { tone: 'done' | 'declined'; text: string }

/** Whether a launch can start as it stands, and the reason it cannot when there is one to name. */
export type ToolAskLaunchCheck = { ready: boolean; problem?: string }

/**
 * A waiting ask as its call's row reads it, compact: the card's headline —
 * what it acts on, in the host's words — and, for one that throws something
 * away for good, the tag that says so.
 */
export type ToolAskRowView = {
  headline: string
  tone: ToolAskTone
  /** "Cannot be undone", on an ask that throws something away for good. */
  tag?: string
}

/** The fields a card's problem is about, each a button that takes the person to it. */
export type ToolAskProblemFields = {
  /** Said before the names, such as "Still needed:". */
  lead: string
  fields: readonly { key: string; name: string }[]
  onPick: (key: string) => void
}
