import type { DeliverySettings } from 'thefactory-tools/types'
import {
  DELIVERY_DEFAULT_BRANCH_TEMPLATE,
  DELIVERY_MERGE_METHODS,
} from 'thefactory-tools/constants'
import {
  deliveryBranchTemplateErrors,
  deliveryPrTitleTemplateErrors,
  isGitBranchName,
  processPublishBranchName,
  processPublishPullRequestTitle,
  resolveDeliverySettings,
} from 'thefactory-tools/utils'
import { validateDeliverySettings } from 'thefactory-tools/validations'
import {
  DELIVERY_MERGE_METHOD_LABELS,
  DELIVERY_PREVIEW_SAMPLE,
  DELIVERY_SETTINGS_COPY,
} from './deliverySettingsConstants'
import type {
  DeliveryBranchPreview,
  DeliveryChoiceOption,
  DeliveryDraftProblems,
  DeliveryFormDraft,
  DeliveryMergeChoice,
  DeliveryDeletesMerged,
  DeliverySettingsInput,
  DeliverySettingsView,
  DeliverySwitchChoice,
} from './deliverySettingsTypes'

/** A delivery setting read from an untyped record's `delivery`, or `undefined` when it holds none it could keep. */
export function readDeliverySettings(record: unknown): DeliverySettings | undefined {
  const value = (record as { delivery?: unknown } | null | undefined)?.delivery
  return value !== undefined && validateDeliverySettings(value).valid
    ? (value as DeliverySettings)
    : undefined
}

/**
 * A project's metadata with this delivery setting. An empty one drops the key:
 * a project update replaces its metadata whole, so an absent key is none.
 */
export function withDeliverySettings(
  metadata: Record<string, unknown> | undefined,
  setting: DeliverySettings,
): Record<string, unknown> {
  const { delivery: _previous, ...rest } = metadata ?? {}
  return Object.keys(setting).length > 0 ? { ...rest, delivery: setting } : rest
}

/** The form for a saved setting. A group has nothing to inherit, so an unstated switch reads as off. */
export function deliveryDraftOf(
  setting: DeliverySettings | undefined,
  ownerKind: DeliverySettingsInput['owner']['kind'],
): DeliveryFormDraft {
  const choiceOf = (value: boolean | undefined): DeliverySwitchChoice =>
    value === undefined ? (ownerKind === 'group' ? 'off' : 'inherit') : value ? 'on' : 'off'
  return {
    branchTemplate: setting?.branchTemplate ?? '',
    baseBranch: setting?.baseBranch ?? '',
    prFirst: choiceOf(setting?.prFirst),
    mergeMethod: setting?.mergeMethod ?? 'inherit',
    deleteMergedBranches: choiceOf(setting?.deleteMergedBranches),
    prTitleTemplate: setting?.prTitleTemplate ?? '',
  }
}

/**
 * The setting a form saves: its text trimmed, every empty or inherited field
 * left out. A group's "off" is left out too: it is what no setting means.
 */
export function deliverySettingsOfDraft(
  draft: DeliveryFormDraft,
  ownerKind: DeliverySettingsInput['owner']['kind'],
): DeliverySettings {
  const branchTemplate = draft.branchTemplate.trim()
  const baseBranch = draft.baseBranch.trim()
  const prTitleTemplate = draft.prTitleTemplate.trim()
  const settingOf = (choice: DeliverySwitchChoice): boolean | undefined =>
    choice === 'on' ? true : choice === 'off' && ownerKind === 'project' ? false : undefined
  const prFirst = settingOf(draft.prFirst)
  const deleteMergedBranches = settingOf(draft.deleteMergedBranches)
  return {
    ...(branchTemplate ? { branchTemplate } : {}),
    ...(baseBranch ? { baseBranch } : {}),
    ...(prFirst !== undefined ? { prFirst } : {}),
    ...(draft.mergeMethod !== 'inherit' ? { mergeMethod: draft.mergeMethod } : {}),
    ...(deleteMergedBranches !== undefined ? { deleteMergedBranches } : {}),
    ...(prTitleTemplate ? { prTitleTemplate } : {}),
  }
}

const sentence = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1) + '.'

/** Why the form cannot be saved as it is, field by field. Empty fields are always fine. */
export function deliveryDraftProblems(draft: DeliveryFormDraft): DeliveryDraftProblems {
  const template = draft.branchTemplate.trim()
  const base = draft.baseBranch.trim()
  const title = draft.prTitleTemplate.trim()
  const templateErrors = template ? deliveryBranchTemplateErrors(template) : []
  const titleErrors = title ? deliveryPrTitleTemplateErrors(title) : []
  return {
    ...(templateErrors.length > 0
      ? { branchTemplate: sentence(templateErrors[0]!.replace(/^branchTemplate /, '')) }
      : {}),
    ...(base && !isGitBranchName(base) ? { baseBranch: DELIVERY_SETTINGS_COPY.badBase } : {}),
    ...(titleErrors.length > 0
      ? { prTitleTemplate: sentence(titleErrors[0]!.replace(/^prTitleTemplate /, '')) }
      : {}),
  }
}

/** The branch name `template` makes for a sample run, or why it makes none. */
export function deliveryBranchPreview(template: string): DeliveryBranchPreview {
  return processPublishBranchName(template, DELIVERY_PREVIEW_SAMPLE)
}

