import { APPROVE_MENU_HEADS } from './checkMethodConstants'
import type { SignoffVerdictKey } from './checkMethodTypes'
import type { ApproveActionDescriptor } from './runReviewTypes'

/** The shapes `merge-as` can land in, in the order the confirm dialog offers them. */
export const MERGE_SHAPE_CHOICES = [
  { value: 'merge-commit', label: 'Merge commit' },
  { value: 'squash', label: 'One squashed commit' },
  { value: 'fast-forward', label: 'Fast-forward' },
] as const

/** A merge shape the approve route accepts. */
export type ApproveMergeShape = (typeof MERGE_SHAPE_CHOICES)[number]['value']

/** What the approve route is asked to do, once the dialog's input is valid. */
export type ApproveActionBody = {
  action: ApproveActionDescriptor['action']
  /** The optional note recorded with the verdict. */
  reason?: string
  /** Commit message. Required for `reword`; not sent for an action that does not take one. */
  message?: string
  /** Required for `merge-as`. */
  mergeAs?: ApproveMergeShape
  /**
   * The checked-out short branch a `merge-when-green` approval merges into —
   * the approval plan's target. Not sent for an action that does not take one.
   */
  expectedTargetBranch?: string
}

const REWORD_NEEDS_MESSAGE = 'Write the commit message this squash will carry.'
const MERGE_AS_NEEDS_SHAPE = 'Choose how this merge is made.'
/** Shown when merge-when-green cannot be sent because no checkout branch is named. */
export const MERGE_WHEN_GREEN_NEEDS_TARGET =
  'The destination branch is not known yet. Refresh and try again.'
const MERGE_WHEN_GREEN_WAITING =
  'Set to merge once verification passes. Nothing is merged until then.'
const MERGE_WHEN_GREEN_REFUSED = 'The merge that was waiting could not land.'

const isMergeShape = (value: string | undefined): value is ApproveMergeShape =>
  MERGE_SHAPE_CHOICES.some((choice) => choice.value === value)

/**
 * The body an approve action sends, or why the dialog cannot send it yet.
 *
 * `reword` refuses a blank message, `merge-as` refuses a missing shape, and
 * `merge-when-green` refuses a missing destination, changing nothing. A note
 * is optional on every action and is recorded as the reason, never as the
 * commit message. Extra input an action does not take is dropped, so a
 * leftover message cannot ride along on "keep on branch".
 */
export function approveActionRequest(
  descriptor: Pick<
    ApproveActionDescriptor,
    'action' | 'needsMessage' | 'needsMergeShape' | 'needsDestination'
  >,
  input: { note?: string; message?: string; mergeAs?: string; expectedTargetBranch?: string },
): { ok: true; body: ApproveActionBody } | { ok: false; reason: string } {
  const note = input.note?.trim() ?? ''
  const message = input.message?.trim() ?? ''
  const destination = input.expectedTargetBranch?.trim() ?? ''
  if (descriptor.needsMessage && message.length === 0) {
    return { ok: false, reason: REWORD_NEEDS_MESSAGE }
  }
  if (descriptor.needsMergeShape && !isMergeShape(input.mergeAs)) {
    return { ok: false, reason: MERGE_AS_NEEDS_SHAPE }
  }
  if (descriptor.needsDestination && destination.length === 0) {
    return { ok: false, reason: MERGE_WHEN_GREEN_NEEDS_TARGET }
  }
  const body: ApproveActionBody = { action: descriptor.action }
  if (note.length > 0) body.reason = note
  if (descriptor.needsMessage) body.message = message
  if (descriptor.needsMergeShape && isMergeShape(input.mergeAs)) body.mergeAs = input.mergeAs
  if (descriptor.needsDestination) body.expectedTargetBranch = destination
  return { ok: true, body }
}

/**
 * The checked-out short branch in a branch list — the destination a
 * merge-when-green approval must name. None when nothing is checked out.
 */