/** The title `template` makes for a sample ticket, or where a title comes from when it makes none. */
function deliveryTitlePreview(template: string | undefined): string {
  return (
    processPublishPullRequestTitle(template, {
      key: DELIVERY_PREVIEW_SAMPLE.ticket,
      title: DELIVERY_PREVIEW_SAMPLE.ticketTitle,
    }) ?? DELIVERY_SETTINGS_COPY.titleNone
  )
}

const onOff = (on: boolean) => (on ? DELIVERY_SETTINGS_COPY.on : DELIVERY_SETTINGS_COPY.off)

function switchOptions(
  input: DeliverySettingsInput,
  inherited: boolean | undefined,
): DeliveryChoiceOption<DeliverySwitchChoice>[] {
  const own: DeliveryChoiceOption<DeliverySwitchChoice>[] = [
    { value: 'on', label: DELIVERY_SETTINGS_COPY.on },
    { value: 'off', label: DELIVERY_SETTINGS_COPY.off },
  ]
  if (input.owner.kind === 'group') return own
  return [
    {
      value: 'inherit',
      label: DELIVERY_SETTINGS_COPY.fromGroup(onOff(inherited === true)),
    },
    ...own,
  ]
}

function mergeOptions(
  input: DeliverySettingsInput,
  inherited: DeliverySettings,
): DeliveryChoiceOption<DeliveryMergeChoice>[] {
  const pinned = input.owner.kind === 'project' ? inherited.mergeMethod : undefined
  return [
    {
      value: 'inherit',
      label: pinned
        ? DELIVERY_SETTINGS_COPY.fromGroup(DELIVERY_MERGE_METHOD_LABELS[pinned])
        : DELIVERY_SETTINGS_COPY.repoChoice,
    },
    ...DELIVERY_MERGE_METHODS.map((method) => ({
      value: method,
      label: DELIVERY_MERGE_METHOD_LABELS[method],
    })),
  ]
}

function intro(input: DeliverySettingsInput): string {
  if (input.owner.kind === 'project') return DELIVERY_SETTINGS_COPY.projectIntro(input.title)
  return input.groupType === 'SCOPE'
    ? DELIVERY_SETTINGS_COPY.scopeIntro(input.title)
    : DELIVERY_SETTINGS_COPY.groupIntro(input.title)
}

function deletesMerged(
  input: DeliverySettingsInput,
  inherited: DeliverySettings,
  inForm: boolean,
): DeliveryDeletesMerged | undefined {
  if (input.owner.kind === 'group') return undefined
  const known = input.saved?.deleteMergedBranches !== undefined || !input.mainGroupPending
  const saved = resolveDeliverySettings(input.saved, { type: 'MAIN', delivery: inherited })
  return {
    ...(known ? { saved: saved.deleteMergedBranches } : {}),
    inForm,
    ...(saved.baseBranch ? { baseBranch: saved.baseBranch } : {}),
  }
}

/** Whether two settings say the same, field by field. */
export function sameDeliverySettings(a: DeliverySettings, b: DeliverySettings): boolean {
  return (
    a.branchTemplate === b.branchTemplate &&
    a.baseBranch === b.baseBranch &&
    a.prFirst === b.prFirst &&
    a.mergeMethod === b.mergeMethod &&
    a.deleteMergedBranches === b.deleteMergedBranches &&
    a.prTitleTemplate === b.prTitleTemplate
  )
}

/**
 * The delivery form as Settings shows it: what an empty field falls back to,
 * the branch name the template in use makes for a sample run, why a field
 * cannot be kept, and whether there is anything to save. A project falls back
 * to its main group, a group to the defaults.
 */
export function deliverySettingsView(input: DeliverySettingsInput): DeliverySettingsView {
  const inherited =
    input.owner.kind === 'project' && input.mainGroup?.type === 'MAIN'
      ? (input.mainGroup.delivery ?? {})
      : {}
  const effective = resolveDeliverySettings(
    deliverySettingsOfDraft(input.draft, input.owner.kind),
    { type: 'MAIN', delivery: inherited },
  )
  const problems = deliveryDraftProblems(input.draft)
  const kind = input.owner.kind
  const dirty = !sameDeliverySettings(
    deliverySettingsOfDraft(input.draft, kind),
    deliverySettingsOfDraft(deliveryDraftOf(input.saved, kind), kind),
  )
  const deletes = deletesMerged(input, inherited, effective.deleteMergedBranches)
  const editable = input.owner.kind === 'project' || input.groupType !== 'SCOPE'
  return {
    intro: intro(input),
    editable,
    templatePlaceholder: inherited.branchTemplate ?? DELIVERY_DEFAULT_BRANCH_TEMPLATE,
    basePlaceholder: inherited.baseBranch ?? DELIVERY_SETTINGS_COPY.baseOwnRun,
    preview: deliveryBranchPreview(effective.branchTemplate),
    titlePlaceholder: inherited.prTitleTemplate ?? DELIVERY_SETTINGS_COPY.titleNone,
    titlePreview: deliveryTitlePreview(effective.prTitleTemplate),
    problems,
    prFirstOptions: switchOptions(input, inherited.prFirst),
    mergeOptions: mergeOptions(input, inherited),
    deleteMergedOptions: switchOptions(input, inherited.deleteMergedBranches),
    ...(deletes ? { deletesMerged: deletes } : {}),
    dirty,
    canSave: editable && dirty && Object.keys(problems).length === 0,
  }
}