export function checkedOutBranchName(
  branches: readonly { name?: string; current?: boolean }[] | null | undefined,
): string | undefined {
  for (const branch of branches ?? []) {
    if (!branch.current) continue
    const name = branch.name?.trim() ?? ''
    if (name.length > 0) return name
  }
  return undefined
}

/**
 * The line a review shows while a merge-when-green approval is waiting, or
 * once settling it was refused. Nothing once it has merged, or was never armed.
 */
export function mergeWhenGreenNotice(
  review:
    | {
        mergedAt?: number | null
        mergeWhenGreen?: { settleRefused?: { reason?: string } }
      }
    | null
    | undefined,
): { tone: 'neutral' | 'warning'; message: string } | undefined {
  const armed = review?.mergeWhenGreen
  if (!armed || review?.mergedAt != null) return undefined
  if (armed.settleRefused) {
    const reason = armed.settleRefused.reason?.trim() ?? ''
    return { tone: 'warning', message: reason.length > 0 ? reason : MERGE_WHEN_GREEN_REFUSED }
  }
  return { tone: 'neutral', message: MERGE_WHEN_GREEN_WAITING }
}

/**
 * The ways to approve, each fully described.
 *
 * One source for the button, its hover callout and its confirm dialog, so the
 * promise made on hover is the same sentence the dialog then makes — and both
 * name the real branches rather than describing the feature in the abstract.
 * "Approve" on its own never said where the work would end up, which is the only
 * thing that actually differs between these. Least-committal first: the last
 * one is the merge that changes the working tree straight away.
 */
export function approveActionDescriptors(input: {
  /** The review branch the run landed on. */
  branch: string
  /** The branch a merge would land into. */
  baseBranch: string
  hasRemote: boolean
  /** How many files the run changed. */
  fileCount: number
  /**
   * The project has no git of its own — Overseer keeps its history privately —
   * so there is one way to approve, said without git words: the work goes into
   * the project folder.
   */
  shadow?: boolean
}): ApproveActionDescriptor[] {
  const { branch, baseBranch, hasRemote, fileCount } = input
  const files = `${fileCount} file${fileCount === 1 ? '' : 's'}`

  if (input.shadow) {
    return [
      {
        action: 'merge',
        label: 'Approve',
        hint: 'Bring the work into the project folder.',
        title: 'Approve the work',
        effects: [
          'Records your approval on this run.',
          `Brings the ${files} it changed into the project folder.`,
          'Edits you made in the folder meanwhile are kept.',
          'Blocked if this project requires passing verification and it has not passed.',
        ],
        confirmLabel: 'Approve',
      },
    ]
  }

  return [
    {
      action: 'leave-branch',
      label: 'Approve, keep on branch',
      safest: true,
      hint: `Record your approval and stop. The work stays on ${branch} for you to handle.`,
      title: 'Approve and leave the branch',
      effects: [
        'Records your approval on this run.',
        `Nothing is merged — ${baseBranch} is untouched.`,
        `The ${branch} branch stays as it is, with ${files} on it.`,
      ],
      confirmLabel: 'Approve, keep on branch',
    },
    {
      action: 'create-pr',
      label: 'Approve & open PR',
      hint: `Push ${branch} and open a pull request against ${baseBranch} in your browser.`,
      title: 'Approve and open a pull request',
      effects: [
        'Records your approval on this run.',
        `Pushes ${branch} to origin — this sends your code to the remote.`,
        `Opens the pull-request page for ${branch} → ${baseBranch} in your browser.`,
        `Nothing is merged locally; ${baseBranch} is untouched.`,
      ],
      confirmLabel: 'Push and open',
      ...(hasRemote
        ? {}
        : {
            disabledReason:
              'This project has no remote, so there is nowhere to open a pull request.',
          }),
    },
    {
      action: 'merge-when-green',
      label: 'Approve & merge when green',
      warnUnlessProven: true,
      hint: `Merge ${branch} into ${baseBranch} once verification passes — now, if it already has.`,
      title: 'Approve and merge when green',
      needsDestination: true,
      effects: [
        'Stores the merge to make once verification passes. The approval is recorded when that merge lands.',
        `If verification has already passed, merges ${branch} into ${baseBranch} now, applying ${files}.`,
        'If it has not passed yet, waits and merges once it does. Nothing is merged until then.',
        'A failed verification or an unfinished story refuses it, changing nothing.',
        'The merge fast-forwards the checkout. Uncommitted work that overlaps the change is refused and left as it is.',
      ],
      confirmLabel: 'Merge when green',
    },
    {
      action: 'reword',
      label: 'Approve & reword',
      warnUnlessProven: true,
      needsMessage: true,
      hint: `Squash ${branch} into one commit on ${baseBranch}, with a message you write.`,
      title: 'Approve and reword',
      effects: [
        'Records your approval on this run.',
        `Squashes the work into one commit on ${baseBranch}, applying ${files}, carrying the message you write.`,
        "The review's own commit messages are replaced by that one.",
        'Blocked if this project requires passing verification and it has not passed.',
      ],
      confirmLabel: 'Reword and merge',
    },
    {
      action: 'merge-as',
      label: 'Approve & merge as…',
      warnUnlessProven: true,
      needsMergeShape: true,
      hint: `Merge ${branch} into ${baseBranch} as a merge commit, one squashed commit, or a fast-forward.`,
      title: 'Approve and merge as',
      effects: [
        'Records your approval on this run.',
        `Merges ${branch} into ${baseBranch} in the shape you choose, applying ${files}.`,
        `A fast-forward is refused, changing nothing, when ${baseBranch} has commits this work does not.`,
        'Blocked if this project requires passing verification and it has not passed.',
      ],
      confirmLabel: 'Merge as chosen',
    },
    {
      action: 'merge',
      label: 'Approve & merge',
      warnUnlessProven: true,
      hint: `Merge ${branch} into ${baseBranch} here, on this machine.`,
      title: 'Approve and merge',
      effects: [
        'Records your approval on this run.',
        `Merges ${branch} into ${baseBranch}, applying ${files} to your working tree.`,
        'Uncommitted local changes are stashed and restored around the merge.',
        'Blocked if this project requires passing verification and it has not passed.',
      ],
      confirmLabel: 'Merge',
    },
  ]
}

export type EarnedApproveActions = {
  /** The one action the primary button carries. */
  primary: ApproveActionDescriptor
  /** The rest, for the split menu, in their original order. */
  rest: ApproveActionDescriptor[]
  /**
   * False on a FAILED run: approving is still possible, but Request changes
   * takes the primary slot and every approve moves behind the caret.
   */
  approveLeads: boolean
  /** The sentence that opens the menu, saying which option the evidence supports. */
  menuHead: string
}

/**
 * Which action leads is EARNED by the evidence, in three tiers. A fully proven
 * run may merge from the front; a partly proven one leads with the action that
 * changes nothing shared; and a run that FAILED leads with Request changes —
 * approving is still possible, but it stops being the obvious move and every
 * approve steps behind the caret. The menu always holds every action, so nothing
 * is hidden, only re-ranked.
 */
export function earnedApproveActions(
  descriptors: readonly ApproveActionDescriptor[],
  verdict: SignoffVerdictKey,
): EarnedApproveActions | undefined {
  if (descriptors.length === 0) return undefined
  const lead = verdict === 'proven' ? 'merge' : 'leave-branch'
  const primary = descriptors.find((d) => d.action === lead) ?? descriptors[0]
  return {
    primary,
    rest: descriptors.filter((d) => d !== primary),
    approveLeads: verdict !== 'failed',
    menuHead: APPROVE_MENU_HEADS[verdict],
  }
}
